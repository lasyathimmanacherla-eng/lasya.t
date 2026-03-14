"""FixMyCity - Civic Issue Reporting Backend API."""
import os
import json
import uuid
import shutil
from datetime import datetime
from fastapi import FastAPI, File, UploadFile, Form, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import socketio
from database import get_db, init_db, CATEGORY_DEPARTMENT_MAP, CATEGORIES, ZONES, STATUSES, PRIORITIES
from models import ComplaintStatusUpdate, AdminLogin

# Socket.IO server
sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins="*")

# FastAPI app
app = FastAPI(title="FixMyCity API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Upload directory
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Mount uploads as static
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Wrap with Socket.IO ASGI app
socket_app = socketio.ASGIApp(sio, app)

ADMIN_PASSWORD = "admin123"


# ─── Helper ────────────────────────────────────────────────────
def row_to_dict(row):
    """Convert sqlite3.Row to dict."""
    if row is None:
        return None
    return dict(row)


def rows_to_list(rows):
    """Convert list of sqlite3.Row to list of dicts."""
    return [dict(r) for r in rows]


# ─── Config Endpoints ─────────────────────────────────────────
@app.get("/api/config/categories")
def get_categories():
    return {"categories": CATEGORIES, "category_department_map": CATEGORY_DEPARTMENT_MAP}


@app.get("/api/config/zones")
def get_zones():
    return {"zones": ZONES}


@app.get("/api/config/statuses")
def get_statuses():
    return {"statuses": STATUSES, "priorities": PRIORITIES}


# ─── Complaint Endpoints ──────────────────────────────────────
@app.post("/api/complaints")
async def create_complaint(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    zone: str = Form(...),
    locality: str = Form(...),
    latitude: float = Form(None),
    longitude: float = Form(None),
    reporter_name: str = Form(...),
    reporter_phone: str = Form(...),
    reporter_email: str = Form(None),
    image: UploadFile = File(None),
):
    complaint_id = f"FMC-{datetime.now().year}-{uuid.uuid4().hex[:8].upper()}"
    department = CATEGORY_DEPARTMENT_MAP.get(category, "GHMC")

    image_path = None
    if image and image.filename:
        ext = os.path.splitext(image.filename)[1]
        filename = f"{complaint_id}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        with open(filepath, "wb") as f:
            content = await image.read()
            f.write(content)
        image_path = f"/uploads/{filename}"

    conn = get_db()
    try:
        conn.execute("""
            INSERT INTO complaints (
                complaint_id, title, description, category, zone, locality,
                latitude, longitude, image_path, reporter_name, reporter_phone,
                reporter_email, status, department, priority
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 'Medium')
        """, (
            complaint_id, title, description, category, zone, locality,
            latitude, longitude, image_path, reporter_name, reporter_phone,
            reporter_email, department,
        ))

        conn.execute("""
            INSERT INTO status_history (complaint_id, old_status, new_status, changed_by, remarks)
            VALUES (?, NULL, 'Pending', 'System', 'Complaint submitted')
        """, (complaint_id,))

        conn.commit()

        complaint = row_to_dict(conn.execute(
            "SELECT * FROM complaints WHERE complaint_id = ?", (complaint_id,)
        ).fetchone())

    finally:
        conn.close()

    # Broadcast new complaint
    await sio.emit("new-complaint", complaint)

    return {"success": True, "complaint_id": complaint_id, "complaint": complaint}


@app.get("/api/complaints")
def list_complaints(
    status: str = Query(None),
    category: str = Query(None),
    zone: str = Query(None),
    search: str = Query(None),
    sort: str = Query("newest"),
    limit: int = Query(50),
    offset: int = Query(0),
):
    conn = get_db()
    try:
        query = "SELECT * FROM complaints WHERE 1=1"
        params = []

        if status:
            query += " AND status = ?"
            params.append(status)
        if category:
            query += " AND category = ?"
            params.append(category)
        if zone:
            query += " AND zone = ?"
            params.append(zone)
        if search:
            query += " AND (title LIKE ? OR description LIKE ? OR locality LIKE ? OR complaint_id LIKE ?)"
            params.extend([f"%{search}%"] * 4)

        # Count
        count_query = query.replace("SELECT *", "SELECT COUNT(*)")
        total = conn.execute(count_query, params).fetchone()[0]

        # Sort
        if sort == "oldest":
            query += " ORDER BY created_at ASC"
        else:
            query += " ORDER BY created_at DESC"

        query += " LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        rows = rows_to_list(conn.execute(query, params).fetchall())
    finally:
        conn.close()

    return {"complaints": rows, "total": total}


@app.get("/api/complaints/track/{phone}")
def track_by_phone(phone: str):
    conn = get_db()
    try:
        rows = rows_to_list(conn.execute(
            "SELECT * FROM complaints WHERE reporter_phone = ? ORDER BY created_at DESC", (phone,)
        ).fetchall())
    finally:
        conn.close()
    return {"complaints": rows}


@app.get("/api/complaints/find/{complaint_id}")
def find_by_id(complaint_id: str):
    conn = get_db()
    try:
        complaint = row_to_dict(conn.execute(
            "SELECT * FROM complaints WHERE complaint_id = ?", (complaint_id,)
        ).fetchone())

        if not complaint:
            raise HTTPException(status_code=404, detail="Complaint not found")

        history = rows_to_list(conn.execute(
            "SELECT * FROM status_history WHERE complaint_id = ? ORDER BY created_at ASC",
            (complaint_id,),
        ).fetchall())
    finally:
        conn.close()

    return {"complaint": complaint, "history": history}


@app.put("/api/complaints/{complaint_id}/status")
async def update_status(complaint_id: str, update: ComplaintStatusUpdate):
    conn = get_db()
    try:
        existing = row_to_dict(conn.execute(
            "SELECT * FROM complaints WHERE complaint_id = ?", (complaint_id,)
        ).fetchone())

        if not existing:
            raise HTTPException(status_code=404, detail="Complaint not found")

        old_status = existing["status"]

        set_parts = ["status = ?", "updated_at = ?"]
        params = [update.status, datetime.now().strftime("%Y-%m-%d %H:%M:%S")]

        if update.admin_remarks is not None:
            set_parts.append("admin_remarks = ?")
            params.append(update.admin_remarks)
        if update.priority is not None:
            set_parts.append("priority = ?")
            params.append(update.priority)
        if update.department is not None:
            set_parts.append("department = ?")
            params.append(update.department)

        params.append(complaint_id)
        conn.execute(
            f"UPDATE complaints SET {', '.join(set_parts)} WHERE complaint_id = ?",
            params,
        )

        conn.execute("""
            INSERT INTO status_history (complaint_id, old_status, new_status, changed_by, remarks)
            VALUES (?, ?, ?, 'Admin', ?)
        """, (complaint_id, old_status, update.status, update.admin_remarks or "Status updated"))

        conn.commit()

        updated = row_to_dict(conn.execute(
            "SELECT * FROM complaints WHERE complaint_id = ?", (complaint_id,)
        ).fetchone())
    finally:
        conn.close()

    # Broadcast status update via Socket.IO
    await sio.emit("complaint-updated", {
        "complaint_id": complaint_id,
        "old_status": old_status,
        "new_status": update.status,
        "complaint": updated,
    })

    return {"success": True, "complaint": updated}


# ─── Admin Endpoints ──────────────────────────────────────────
@app.post("/api/admin/login")
def admin_login(creds: AdminLogin):
    if creds.password == ADMIN_PASSWORD:
        return {"success": True, "message": "Login successful"}
    raise HTTPException(status_code=401, detail="Invalid password")


@app.get("/api/admin/stats")
def admin_stats():
    conn = get_db()
    try:
        total = conn.execute("SELECT COUNT(*) FROM complaints").fetchone()[0]
        pending = conn.execute("SELECT COUNT(*) FROM complaints WHERE status='Pending'").fetchone()[0]
        in_progress = conn.execute("SELECT COUNT(*) FROM complaints WHERE status='In Progress'").fetchone()[0]
        resolved = conn.execute("SELECT COUNT(*) FROM complaints WHERE status='Resolved'").fetchone()[0]
        rejected = conn.execute("SELECT COUNT(*) FROM complaints WHERE status='Rejected'").fetchone()[0]

        by_category = {}
        for row in conn.execute("SELECT category, COUNT(*) as count FROM complaints GROUP BY category").fetchall():
            by_category[row["category"]] = row["count"]

        by_zone = {}
        for row in conn.execute("SELECT zone, COUNT(*) as count FROM complaints GROUP BY zone").fetchall():
            by_zone[row["zone"]] = row["count"]

        by_department = {}
        for row in conn.execute("SELECT department, COUNT(*) as count FROM complaints GROUP BY department").fetchall():
            by_department[row["department"]] = row["count"]

        recent = rows_to_list(conn.execute(
            "SELECT * FROM complaints ORDER BY created_at DESC LIMIT 10"
        ).fetchall())
    finally:
        conn.close()

    return {
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "resolved": resolved,
        "rejected": rejected,
        "by_category": by_category,
        "by_zone": by_zone,
        "by_department": by_department,
        "recent": recent,
    }


# ─── Socket.IO Events ─────────────────────────────────────────
@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")


@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")


# ─── Startup ──────────────────────────────────────────────────
@app.on_event("startup")
def startup():
    init_db()
    print("FixMyCity API is running!")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(socket_app, host="0.0.0.0", port=3001)

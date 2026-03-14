import sqlite3
import os
import json

DB_PATH = os.path.join(os.path.dirname(__file__), "fixmycity.db")


def get_db():
    """Get a database connection."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    """Initialize database schema."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            code TEXT NOT NULL UNIQUE,
            description TEXT
        );

        CREATE TABLE IF NOT EXISTS zones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            localities TEXT NOT NULL  -- JSON array
        );

        CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            zone TEXT NOT NULL,
            locality TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            image_path TEXT,
            reporter_name TEXT NOT NULL,
            reporter_phone TEXT NOT NULL,
            reporter_email TEXT,
            status TEXT NOT NULL DEFAULT 'Pending',
            department TEXT,
            priority TEXT DEFAULT 'Medium',
            admin_remarks TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS status_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id TEXT NOT NULL,
            old_status TEXT,
            new_status TEXT NOT NULL,
            changed_by TEXT DEFAULT 'System',
            remarks TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (complaint_id) REFERENCES complaints(complaint_id)
        );

        CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
        CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
        CREATE INDEX IF NOT EXISTS idx_complaints_zone ON complaints(zone);
        CREATE INDEX IF NOT EXISTS idx_complaints_phone ON complaints(reporter_phone);
        CREATE INDEX IF NOT EXISTS idx_complaints_complaint_id ON complaints(complaint_id);
    """)

    conn.commit()
    conn.close()


# Department-Category mapping
CATEGORY_DEPARTMENT_MAP = {
    "Roads & Potholes": "GHMC",
    "Garbage / Sanitation": "GHMC",
    "Streetlights": "TSSPDCL",
    "Water Supply / Leakage": "HMWSSB",
    "Drainage / Sewage": "HMWSSB",
    "Illegal Encroachments": "Revenue",
    "Parks & Public Spaces": "GHMC",
    "Traffic & Signals": "Traffic Police",
    "Stray Animals": "GHMC",
    "Other": "GHMC",
}

CATEGORIES = list(CATEGORY_DEPARTMENT_MAP.keys())

DEPARTMENTS = [
    {"name": "Greater Hyderabad Municipal Corporation", "code": "GHMC", "description": "Roads, sanitation, drainage, parks, and general civic maintenance"},
    {"name": "Hyderabad Metro Water Supply & Sewerage Board", "code": "HMWSSB", "description": "Water supply, sewage, and drainage systems"},
    {"name": "Telangana Southern Power Distribution Company", "code": "TSSPDCL", "description": "Streetlights, power lines, and electrical infrastructure"},
    {"name": "Traffic Police", "code": "Traffic Police", "description": "Traffic signals, road markings, and encroachments on roads"},
    {"name": "Revenue Department", "code": "Revenue", "description": "Illegal constructions and land encroachments"},
]

ZONES = [
    {"name": "Secunderabad Zone", "localities": ["Secunderabad", "Begumpet", "Trimulgherry", "Alwal", "Malkajgiri", "Tarnaka", "Addagutta"]},
    {"name": "Khairatabad Zone", "localities": ["Khairatabad", "Banjara Hills", "Jubilee Hills", "Somajiguda", "Ameerpet", "Punjagutta", "Erragadda"]},
    {"name": "Kukatpally Zone", "localities": ["Kukatpally", "KPHB", "Miyapur", "Chandanagar", "Nizampet", "Bachupally", "Moosapet"]},
    {"name": "LB Nagar Zone", "localities": ["LB Nagar", "Dilsukhnagar", "Kothapet", "Nagole", "Uppal", "Vanasthalipuram", "Hayathnagar"]},
    {"name": "Charminar Zone", "localities": ["Charminar", "Falaknuma", "Shalibanda", "Afzalgunj", "Nampally", "Abids", "Koti"]},
    {"name": "Serilingampally Zone", "localities": ["Gachibowli", "Madhapur", "Hitech City", "Kondapur", "Manikonda", "Narsingi", "Kokapet"]},
]

STATUSES = ["Pending", "In Progress", "Resolved", "Rejected"]
PRIORITIES = ["Low", "Medium", "High", "Critical"]


if __name__ == "__main__":
    init_db()
    print("Database initialized successfully!")

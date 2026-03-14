"""Seed the database with realistic Hyderabad civic complaints."""
import sqlite3
import os
import json
import random
from datetime import datetime, timedelta
from database import get_db, init_db, DEPARTMENTS, ZONES, CATEGORY_DEPARTMENT_MAP, STATUSES, PRIORITIES

DB_PATH = os.path.join(os.path.dirname(__file__), "fixmycity.db")


def generate_complaint_id():
    """Generate a complaint ID like FMC-2026-XXXXX."""
    return f"FMC-2026-{random.randint(10000, 99999)}"


SEED_COMPLAINTS = [
    # Roads & Potholes
    {"title": "Large pothole near Charminar", "description": "A dangerous pothole has formed near the Charminar main road causing accidents. Multiple two-wheelers have skidded here in the past week.", "category": "Roads & Potholes", "zone": "Charminar Zone", "locality": "Charminar", "lat": 17.3616, "lng": 78.4747},
    {"title": "Road completely damaged on Kukatpally main road", "description": "The stretch between KPHB and Kukatpally bus stop has multiple craters. Road is barely drivable during rains.", "category": "Roads & Potholes", "zone": "Kukatpally Zone", "locality": "Kukatpally", "lat": 17.4947, "lng": 78.3996},
    {"title": "Broken road surface near Hitech City Metro", "description": "The road connecting Hitech City metro station to the IT park has severe cracks and uneven surface. Commuters face difficulty daily.", "category": "Roads & Potholes", "zone": "Serilingampally Zone", "locality": "Hitech City", "lat": 17.4435, "lng": 78.3772},
    {"title": "Potholes on Begumpet flyover approach road", "description": "Multiple potholes on the service road near Begumpet flyover causing traffic jams and vehicle damage.", "category": "Roads & Potholes", "zone": "Secunderabad Zone", "locality": "Begumpet", "lat": 17.4400, "lng": 78.4673},
    {"title": "Cave-in on road near Dilsukhnagar bus stand", "description": "A section of road near Dilsukhnagar bus stand has caved in due to drainage leak underneath. Very dangerous for pedestrians.", "category": "Roads & Potholes", "zone": "LB Nagar Zone", "locality": "Dilsukhnagar", "lat": 17.3687, "lng": 78.5247},

    # Garbage / Sanitation
    {"title": "Garbage dump overflowing at Ameerpet junction", "description": "The community garbage bin at Ameerpet junction has not been cleared for 5 days. Stench is unbearable and dogs are scattering waste.", "category": "Garbage / Sanitation", "zone": "Khairatabad Zone", "locality": "Ameerpet", "lat": 17.4375, "lng": 78.4483},
    {"title": "No garbage collection in Miyapur sector 5", "description": "GHMC garbage trucks have not visited our colony for over a week. Residents are forced to dump waste on empty plots.", "category": "Garbage / Sanitation", "zone": "Kukatpally Zone", "locality": "Miyapur", "lat": 17.4969, "lng": 78.3548},
    {"title": "Overflowing dustbin near Nampally railway station", "description": "Large community dustbin near Nampally station is overflowing. Waste is spilling onto the footpath and road.", "category": "Garbage / Sanitation", "zone": "Charminar Zone", "locality": "Nampally", "lat": 17.3928, "lng": 78.4695},
    {"title": "Construction debris dumped on public road in Kondapur", "description": "Builders have dumped construction debris on the main road in Kondapur, blocking half the road width.", "category": "Garbage / Sanitation", "zone": "Serilingampally Zone", "locality": "Kondapur", "lat": 17.4625, "lng": 78.3535},
    {"title": "Open dumping ground near KPHB residential area", "description": "An unauthorized dumping ground has emerged near KPHB colony park. Children play nearby and its a health hazard.", "category": "Garbage / Sanitation", "zone": "Kukatpally Zone", "locality": "KPHB", "lat": 17.4842, "lng": 78.3900},

    # Streetlights
    {"title": "All streetlights off on Jubilee Hills Road No. 36", "description": "None of the streetlights on Road No. 36, Jubilee Hills are working. The stretch is completely dark after 7 PM making it unsafe.", "category": "Streetlights", "zone": "Khairatabad Zone", "locality": "Jubilee Hills", "lat": 17.4326, "lng": 78.4071},
    {"title": "Broken streetlight pole near Secunderabad station", "description": "A streetlight pole near the main entrance of Secunderabad railway station has fallen and is lying on the footpath.", "category": "Streetlights", "zone": "Secunderabad Zone", "locality": "Secunderabad", "lat": 17.4344, "lng": 78.5013},
    {"title": "Flickering streetlights on Gachibowli flyover", "description": "Multiple streetlights on Gachibowli flyover are flickering continuously, causing visibility issues for drivers at night.", "category": "Streetlights", "zone": "Serilingampally Zone", "locality": "Gachibowli", "lat": 17.4401, "lng": 78.3489},
    {"title": "No streetlights in Vanasthalipuram main road", "description": "The newly developed road in Vanasthalipuram has no streetlights installed. Residents feel unsafe walking at night.", "category": "Streetlights", "zone": "LB Nagar Zone", "locality": "Vanasthalipuram", "lat": 17.3365, "lng": 78.5518},

    # Water Supply / Leakage
    {"title": "No water supply for 3 days in Malkajgiri", "description": "Our area has not received municipal water supply for 3 consecutive days. Tanker water is too expensive for daily needs.", "category": "Water Supply / Leakage", "zone": "Secunderabad Zone", "locality": "Malkajgiri", "lat": 17.4577, "lng": 78.5281},
    {"title": "Major water pipeline leak in Banjara Hills", "description": "A major pipeline is leaking near Road No. 12, Banjara Hills. Water has been flowing on the road for 2 days creating a muddy mess.", "category": "Water Supply / Leakage", "zone": "Khairatabad Zone", "locality": "Banjara Hills", "lat": 17.4156, "lng": 78.4347},
    {"title": "Contaminated water supply in LB Nagar", "description": "Tap water in LB Nagar area is yellowish and has foul smell. Multiple families have reported stomach illnesses.", "category": "Water Supply / Leakage", "zone": "LB Nagar Zone", "locality": "LB Nagar", "lat": 17.3481, "lng": 78.5481},
    {"title": "Water tanker not arriving on schedule in Nizampet", "description": "The HMWSSB water tanker that was scheduled for our colony has not arrived for 4 days. We have 200+ families depending on it.", "category": "Water Supply / Leakage", "zone": "Kukatpally Zone", "locality": "Nizampet", "lat": 17.5117, "lng": 78.3827},

    # Drainage / Sewage
    {"title": "Sewage overflow on Abids main road", "description": "Sewage water is overflowing from the manhole near Abids GPO. The entire footpath is submerged in sewage water.", "category": "Drainage / Sewage", "zone": "Charminar Zone", "locality": "Abids", "lat": 17.3932, "lng": 78.4760},
    {"title": "Blocked drain causing flooding in Uppal", "description": "A blocked storm water drain in Uppal is causing severe waterlogging in the residential area even during light rain.", "category": "Drainage / Sewage", "zone": "LB Nagar Zone", "locality": "Uppal", "lat": 17.4015, "lng": 78.5595},
    {"title": "Open manhole cover missing in Madhapur", "description": "A manhole cover is missing on the main road near Madhapur IT Park. Extremely dangerous for pedestrians and two-wheelers at night.", "category": "Drainage / Sewage", "zone": "Serilingampally Zone", "locality": "Madhapur", "lat": 17.4484, "lng": 78.3908},
    {"title": "Sewage leak near school in Moosapet", "description": "Sewage is leaking from a broken pipe near the government school in Moosapet. Children have to walk through it daily.", "category": "Drainage / Sewage", "zone": "Kukatpally Zone", "locality": "Moosapet", "lat": 17.4600, "lng": 78.4275},

    # Illegal Encroachments
    {"title": "Footpath encroached by vendors near Koti", "description": "Street vendors have completely encroached the footpath near Koti women's college. Pedestrians are forced to walk on the busy road.", "category": "Illegal Encroachments", "zone": "Charminar Zone", "locality": "Koti", "lat": 17.3847, "lng": 78.4830},
    {"title": "Illegal construction blocking public road in Alwal", "description": "An unauthorized construction has extended onto the public road in Alwal, narrowing it to single lane.", "category": "Illegal Encroachments", "zone": "Secunderabad Zone", "locality": "Alwal", "lat": 17.5058, "lng": 78.5183},
    {"title": "Shop extending into footpath area in Punjagutta", "description": "Multiple shops near Punjagutta circle have put up permanent displays on the footpath, blocking pedestrian access.", "category": "Illegal Encroachments", "zone": "Khairatabad Zone", "locality": "Punjagutta", "lat": 17.4285, "lng": 78.4514},

    # Parks & Public Spaces
    {"title": "Broken play equipment in KBR Park", "description": "The children's play area in KBR Park has broken swings and slide. One child was injured last week.", "category": "Parks & Public Spaces", "zone": "Khairatabad Zone", "locality": "Jubilee Hills", "lat": 17.4253, "lng": 78.4225},
    {"title": "Lake pollution in Hussain Sagar", "description": "Industrial waste is being dumped into Hussain Sagar Lake. The water has turned green and fish are dying.", "category": "Parks & Public Spaces", "zone": "Secunderabad Zone", "locality": "Secunderabad", "lat": 17.4239, "lng": 78.4738},
    {"title": "Overgrown weeds in Indira Park", "description": "Indira Park pathways are completely covered with overgrown weeds and bushes. Walking paths are unusable.", "category": "Parks & Public Spaces", "zone": "Charminar Zone", "locality": "Nampally", "lat": 17.4017, "lng": 78.4725},

    # Traffic & Signals
    {"title": "Traffic signal not working at Madhapur junction", "description": "The main traffic signal at Madhapur junction has been non-functional for 3 days leading to severe traffic jams during peak hours.", "category": "Traffic & Signals", "zone": "Serilingampally Zone", "locality": "Madhapur", "lat": 17.4484, "lng": 78.3908},
    {"title": "Missing road markings on ORR near Shamshabad", "description": "Road markings and lane dividers on ORR near Shamshabad exit are completely faded, causing lane confusion.", "category": "Traffic & Signals", "zone": "LB Nagar Zone", "locality": "Hayathnagar", "lat": 17.3249, "lng": 78.5495},
    {"title": "Speed breaker without marking near Erragadda", "description": "An unmarked speed breaker near Erragadda crossroads is causing accidents. No signage or paint marks.", "category": "Traffic & Signals", "zone": "Khairatabad Zone", "locality": "Erragadda", "lat": 17.4493, "lng": 78.4310},

    # Stray Animals
    {"title": "Stray dog menace in Tarnaka", "description": "A pack of aggressive stray dogs near Tarnaka bus stop is chasing pedestrians and two-wheelers. Multiple people have been bitten.", "category": "Stray Animals", "zone": "Secunderabad Zone", "locality": "Tarnaka", "lat": 17.4286, "lng": 78.5349},
    {"title": "Cattle roaming on Chandanagar highway", "description": "Stray cattle regularly roam on the main highway near Chandanagar causing accidents and traffic disruption.", "category": "Stray Animals", "zone": "Kukatpally Zone", "locality": "Chandanagar", "lat": 17.4882, "lng": 78.3291},
    {"title": "Stray pigs near Falaknuma colony", "description": "Large number of stray pigs have been spotted near the residential colony in Falaknuma. They are destroying garbage and creating hygiene issues.", "category": "Stray Animals", "zone": "Charminar Zone", "locality": "Falaknuma", "lat": 17.3385, "lng": 78.4618},

    # Other
    {"title": "Illegal hoardings blocking view in Somajiguda", "description": "Multiple oversized illegal hoardings on Somajiguda main road are blocking driver visibility at the intersection.", "category": "Other", "zone": "Khairatabad Zone", "locality": "Somajiguda", "lat": 17.4375, "lng": 78.4659},
    {"title": "Noise pollution from construction site in Manikonda", "description": "A construction site in Manikonda is operating heavy machinery late at night violating noise pollution norms.", "category": "Other", "zone": "Serilingampally Zone", "locality": "Manikonda", "lat": 17.4034, "lng": 78.3871},
    {"title": "Broken public toilets near Afzalgunj bus station", "description": "The public toilets near Afzalgunj bus station have been non-functional for weeks. No water or maintenance.", "category": "Other", "zone": "Charminar Zone", "locality": "Afzalgunj", "lat": 17.3763, "lng": 78.4785},
    {"title": "Unauthorized parking lot in Bachupally", "description": "Some individuals are running an unauthorized paid parking lot on government land in Bachupally.", "category": "Other", "zone": "Kukatpally Zone", "locality": "Bachupally", "lat": 17.5380, "lng": 78.3629},
    {"title": "Missing bus shelter at Nagole metro station", "description": "The bus shelter near Nagole metro station has been removed and not replaced. Commuters wait in sun and rain.", "category": "Other", "zone": "LB Nagar Zone", "locality": "Nagole", "lat": 17.3928, "lng": 78.5600},

    # Additional for higher count
    {"title": "Road divider damaged at Punjagutta circle", "description": "The road divider at Punjagutta circle is badly damaged after a truck accident. Sharp metal edges are exposed.", "category": "Roads & Potholes", "zone": "Khairatabad Zone", "locality": "Punjagutta", "lat": 17.4285, "lng": 78.4514},
    {"title": "Overflowing garbage near Charminar market", "description": "The Laad Bazaar area near Charminar has uncollected garbage causing health hazards for shopkeepers and tourists.", "category": "Garbage / Sanitation", "zone": "Charminar Zone", "locality": "Charminar", "lat": 17.3616, "lng": 78.4747},
    {"title": "Waterlogging at Kukatpally Y junction", "description": "Every time it rains, the Y junction at Kukatpally gets flooded knee-deep making it impossible for vehicles to pass.", "category": "Drainage / Sewage", "zone": "Kukatpally Zone", "locality": "Kukatpally", "lat": 17.4947, "lng": 78.3996},
    {"title": "Broken water meter in Addagutta", "description": "The community water meter in Addagutta has been broken for months. We are getting inflated bills.", "category": "Water Supply / Leakage", "zone": "Secunderabad Zone", "locality": "Addagutta", "lat": 17.4445, "lng": 78.5180},
    {"title": "Dark area under Biodiversity flyover", "description": "The area under Biodiversity junction flyover is pitch dark at night. Frequent reports of chain snatching.", "category": "Streetlights", "zone": "Serilingampally Zone", "locality": "Gachibowli", "lat": 17.4288, "lng": 78.3426},
    {"title": "Stray dogs near children's park in Kokapet", "description": "Aggressive stray dogs near the newly built park in Kokapet are scaring children and their parents. Urgent ABC needed.", "category": "Stray Animals", "zone": "Serilingampally Zone", "locality": "Kokapet", "lat": 17.3956, "lng": 78.3269},
    {"title": "Potholes on Narsingi road", "description": "The road from Narsingi to ORR junction is full of potholes. Multiple two-wheeler accidents reported last month.", "category": "Roads & Potholes", "zone": "Serilingampally Zone", "locality": "Narsingi", "lat": 17.3856, "lng": 78.3571},
    {"title": "Garbage not cleared at Kothapet market", "description": "Market waste at Kothapet vegetable market is not being cleared regularly. Rotten vegetables are attracting rats.", "category": "Garbage / Sanitation", "zone": "LB Nagar Zone", "locality": "Kothapet", "lat": 17.3657, "lng": 78.5350},
    {"title": "Water pipeline burst in Trimulgherry", "description": "A major water pipeline burst near Trimulgherry bus stop is wasting hundreds of litres of water hourly.", "category": "Water Supply / Leakage", "zone": "Secunderabad Zone", "locality": "Trimulgherry", "lat": 17.4877, "lng": 78.5217},
    {"title": "Signal timing issue at Panjagutta circle", "description": "The green signal time for the service road at Panjagutta is only 15 seconds while the main road gets 90 seconds, causing massive backups.", "category": "Traffic & Signals", "zone": "Khairatabad Zone", "locality": "Punjagutta", "lat": 17.4285, "lng": 78.4514},
]

REPORTER_NAMES = [
    "Rajesh Kumar", "Priya Sharma", "Mohammed Ahmed", "Lakshmi Devi", "Venkat Rao",
    "Srinivas Reddy", "Fatima Begum", "Anand Prasad", "Kavitha Nair", "Suresh Babu",
    "Deepika Chowdary", "Ravi Teja", "Anjali Gupta", "Mahesh Kumar", "Sunitha Reddy",
    "Naveen Kumar", "Pooja Singh", "Ramesh Yadav", "Swathi Kumari", "Arun Prakash",
]


def seed():
    """Seed the database with departments, zones, and complaints."""
    # Delete existing DB
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)

    init_db()
    conn = get_db()
    cursor = conn.cursor()

    # Seed departments
    for dept in DEPARTMENTS:
        cursor.execute(
            "INSERT INTO departments (name, code, description) VALUES (?, ?, ?)",
            (dept["name"], dept["code"], dept["description"]),
        )

    # Seed zones
    for zone in ZONES:
        cursor.execute(
            "INSERT INTO zones (name, localities) VALUES (?, ?)",
            (zone["name"], json.dumps(zone["localities"])),
        )

    # Seed complaints
    used_ids = set()
    now = datetime.now()

    for i, c in enumerate(SEED_COMPLAINTS):
        # Generate unique complaint ID
        while True:
            cid = generate_complaint_id()
            if cid not in used_ids:
                used_ids.add(cid)
                break

        # Random status distribution: 40% Pending, 25% In Progress, 25% Resolved, 10% Rejected
        rand = random.random()
        if rand < 0.40:
            status = "Pending"
        elif rand < 0.65:
            status = "In Progress"
        elif rand < 0.90:
            status = "Resolved"
        else:
            status = "Rejected"

        priority = random.choice(PRIORITIES)
        reporter = random.choice(REPORTER_NAMES)
        phone = f"9{random.randint(100000000, 999999999)}"
        department = CATEGORY_DEPARTMENT_MAP.get(c["category"], "GHMC")

        # Random date in last 30 days
        days_ago = random.randint(0, 30)
        hours_ago = random.randint(0, 23)
        created = now - timedelta(days=days_ago, hours=hours_ago)
        updated = created + timedelta(hours=random.randint(1, 48)) if status != "Pending" else created

        admin_remarks = None
        if status == "In Progress":
            admin_remarks = random.choice([
                "Assigned to field team. Inspection scheduled.",
                "Work order raised. Team dispatched.",
                "Under review by department head.",
                "Materials procurement in progress.",
            ])
        elif status == "Resolved":
            admin_remarks = random.choice([
                "Issue fixed. Verified by field inspector.",
                "Repair completed successfully.",
                "Cleaned and sanitized the area.",
                "Installation complete. Lights operational.",
                "Problem resolved. Follow-up scheduled in 1 week.",
            ])
        elif status == "Rejected":
            admin_remarks = random.choice([
                "Duplicate complaint. Already addressed under another ticket.",
                "Location falls outside GHMC jurisdiction.",
                "Insufficient information provided.",
            ])

        cursor.execute("""
            INSERT INTO complaints (
                complaint_id, title, description, category, zone, locality,
                latitude, longitude, image_path, reporter_name, reporter_phone,
                reporter_email, status, department, priority, admin_remarks,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            cid, c["title"], c["description"], c["category"], c["zone"], c["locality"],
            c["lat"], c["lng"], None, reporter, phone,
            f"{reporter.lower().replace(' ', '.')}@gmail.com", status, department,
            priority, admin_remarks,
            created.strftime("%Y-%m-%d %H:%M:%S"), updated.strftime("%Y-%m-%d %H:%M:%S"),
        ))

        # Add status history
        cursor.execute("""
            INSERT INTO status_history (complaint_id, old_status, new_status, changed_by, remarks, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (cid, None, "Pending", "System", "Complaint submitted", created.strftime("%Y-%m-%d %H:%M:%S")))

        if status in ("In Progress", "Resolved", "Rejected"):
            cursor.execute("""
                INSERT INTO status_history (complaint_id, old_status, new_status, changed_by, remarks, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (cid, "Pending", status if status != "Resolved" else "In Progress", "Admin",
                  admin_remarks or "Status updated",
                  (created + timedelta(hours=random.randint(2, 24))).strftime("%Y-%m-%d %H:%M:%S")))

        if status == "Resolved":
            cursor.execute("""
                INSERT INTO status_history (complaint_id, old_status, new_status, changed_by, remarks, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (cid, "In Progress", "Resolved", "Admin", admin_remarks or "Resolved",
                  updated.strftime("%Y-%m-%d %H:%M:%S")))

    conn.commit()
    conn.close()
    print(f"Seeded {len(SEED_COMPLAINTS)} complaints with departments, zones, and status history!")


if __name__ == "__main__":
    seed()

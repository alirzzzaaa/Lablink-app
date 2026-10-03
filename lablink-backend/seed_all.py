"""
Run this once after deleting lablink.db:
  venv/Scripts/python.exe seed_all.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import Base, engine, SessionLocal
from app import models
from app.auth import get_password_hash

# Create all tables
Base.metadata.create_all(bind=engine)

db = SessionLocal()

# ── Users ─────────────────────────────────────────────────────────────────────
users = [
    {"full_name": "Admin User",    "email": "admin@lablink.pk",   "password": "admin123",  "role": "ADMIN"},
    {"full_name": "Ali Raza",      "email": "ali@cui.edu.pk",     "password": "ali123",    "role": "STUDENT"},
    {"full_name": "Sara Khan",     "email": "sara@cui.edu.pk",    "password": "sara123",   "role": "STUDENT"},
    {"full_name": "Usman Tariq",   "email": "usman@cui.edu.pk",   "password": "usman123",  "role": "STUDENT"},
    {"full_name": "Ayesha Malik",  "email": "ayesha@cui.edu.pk",  "password": "ayesha123", "role": "STUDENT"},
    {"full_name": "Bilal Ahmed",   "email": "bilal@cui.edu.pk",   "password": "bilal123",  "role": "STUDENT"},
    {"full_name": "Hina Baig",     "email": "hina@cui.edu.pk",    "password": "hina123",   "role": "STUDENT"},
]

for u in users:
    exists = db.query(models.User).filter(models.User.email == u["email"]).first()
    if not exists:
        db.add(models.User(
            full_name=u["full_name"],
            email=u["email"],
            password_hash=get_password_hash(u["password"]),
            role=u["role"],
        ))
        print(f"  + User: {u['email']}")
    else:
        print(f"  ~ Exists: {u['email']}")

# ── Labs ──────────────────────────────────────────────────────────────────────
labs = [
    {
        "name": "BioTech Research Lab",
        "city": "Islamabad",
        "techniques": "PCR,Gel Electrophoresis,Western Blot",
        "price_per_test": 3500.0,
        "turnaround_days": 5,
        "reliability_score": 4.8,
        "calibration_status": "Calibrated",
        "lab_type": "Private",
        "status": "APPROVED",
    },
    {
        "name": "Genomics Core Lab",
        "city": "Lahore",
        "techniques": "DNA Sequencing,PCR,CRISPR",
        "price_per_test": 7500.0,
        "turnaround_days": 7,
        "reliability_score": 4.9,
        "calibration_status": "Calibrated",
        "lab_type": "University",
        "status": "APPROVED",
    },
    {
        "name": "Chemistry Analysis Lab",
        "city": "Karachi",
        "techniques": "HPLC,GC-MS,Titration",
        "price_per_test": 4200.0,
        "turnaround_days": 4,
        "reliability_score": 4.6,
        "calibration_status": "Calibrated",
        "lab_type": "Government",
        "status": "APPROVED",
    },
    {
        "name": "Molecular Biology Lab",
        "city": "Islamabad",
        "techniques": "XRD,SEM,TEM",
        "price_per_test": 6000.0,
        "turnaround_days": 10,
        "reliability_score": 4.7,
        "calibration_status": "Calibrated",
        "lab_type": "University",
        "status": "APPROVED",
    },
    {
        "name": "NanoMat Research Center",
        "city": "Rawalpindi",
        "techniques": "SEM,XRD,AFM",
        "price_per_test": 5500.0,
        "turnaround_days": 6,
        "reliability_score": 4.5,
        "calibration_status": "Calibrated",
        "lab_type": "Private",
        "status": "APPROVED",
    },
    {
        "name": "CUI Biochemistry Lab",
        "city": "Islamabad",
        "techniques": "ELISA,Western Blot,Flow Cytometry",
        "price_per_test": 3000.0,
        "turnaround_days": 3,
        "reliability_score": 4.4,
        "calibration_status": "Calibrated",
        "lab_type": "University",
        "status": "APPROVED",
    },
    {
        "name": "NUST Proteomics Lab",
        "city": "Islamabad",
        "techniques": "Mass Spectrometry,HPLC,2D-PAGE",
        "price_per_test": 8000.0,
        "turnaround_days": 8,
        "reliability_score": 4.9,
        "calibration_status": "Calibrated",
        "lab_type": "University",
        "status": "APPROVED",
    },
    {
        "name": "Punjab Analytical Lab",
        "city": "Lahore",
        "techniques": "HPLC,AAS,ICP-MS",
        "price_per_test": 4800.0,
        "turnaround_days": 5,
        "reliability_score": 4.3,
        "calibration_status": "Due",
        "lab_type": "Government",
        "status": "APPROVED",
    },
    {
        "name": "Karachi Genomics Institute",
        "city": "Karachi",
        "techniques": "DNA Sequencing,SNP Genotyping,PCR",
        "price_per_test": 9000.0,
        "turnaround_days": 9,
        "reliability_score": 4.7,
        "calibration_status": "Calibrated",
        "lab_type": "Private",
        "status": "PENDING",
    },
    {
        "name": "Peshawar BioScience Lab",
        "city": "Peshawar",
        "techniques": "PCR,Microscopy,Culture",
        "price_per_test": 2500.0,
        "turnaround_days": 4,
        "reliability_score": 4.1,
        "calibration_status": "Calibrated",
        "lab_type": "University",
        "status": "PENDING",
    },
]

for l in labs:
    exists = db.query(models.Lab).filter(models.Lab.name == l["name"]).first()
    if not exists:
        db.add(models.Lab(**l))
        print(f"  + Lab: {l['name']} ({l['status']})")
    else:
        print(f"  ~ Exists: {l['name']}")

db.commit()
db.close()
print("\nDone. All tables created and data seeded.")

import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

from passlib.context import CryptContext
from app.database import SessionLocal
from app import models

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

db = SessionLocal()

user = db.query(models.User).filter(models.User.email == "admin@lablink.pk").first()
new_hash = pwd_context.hash("admin123")

if user:
    user.password_hash = new_hash
    db.commit()
    print(f"✅ Updated existing admin password")
else:
    user = models.User(
        full_name="Admin",
        email="admin@lablink.pk",
        password_hash=new_hash,
        role="ADMIN",
    )
    db.add(user)
    db.commit()
    print(f"✅ Created admin user")

# Verify it works
check = db.query(models.User).filter(models.User.email == "admin@lablink.pk").first()
ok = pwd_context.verify("admin123", check.password_hash)
print(f"✅ Password verify test: {'PASS' if ok else 'FAIL'}")
print(f"   Email: admin@lablink.pk")
print(f"   Password: admin123")
print(f"   Role: {check.role}")

db.close()

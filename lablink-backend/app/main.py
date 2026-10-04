from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
from pathlib import Path
import shutil
import uuid
from .database import Base, engine, get_db
from . import models, schemas, auth
from .email_utils import generate_otp, send_otp_email
from .geo import city_coords, city_place_name, estimate_delivery_fee
import json

# OTP store persisted to disk so uvicorn --reload does not wipe pending codes
_OTP_FILE = Path(__file__).resolve().parent.parent / "otp_store.json"


def _load_otp_store() -> dict:
    try:
        if _OTP_FILE.exists():
            raw = json.loads(_OTP_FILE.read_text(encoding="utf-8"))
            # revive datetime strings
            for entry in raw.values():
                if isinstance(entry.get("expires_at"), str):
                    entry["expires_at"] = datetime.fromisoformat(entry["expires_at"])
            return raw
    except Exception as e:
        print(f"[OTP] load failed: {e}", flush=True)
    return {}


def _save_otp_store(store: dict) -> None:
    try:
        serializable = {}
        for email, entry in store.items():
            serializable[email] = {
                **entry,
                "expires_at": entry["expires_at"].isoformat()
                if isinstance(entry.get("expires_at"), datetime)
                else entry.get("expires_at"),
            }
        _OTP_FILE.write_text(json.dumps(serializable), encoding="utf-8")
    except Exception as e:
        print(f"[OTP] save failed: {e}", flush=True)


_otp_store: dict = _load_otp_store()

VALID_BOOKING_STATUSES = [
    "REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING",
    "REPORT_READY", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED",
]
LAB_STATUS_FLOW = [
    "REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING",
    "REPORT_READY", "OUT_FOR_DELIVERY", "COMPLETED",
]

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "results"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="LabLink Pakistan API")

origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:8081",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:8081",
    "http://localhost:19006",
    "http://127.0.0.1:19006",
    "*",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR.parent)), name="uploads")
except Exception as _mount_err:
    print("Warning: could not mount /uploads:", _mount_err)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def _ensure_schema():
    """Add new columns / tables safely on existing SQLite DBs."""
    Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        lab_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(labs)")).fetchall()}
        for col, ddl in [
            ("owner_id", "ALTER TABLE labs ADD COLUMN owner_id INTEGER"),
            ("description", "ALTER TABLE labs ADD COLUMN description TEXT"),
            ("address", "ALTER TABLE labs ADD COLUMN address TEXT"),
            ("latitude", "ALTER TABLE labs ADD COLUMN latitude REAL"),
            ("longitude", "ALTER TABLE labs ADD COLUMN longitude REAL"),
        ]:
            if col not in lab_cols:
                conn.execute(text(ddl))

        # Backfill readable place names where address is missing
        conn.execute(
            text(
                "UPDATE labs SET address = city "
                "WHERE address IS NULL OR TRIM(address) = ''"
            )
        )
        conn.commit()

        booking_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(bookings)")).fetchall()}
        for col, ddl in [
            ("test_price", "ALTER TABLE bookings ADD COLUMN test_price REAL"),
            ("result_file_url", "ALTER TABLE bookings ADD COLUMN result_file_url TEXT"),
            ("result_file_name", "ALTER TABLE bookings ADD COLUMN result_file_name TEXT"),
            ("delivery_requested", "ALTER TABLE bookings ADD COLUMN delivery_requested INTEGER DEFAULT 0"),
            ("delivery_address", "ALTER TABLE bookings ADD COLUMN delivery_address TEXT"),
            ("delivery_city", "ALTER TABLE bookings ADD COLUMN delivery_city TEXT"),
            ("delivery_fee", "ALTER TABLE bookings ADD COLUMN delivery_fee REAL"),
            ("delivery_status", "ALTER TABLE bookings ADD COLUMN delivery_status TEXT"),
            ("student_lat", "ALTER TABLE bookings ADD COLUMN student_lat REAL"),
            ("student_lng", "ALTER TABLE bookings ADD COLUMN student_lng REAL"),
            ("rider_lat", "ALTER TABLE bookings ADD COLUMN rider_lat REAL"),
            ("rider_lng", "ALTER TABLE bookings ADD COLUMN rider_lng REAL"),
        ]:
            if col not in booking_cols:
                conn.execute(text(ddl))
        conn.commit()


@app.on_event("startup")
def on_startup():
    _ensure_schema()
    db = None
    try:
        from .database import SessionLocal
        db = SessionLocal()
        for lab in db.query(models.Lab).all():
            addr = (lab.address or "").strip()
            city = (lab.city or "").strip()
            if not addr or addr.lower() == city.lower():
                lab.address = city_place_name(city)
        db.commit()
    except Exception as e:
        print("Warning: could not backfill lab addresses:", e)
    finally:
        if db is not None:
            db.close()


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = auth.decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = auth.get_user_by_email(db, payload.get("sub"))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


def require_admin(current_user: models.User = Depends(get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


def require_lab(current_user: models.User = Depends(get_current_user)):
    if current_user.role != "LAB":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Lab access required")
    return current_user


def _lab_coords(lab: models.Lab):
    if lab and lab.latitude is not None and lab.longitude is not None:
        return lab.latitude, lab.longitude
    return city_coords(lab.city if lab else None)


def _booking_out(db: Session, b: models.Booking) -> schemas.BookingOut:
    lab = db.query(models.Lab).filter(models.Lab.id == b.lab_id).first()
    student = db.query(models.User).filter(models.User.id == b.student_id).first()
    out = schemas.BookingOut(
        id=b.id,
        lab_id=b.lab_id,
        technique=b.technique,
        urgency=b.urgency,
        status=b.status,
        notes=b.notes,
        test_price=getattr(b, "test_price", None),
        result_file_url=getattr(b, "result_file_url", None),
        result_file_name=getattr(b, "result_file_name", None),
        delivery_requested=bool(getattr(b, "delivery_requested", False)),
        delivery_address=getattr(b, "delivery_address", None),
        delivery_city=getattr(b, "delivery_city", None),
        delivery_fee=getattr(b, "delivery_fee", None),
        delivery_status=getattr(b, "delivery_status", None),
        student_lat=getattr(b, "student_lat", None),
        student_lng=getattr(b, "student_lng", None),
        rider_lat=getattr(b, "rider_lat", None),
        rider_lng=getattr(b, "rider_lng", None),
        created_at=b.created_at,
        updated_at=b.updated_at,
        lab_name=lab.name if lab else None,
        lab_city=lab.city if lab else None,
        student_name=student.full_name if student else None,
        student_email=student.email if student else None,
    )
    if lab:
        lat, lng = _lab_coords(lab)
        out.lab_lat = lat
        out.lab_lng = lng
    return out


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "LabLink backend is running"}


@app.get("/techniques")
def list_techniques(urgency: Optional[str] = "NORMAL"):
    """All requestable tests with min price and urgency-adjusted estimate."""
    from .technique_catalog import (
        TECHNIQUE_CATALOG,
        URGENCY_MULTIPLIERS,
        URGENCY_HINTS,
        estimate_price,
    )

    urg = (urgency or "NORMAL").upper()
    items = []
    for t in TECHNIQUE_CATALOG:
        items.append({
            **t,
            "estimated_price": estimate_price(t["min_price"], urg),
            "urgency": urg,
            "urgency_multiplier": URGENCY_MULTIPLIERS.get(urg, 1.0),
            "urgency_hint": URGENCY_HINTS.get(urg, ""),
        })
    return {
        "urgency": urg,
        "multipliers": URGENCY_MULTIPLIERS,
        "hints": URGENCY_HINTS,
        "techniques": items,
    }


@app.post("/auth/send-otp")
def send_otp(payload: schemas.SendOTPRequest, db: Session = Depends(get_db)):
    role = payload.role.upper()
    if role not in ("STUDENT", "LAB"):
        raise HTTPException(status_code=400, detail="Role must be STUDENT or LAB")
    email = auth.require_allowed_email_domain(payload.email)
    password = auth.require_strong_password(payload.password)
    if auth.get_user_by_email(db, email):
        raise HTTPException(status_code=400, detail="Email already registered")
    otp = generate_otp()
    _otp_store[email] = {
        "otp": otp,
        "expires_at": datetime.utcnow() + timedelta(minutes=10),
        "full_name": payload.full_name.strip(),
        "password": password,
        "role": role,
        "purpose": "register",
        "verified": False,
    }
    _save_otp_store(_otp_store)
    sent = send_otp_email(email, otp, payload.full_name, purpose="verify")
    if not sent:
        raise HTTPException(status_code=500, detail="Failed to send OTP email")
    return {"detail": "OTP sent to your email"}


@app.post("/auth/verify-otp", response_model=schemas.UserOut)
def verify_otp(payload: schemas.VerifyOTPRequest, db: Session = Depends(get_db)):
    # Reload from disk in case another worker / reload updated the file
    store = _load_otp_store()
    _otp_store.clear()
    _otp_store.update(store)

    email = str(payload.email).strip().lower()
    code = str(payload.otp).strip()
    entry = _otp_store.get(email)
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP found. Please request a new one")
    if entry.get("purpose") not in (None, "register"):
        raise HTTPException(status_code=400, detail="No registration OTP found. Please request a new one")
    expires = entry["expires_at"]
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires)
    if datetime.utcnow() > expires:
        _otp_store.pop(email, None)
        _save_otp_store(_otp_store)
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one")
    if str(entry["otp"]).strip() != code:
        raise HTTPException(status_code=400, detail="Incorrect OTP")
    if auth.get_user_by_email(db, email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        full_name=entry["full_name"],
        email=email,
        password_hash=auth.get_password_hash(entry["password"]),
        role=entry["role"],
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    _otp_store.pop(email, None)
    _save_otp_store(_otp_store)
    return user


@app.post("/auth/forgot-password/send-otp")
def forgot_password_send_otp(payload: schemas.ForgotPasswordSendOTP, db: Session = Depends(get_db)):
    email = str(payload.email).strip().lower()
    user = auth.get_user_by_email(db, email)
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email")
    otp = generate_otp()
    _otp_store[email] = {
        "otp": otp,
        "expires_at": datetime.utcnow() + timedelta(minutes=10),
        "purpose": "reset",
        "verified": False,
        "full_name": user.full_name or "",
    }
    _save_otp_store(_otp_store)
    sent = send_otp_email(email, otp, user.full_name or "", purpose="reset")
    if not sent:
        raise HTTPException(status_code=500, detail="Failed to send OTP email")
    return {"detail": "OTP sent to your email"}


@app.post("/auth/forgot-password/verify-otp")
def forgot_password_verify_otp(payload: schemas.ForgotPasswordVerifyOTP, db: Session = Depends(get_db)):
    store = _load_otp_store()
    _otp_store.clear()
    _otp_store.update(store)

    email = str(payload.email).strip().lower()
    code = str(payload.otp).strip()
    entry = _otp_store.get(email)
    if not entry or entry.get("purpose") != "reset":
        raise HTTPException(status_code=400, detail="No password-reset OTP found. Please request a new one")
    if not auth.get_user_by_email(db, email):
        raise HTTPException(status_code=404, detail="No account found with this email")
    expires = entry["expires_at"]
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires)
    if datetime.utcnow() > expires:
        _otp_store.pop(email, None)
        _save_otp_store(_otp_store)
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one")
    if str(entry["otp"]).strip() != code:
        raise HTTPException(status_code=400, detail="Incorrect OTP")
    entry["verified"] = True
    _otp_store[email] = entry
    _save_otp_store(_otp_store)
    return {"detail": "Email verified. You can now set a new password.", "verified": True}


@app.post("/auth/forgot-password/reset")
def forgot_password_reset(payload: schemas.ForgotPasswordReset, db: Session = Depends(get_db)):
    store = _load_otp_store()
    _otp_store.clear()
    _otp_store.update(store)

    email = str(payload.email).strip().lower()
    code = str(payload.otp).strip()
    new_password = auth.require_strong_password(payload.new_password)
    entry = _otp_store.get(email)
    if not entry or entry.get("purpose") != "reset":
        raise HTTPException(status_code=400, detail="Verify your email with OTP before resetting password")
    if not entry.get("verified"):
        raise HTTPException(status_code=400, detail="Verify your email with OTP before resetting password")
    expires = entry["expires_at"]
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires)
    if datetime.utcnow() > expires:
        _otp_store.pop(email, None)
        _save_otp_store(_otp_store)
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one")
    if str(entry["otp"]).strip() != code:
        raise HTTPException(status_code=400, detail="Incorrect OTP")
    user = auth.get_user_by_email(db, email)
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email")
    user.password_hash = auth.get_password_hash(new_password)
    db.add(user)
    db.commit()
    _otp_store.pop(email, None)
    _save_otp_store(_otp_store)
    return {"detail": "Password updated successfully. You can sign in now."}


@app.post("/auth/register", response_model=schemas.UserOut)
def register_user(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    email = auth.require_allowed_email_domain(payload.email)
    password = auth.require_strong_password(payload.password)
    existing = auth.get_user_by_email(db, email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = auth.get_password_hash(password)
    user = models.User(
        full_name=payload.full_name,
        email=email,
        password_hash=hashed,
        role=payload.role.upper(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    token_data = {"sub": user.email, "role": user.role}
    access_token = auth.create_access_token(token_data)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
    }


@app.get("/users/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@app.patch("/users/me", response_model=schemas.UserOut)
def update_me(
    payload: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if payload.full_name:
        current_user.full_name = payload.full_name.strip()
    if payload.password:
        current_user.password_hash = auth.get_password_hash(
            auth.require_strong_password(payload.password)
        )
    db.commit()
    db.refresh(current_user)
    return current_user


# ── Labs (Student) ────────────────────────────────────────────────────────────

@app.get("/labs", response_model=List[schemas.LabOut])
def list_labs(
    city: Optional[str] = None,
    technique: Optional[str] = None,
    max_price: Optional[float] = None,
    max_days: Optional[int] = None,
    lab_type: Optional[str] = None,
    sort: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.Lab).filter(models.Lab.status == "APPROVED")
    if city:
        query = query.filter(models.Lab.city.ilike(f"%{city}%"))
    if technique:
        query = query.filter(models.Lab.techniques.ilike(f"%{technique}%"))
    if max_price is not None:
        query = query.filter(models.Lab.price_per_test <= max_price)
    if max_days is not None:
        query = query.filter(models.Lab.turnaround_days <= max_days)
    if lab_type:
        query = query.filter(models.Lab.lab_type.ilike(f"%{lab_type}%"))

    if sort == "price_asc":
        query = query.order_by(models.Lab.price_per_test.asc())
    elif sort == "price_desc":
        query = query.order_by(models.Lab.price_per_test.desc())
    elif sort == "days_asc":
        query = query.order_by(models.Lab.turnaround_days.asc())
    elif sort == "reliability":
        query = query.order_by(models.Lab.reliability_score.desc())
    else:
        query = query.order_by(models.Lab.reliability_score.desc())
    return query.all()


@app.get("/labs/recommended", response_model=List[schemas.LabOut])
def recommended_labs(
    technique: Optional[str] = None,
    urgency: Optional[str] = "NORMAL",
    db: Session = Depends(get_db),
):
    query = db.query(models.Lab).filter(models.Lab.status == "APPROVED")
    if technique:
        query = query.filter(models.Lab.techniques.ilike(f"%{technique}%"))
    return query.order_by(models.Lab.reliability_score.desc()).limit(3).all()


@app.get("/labs/map", response_model=List[schemas.LabOut])
def labs_on_map(db: Session = Depends(get_db)):
    labs = db.query(models.Lab).filter(models.Lab.status == "APPROVED").all()
    out = []
    for lab in labs:
        if lab.latitude is None or lab.longitude is None:
            lat, lng = city_coords(lab.city)
            lab.latitude = lat
            lab.longitude = lng
        # Ensure UI always has a place name (never rely on degrees alone)
        if not (lab.address and str(lab.address).strip()):
            lab.address = city_place_name(lab.city)
        out.append(lab)
    db.commit()
    return out


@app.get("/labs/{lab_id}", response_model=schemas.LabOut)
def get_lab(lab_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    lab = db.query(models.Lab).filter(models.Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    if lab.status != "APPROVED" and current_user.role not in ("ADMIN", "LAB"):
        raise HTTPException(status_code=404, detail="Lab not found")
    return lab


# ── Bookings (Student) ────────────────────────────────────────────────────────

@app.post("/bookings", response_model=schemas.BookingOut)
def create_booking(
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    lab = db.query(models.Lab).filter(models.Lab.id == payload.lab_id, models.Lab.status == "APPROVED").first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found or not approved")
    booking = models.Booking(
        student_id=current_user.id,
        lab_id=payload.lab_id,
        technique=payload.technique,
        urgency=payload.urgency or "NORMAL",
        notes=payload.notes,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


@app.get("/bookings/my", response_model=List[schemas.BookingOut])
def my_bookings(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    bookings = (
        db.query(models.Booking)
        .filter(models.Booking.student_id == current_user.id)
        .order_by(models.Booking.created_at.desc())
        .all()
    )
    return [_booking_out(db, b) for b in bookings]


@app.delete("/bookings/{booking_id}")
def cancel_booking(booking_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id, models.Booking.student_id == current_user.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status not in ("REQUESTED", "CONFIRMED"):
        raise HTTPException(status_code=400, detail="Cannot cancel booking at this stage")
    booking.status = "CANCELLED"
    db.commit()
    return {"detail": "Booking cancelled"}


# ── Lab Owner ─────────────────────────────────────────────────────────────────

@app.post("/lab/register", response_model=schemas.LabOut)
def lab_register(
    payload: schemas.LabCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    existing = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already registered a lab")
    lab = models.Lab(
        name=payload.name,
        city=payload.city,
        techniques=payload.techniques,
        description=payload.description,
        price_per_test=payload.price_per_test,
        turnaround_days=payload.turnaround_days,
        lab_type=payload.lab_type,
        calibration_status=payload.calibration_status,
        status="PENDING",
        owner_id=current_user.id,
        reliability_score=0.0,
        address=(payload.address or "").strip() or city_place_name(payload.city),
        latitude=payload.latitude if payload.latitude is not None else city_coords(payload.city)[0],
        longitude=payload.longitude if payload.longitude is not None else city_coords(payload.city)[1],
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return lab


@app.get("/lab/me", response_model=schemas.LabOut)
def lab_me(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    return lab


@app.patch("/lab/me", response_model=schemas.LabOut)
def lab_update_me(
    payload: schemas.LabUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(lab, field, value)
    db.commit()
    db.refresh(lab)
    return lab


@app.get("/lab/stats", response_model=schemas.LabStats)
def lab_stats(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        return schemas.LabStats(
            total_bookings=0, pending_bookings=0, active_bookings=0, completed_bookings=0
        )
    q = db.query(models.Booking).filter(models.Booking.lab_id == lab.id)
    total = q.count()
    pending = db.query(models.Booking).filter(
        models.Booking.lab_id == lab.id, models.Booking.status == "REQUESTED"
    ).count()
    active = db.query(models.Booking).filter(
        models.Booking.lab_id == lab.id,
        models.Booking.status.in_(["CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY"]),
    ).count()
    completed = db.query(models.Booking).filter(
        models.Booking.lab_id == lab.id, models.Booking.status == "COMPLETED"
    ).count()
    return schemas.LabStats(
        total_bookings=total,
        pending_bookings=pending,
        active_bookings=active,
        completed_bookings=completed,
    )


@app.get("/lab/bookings", response_model=List[schemas.BookingOut])
def lab_bookings(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        return []
    bookings = (
        db.query(models.Booking)
        .filter(models.Booking.lab_id == lab.id)
        .order_by(models.Booking.created_at.desc())
        .all()
    )
    return [_booking_out(db, b) for b in bookings]


@app.put("/lab/bookings/{booking_id}/status")
def lab_update_booking_status(
    booking_id: int,
    payload: schemas.BookingStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id, models.Booking.lab_id == lab.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    new_status = payload.status.upper()
    if new_status not in VALID_BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    booking.status = new_status
    booking.updated_at = datetime.utcnow()
    if new_status == "OUT_FOR_DELIVERY":
        booking.delivery_status = "OUT_FOR_DELIVERY"
        lab_lat, lab_lng = _lab_coords(lab)
        booking.rider_lat = lab_lat
        booking.rider_lng = lab_lng
    if new_status == "COMPLETED" and booking.delivery_requested:
        booking.delivery_status = "DELIVERED"
    db.commit()
    return {"detail": "Status updated", "status": new_status}


@app.get("/bookings/{booking_id}", response_model=schemas.BookingOut)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    is_lab = lab and lab.owner_id == current_user.id
    is_student = booking.student_id == current_user.id
    if not (is_student or is_lab or current_user.role == "ADMIN"):
        raise HTTPException(status_code=403, detail="Not allowed")
    return _booking_out(db, booking)


def _booking_result_path(booking: models.Booking) -> Path:
    if not booking.result_file_url:
        raise HTTPException(status_code=404, detail="No result file uploaded yet")
    # Stored as /uploads/results/<filename>
    name = Path(str(booking.result_file_url)).name
    path = UPLOAD_DIR / name
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="Result file missing on server")
    return path


@app.get("/bookings/{booking_id}/result")
def download_booking_result(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Authenticated download/view of the lab-uploaded test result for student or lab."""
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    is_lab = lab and lab.owner_id == current_user.id
    is_student = booking.student_id == current_user.id
    if not (is_student or is_lab or current_user.role == "ADMIN"):
        raise HTTPException(status_code=403, detail="Not allowed")

    path = _booking_result_path(booking)
    filename = booking.result_file_name or path.name
    media = "application/pdf"
    lower = filename.lower()
    if lower.endswith((".png", ".jpg", ".jpeg", ".gif", ".webp")):
        media = f"image/{ 'jpeg' if lower.endswith('.jpg') else lower.rsplit('.', 1)[-1] }"
    elif lower.endswith(".pdf"):
        media = "application/pdf"
    else:
        media = "application/octet-stream"

    return FileResponse(
        path=str(path),
        media_type=media,
        filename=filename,
        content_disposition_type="inline",
    )


@app.get("/bookings/{booking_id}/track", response_model=schemas.TrackOut)
def track_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    is_lab = lab and lab.owner_id == current_user.id
    if not (booking.student_id == current_user.id or is_lab or current_user.role == "ADMIN"):
        raise HTTPException(status_code=403, detail="Not allowed")
    lab_lat, lab_lng = _lab_coords(lab) if lab else (None, None)
    return schemas.TrackOut(
        booking_id=booking.id,
        status=booking.status,
        delivery_status=booking.delivery_status,
        lab_name=lab.name if lab else None,
        lab_lat=lab_lat,
        lab_lng=lab_lng,
        student_lat=booking.student_lat,
        student_lng=booking.student_lng,
        rider_lat=booking.rider_lat,
        rider_lng=booking.rider_lng,
        delivery_address=booking.delivery_address,
        delivery_fee=booking.delivery_fee,
    )


@app.post("/student/bookings/{booking_id}/delivery", response_model=schemas.BookingOut)
def request_delivery(
    booking_id: int,
    payload: schemas.DeliveryRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id,
        models.Booking.student_id == current_user.id,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status in ("CANCELLED", "COMPLETED"):
        raise HTTPException(status_code=400, detail="Cannot request delivery for this booking")
    if booking.status not in ("REPORT_READY", "TESTING", "SAMPLE_RECEIVED", "CONFIRMED", "OUT_FOR_DELIVERY"):
        raise HTTPException(status_code=400, detail="Delivery available once testing has started or report is ready")

    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    dest_lat = payload.student_lat
    dest_lng = payload.student_lng
    if dest_lat is None or dest_lng is None:
        dest_lat, dest_lng = city_coords(payload.delivery_city)
    lab_lat, lab_lng = _lab_coords(lab) if lab else city_coords(None)
    fee = estimate_delivery_fee(
        lab.city if lab else None,
        payload.delivery_city,
        lab_lat,
        lab_lng,
        dest_lat,
        dest_lng,
    )
    booking.delivery_requested = True
    booking.delivery_address = payload.delivery_address.strip()
    booking.delivery_city = payload.delivery_city.strip()
    booking.delivery_fee = fee
    booking.delivery_status = "QUOTED"
    booking.student_lat = dest_lat
    booking.student_lng = dest_lng
    booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


@app.get("/student/bookings/{booking_id}/delivery-quote", response_model=schemas.DeliveryQuoteOut)
def delivery_quote(
    booking_id: int,
    city: str,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id,
        models.Booking.student_id == current_user.id,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    dest_lat, dest_lng = (lat, lng) if lat is not None and lng is not None else city_coords(city)
    lab_lat, lab_lng = _lab_coords(lab) if lab else city_coords(None)
    fee = estimate_delivery_fee(lab.city if lab else None, city, lab_lat, lab_lng, dest_lat, dest_lng)
    return schemas.DeliveryQuoteOut(
        delivery_fee=fee,
        delivery_city=city,
        lab_city=lab.city if lab else None,
        message=f"Estimated delivery from {lab.city if lab else 'lab'} to {city}: Rs {int(fee)}",
    )


@app.post("/lab/bookings/{booking_id}/result", response_model=schemas.BookingOut)
async def upload_result(
    booking_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id, models.Booking.lab_id == lab.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    ext = Path(file.filename or "report.pdf").suffix or ".pdf"
    safe_name = f"{booking_id}_{uuid.uuid4().hex[:10]}{ext}"
    dest = UPLOAD_DIR / safe_name
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    booking.result_file_name = file.filename or safe_name
    booking.result_file_url = f"/uploads/results/{safe_name}"
    if booking.status in ("TESTING", "SAMPLE_RECEIVED", "CONFIRMED"):
        booking.status = "REPORT_READY"
    booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


@app.put("/lab/bookings/{booking_id}/rider", response_model=schemas.BookingOut)
def update_rider_location(
    booking_id: int,
    payload: schemas.RiderLocationUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id, models.Booking.lab_id == lab.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking.rider_lat = payload.rider_lat
    booking.rider_lng = payload.rider_lng
    if booking.delivery_requested and booking.status == "REPORT_READY":
        booking.status = "OUT_FOR_DELIVERY"
        booking.delivery_status = "OUT_FOR_DELIVERY"
    booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


@app.post("/lab/bookings/{booking_id}/start-delivery", response_model=schemas.BookingOut)
def start_delivery(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No lab registered yet")
    booking = db.query(models.Booking).filter(
        models.Booking.id == booking_id, models.Booking.lab_id == lab.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if not booking.delivery_requested:
        raise HTTPException(status_code=400, detail="Student has not requested delivery")
    lab_lat, lab_lng = _lab_coords(lab)
    booking.status = "OUT_FOR_DELIVERY"
    booking.delivery_status = "OUT_FOR_DELIVERY"
    booking.rider_lat = lab_lat
    booking.rider_lng = lab_lng
    booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


# ── Reviews ───────────────────────────────────────────────────────────────────

@app.post("/reviews", response_model=schemas.ReviewOut)
def create_review(
    payload: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    booking = db.query(models.Booking).filter(
        models.Booking.id == payload.booking_id,
        models.Booking.student_id == current_user.id,
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "COMPLETED":
        raise HTTPException(status_code=400, detail="Can only review completed bookings")
    existing = db.query(models.Review).filter(models.Review.booking_id == booking.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already reviewed this booking")

    review = models.Review(
        booking_id=booking.id,
        student_id=current_user.id,
        lab_id=booking.lab_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)

    # Update lab reliability as simple average
    lab = db.query(models.Lab).filter(models.Lab.id == booking.lab_id).first()
    if lab:
        reviews = db.query(models.Review).filter(models.Review.lab_id == lab.id).all()
        ratings = [r.rating for r in reviews] + [payload.rating]
        lab.reliability_score = round(sum(ratings) / len(ratings), 2)

    db.commit()
    db.refresh(review)
    out = schemas.ReviewOut.model_validate(review)
    out.student_name = current_user.full_name
    return out


@app.get("/labs/{lab_id}/reviews", response_model=List[schemas.ReviewOut])
def lab_reviews(lab_id: int, db: Session = Depends(get_db)):
    reviews = (
        db.query(models.Review)
        .filter(models.Review.lab_id == lab_id)
        .order_by(models.Review.created_at.desc())
        .all()
    )
    lab = db.query(models.Lab).filter(models.Lab.id == lab_id).first()
    result = []
    for r in reviews:
        out = schemas.ReviewOut.model_validate(r)
        student = db.query(models.User).filter(models.User.id == r.student_id).first()
        out.student_name = student.full_name if student else None
        out.lab_name = lab.name if lab else None
        result.append(out)
    return result


@app.get("/lab/reviews", response_model=List[schemas.ReviewOut])
def my_lab_reviews(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        return []
    reviews = (
        db.query(models.Review)
        .filter(models.Review.lab_id == lab.id)
        .order_by(models.Review.created_at.desc())
        .all()
    )
    result = []
    for r in reviews:
        out = schemas.ReviewOut.model_validate(r)
        student = db.query(models.User).filter(models.User.id == r.student_id).first()
        out.student_name = student.full_name if student else None
        out.lab_name = lab.name
        result.append(out)
    return result


# ── Admin ─────────────────────────────────────────────────────────────────────

@app.get("/admin/stats", response_model=schemas.AdminStats)
def admin_stats(db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    total_students = db.query(models.User).filter(models.User.role == "STUDENT").count()
    total_lab_owners = db.query(models.User).filter(models.User.role == "LAB").count()
    total_users = total_students + total_lab_owners
    total_labs = db.query(models.Lab).count()
    pending_labs = db.query(models.Lab).filter(models.Lab.status == "PENDING").count()
    total_bookings = db.query(models.Booking).count()
    active_bookings = db.query(models.Booking).filter(
        models.Booking.status.in_(["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING"])
    ).count()
    reviews = db.query(models.Review).all()
    total_reviews = len(reviews)
    avg_rating = round(sum(r.rating for r in reviews) / total_reviews, 2) if total_reviews else 0.0
    return schemas.AdminStats(
        total_users=total_users,
        total_students=total_students,
        total_lab_owners=total_lab_owners,
        total_labs=total_labs,
        pending_labs=pending_labs,
        total_bookings=total_bookings,
        active_bookings=active_bookings,
        total_reviews=total_reviews,
        avg_rating=avg_rating,
    )


@app.get("/admin/labs", response_model=List[schemas.LabOut])
def admin_list_labs(db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    return db.query(models.Lab).order_by(models.Lab.created_at.desc()).all()


def _set_lab_status(db: Session, lab_id: int, new_status: str):
    lab = db.query(models.Lab).filter(models.Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    lab.status = new_status
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return lab


@app.put("/admin/labs/{lab_id}/approve", response_model=schemas.LabOut)
@app.post("/admin/labs/{lab_id}/approve", response_model=schemas.LabOut)
def approve_lab(lab_id: int, db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    return _set_lab_status(db, lab_id, "APPROVED")


@app.put("/admin/labs/{lab_id}/reject", response_model=schemas.LabOut)
@app.post("/admin/labs/{lab_id}/reject", response_model=schemas.LabOut)
def reject_lab(lab_id: int, db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    return _set_lab_status(db, lab_id, "REJECTED")


@app.get("/admin/bookings", response_model=List[schemas.AdminBookingOut])
def admin_list_bookings(db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    bookings = db.query(models.Booking).order_by(models.Booking.created_at.desc()).all()
    result = []
    for b in bookings:
        lab = db.query(models.Lab).filter(models.Lab.id == b.lab_id).first()
        student = db.query(models.User).filter(models.User.id == b.student_id).first()
        out = schemas.AdminBookingOut.model_validate(b)
        out.lab_name = lab.name if lab else None
        out.student_name = student.full_name if student else None
        out.student_email = student.email if student else None
        result.append(out)
    return result


@app.put("/admin/bookings/{booking_id}/status")
def update_booking_status(
    booking_id: int,
    payload: schemas.BookingStatusUpdate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin),
):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    new_status = payload.status.upper()
    if new_status not in VALID_BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    booking.status = new_status
    booking.updated_at = datetime.utcnow()
    db.commit()
    return {"detail": "Status updated"}


@app.get("/admin/users", response_model=List[schemas.UserOut])
def admin_list_users(db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    return (
        db.query(models.User)
        .filter(models.User.role.in_(["STUDENT", "LAB"]))
        .order_by(models.User.created_at.desc())
        .all()
    )


@app.get("/admin/reviews", response_model=List[schemas.ReviewOut])
def admin_list_reviews(db: Session = Depends(get_db), admin: models.User = Depends(require_admin)):
    reviews = db.query(models.Review).order_by(models.Review.created_at.desc()).all()
    result = []
    for r in reviews:
        out = schemas.ReviewOut.model_validate(r)
        student = db.query(models.User).filter(models.User.id == r.student_id).first()
        lab = db.query(models.Lab).filter(models.Lab.id == r.lab_id).first()
        out.student_name = student.full_name if student else None
        out.lab_name = lab.name if lab else None
        result.append(out)
    return result


# ── Student aliases ───────────────────────────────────────────────────────────

@app.get("/student/stats", response_model=schemas.StudentStats)
def student_stats(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    total = db.query(models.Booking).filter(models.Booking.student_id == current_user.id).count()
    active = db.query(models.Booking).filter(
        models.Booking.student_id == current_user.id,
        models.Booking.status.in_(["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY"]),
    ).count()
    completed = db.query(models.Booking).filter(
        models.Booking.student_id == current_user.id,
        models.Booking.status == "COMPLETED",
    ).count()
    return schemas.StudentStats(total_bookings=total, active_orders=active, completed_orders=completed)


@app.get("/student/bookings", response_model=List[schemas.BookingOut])
def student_bookings(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    bookings = (
        db.query(models.Booking)
        .filter(models.Booking.student_id == current_user.id)
        .order_by(models.Booking.created_at.desc())
        .all()
    )
    return [_booking_out(db, b) for b in bookings]


@app.post("/student/bookings", response_model=schemas.BookingOut)
def student_create_booking(
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return create_booking(payload, db, current_user)


# ── Test Requests + Bidding ───────────────────────────────────────────────────

def _bid_out(db: Session, bid: models.Bid) -> schemas.BidOut:
    lab = db.query(models.Lab).filter(models.Lab.id == bid.lab_id).first()
    out = schemas.BidOut.model_validate(bid)
    if lab:
        out.lab_name = lab.name
        out.lab_city = lab.city
        addr = (lab.address or "").strip()
        out.lab_address = addr or city_place_name(lab.city)
        out.reliability_score = lab.reliability_score
    return out


def _request_out(db: Session, req: models.TestRequest, include_bids: bool = False) -> schemas.TestRequestOut:
    student = db.query(models.User).filter(models.User.id == req.student_id).first()
    bid_count = db.query(models.Bid).filter(models.Bid.request_id == req.id).count()
    out = schemas.TestRequestOut.model_validate(req)
    out.student_name = student.full_name if student else None
    out.bid_count = bid_count
    if include_bids:
        bids = (
            db.query(models.Bid)
            .filter(models.Bid.request_id == req.id)
            .order_by(models.Bid.price.asc())
            .all()
        )
        out.bids = [_bid_out(db, b) for b in bids]
    return out


@app.post("/student/requests", response_model=schemas.TestRequestOut)
def create_test_request(
    payload: schemas.TestRequestCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != "STUDENT":
        raise HTTPException(status_code=403, detail="Only students can create requests")
    if not payload.technique.strip():
        raise HTTPException(status_code=400, detail="Technique is required")
    req = models.TestRequest(
        student_id=current_user.id,
        technique=payload.technique.strip(),
        city=(payload.city or "").strip() or None,
        urgency=(payload.urgency or "NORMAL").upper(),
        notes=payload.notes,
        budget_max=payload.budget_max,
        status="OPEN",
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return _request_out(db, req)


@app.get("/student/requests", response_model=List[schemas.TestRequestOut])
def my_test_requests(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    reqs = (
        db.query(models.TestRequest)
        .filter(models.TestRequest.student_id == current_user.id)
        .order_by(models.TestRequest.created_at.desc())
        .all()
    )
    return [_request_out(db, r) for r in reqs]


@app.get("/student/requests/{request_id}", response_model=schemas.TestRequestOut)
def get_test_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = db.query(models.TestRequest).filter(models.TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    # Student owner, or lab (to view details before bidding), or admin
    if current_user.role == "STUDENT" and req.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your request")
    return _request_out(db, req, include_bids=(current_user.role in ("STUDENT", "ADMIN") and (
        current_user.role == "ADMIN" or req.student_id == current_user.id
    )))


@app.delete("/student/requests/{request_id}")
def cancel_test_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = db.query(models.TestRequest).filter(
        models.TestRequest.id == request_id,
        models.TestRequest.student_id == current_user.id,
    ).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status not in ("OPEN", "IN_BIDDING"):
        raise HTTPException(status_code=400, detail="Cannot cancel this request")
    req.status = "CANCELLED"
    db.query(models.Bid).filter(
        models.Bid.request_id == req.id, models.Bid.status == "PENDING"
    ).update({"status": "REJECTED"})
    db.commit()
    return {"detail": "Request cancelled"}


@app.post("/student/requests/{request_id}/accept-bid", response_model=schemas.BookingOut)
def accept_bid(
    request_id: int,
    payload: schemas.AcceptBidRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = db.query(models.TestRequest).filter(
        models.TestRequest.id == request_id,
        models.TestRequest.student_id == current_user.id,
    ).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status not in ("OPEN", "IN_BIDDING"):
        raise HTTPException(status_code=400, detail="Request is not open for bidding")

    bid = db.query(models.Bid).filter(
        models.Bid.id == payload.bid_id,
        models.Bid.request_id == request_id,
        models.Bid.status == "PENDING",
    ).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")

    lab = db.query(models.Lab).filter(models.Lab.id == bid.lab_id, models.Lab.status == "APPROVED").first()
    if not lab:
        raise HTTPException(status_code=400, detail="Lab is not available")

    # Accept this bid, reject others
    bid.status = "ACCEPTED"
    db.query(models.Bid).filter(
        models.Bid.request_id == request_id,
        models.Bid.id != bid.id,
        models.Bid.status == "PENDING",
    ).update({"status": "REJECTED"})
    req.status = "BOOKED"

    booking = models.Booking(
        student_id=current_user.id,
        lab_id=bid.lab_id,
        technique=req.technique,
        urgency=req.urgency,
        notes=(req.notes or "") + (f" | Bid: Rs {bid.price}, {bid.turnaround_days} days"),
        status="CONFIRMED",
        test_price=bid.price,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return _booking_out(db, booking)


@app.get("/lab/requests/open", response_model=List[schemas.TestRequestOut])
def lab_open_requests(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab or lab.status != "APPROVED":
        return []

    reqs = (
        db.query(models.TestRequest)
        .filter(models.TestRequest.status.in_(["OPEN", "IN_BIDDING"]))
        .order_by(models.TestRequest.created_at.desc())
        .all()
    )
    # Prefer technique match; still show others so labs can bid
    tech = (lab.techniques or "").lower()
    matched, other = [], []
    for r in reqs:
        if r.technique.lower() in tech or any(
            t.strip() and t.strip().lower() in r.technique.lower()
            for t in (lab.techniques or "").split(",")
        ):
            matched.append(r)
        else:
            other.append(r)
    ordered = matched + other
    # Filter by city if request has city and lab city differs (soft filter: keep all for FYP demo)
    return [_request_out(db, r) for r in ordered]


@app.post("/lab/bids", response_model=schemas.BidOut)
def lab_submit_bid(
    payload: schemas.BidCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_lab),
):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Register your lab first")
    if lab.status != "APPROVED":
        raise HTTPException(status_code=400, detail="Lab must be approved before bidding")

    req = db.query(models.TestRequest).filter(models.TestRequest.id == payload.request_id).first()
    if not req or req.status not in ("OPEN", "IN_BIDDING"):
        raise HTTPException(status_code=400, detail="Request is not open for bids")

    if payload.price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than 0")

    existing = db.query(models.Bid).filter(
        models.Bid.request_id == req.id,
        models.Bid.lab_id == lab.id,
        models.Bid.status == "PENDING",
    ).first()
    if existing:
        existing.price = payload.price
        existing.turnaround_days = payload.turnaround_days
        existing.message = payload.message
        db.commit()
        db.refresh(existing)
        if req.status == "OPEN":
            req.status = "IN_BIDDING"
            db.commit()
        return _bid_out(db, existing)

    bid = models.Bid(
        request_id=req.id,
        lab_id=lab.id,
        price=payload.price,
        turnaround_days=payload.turnaround_days,
        message=payload.message,
        status="PENDING",
    )
    db.add(bid)
    if req.status == "OPEN":
        req.status = "IN_BIDDING"
    db.commit()
    db.refresh(bid)
    return _bid_out(db, bid)


@app.get("/lab/bids", response_model=List[schemas.BidOut])
def lab_my_bids(db: Session = Depends(get_db), current_user: models.User = Depends(require_lab)):
    lab = db.query(models.Lab).filter(models.Lab.owner_id == current_user.id).first()
    if not lab:
        return []
    bids = (
        db.query(models.Bid)
        .filter(models.Bid.lab_id == lab.id)
        .order_by(models.Bid.created_at.desc())
        .all()
    )
    return [_bid_out(db, b) for b in bids]

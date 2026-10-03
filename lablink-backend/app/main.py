from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta

from .database import Base, engine, get_db
from . import models, schemas, auth
from .email_utils import generate_otp, send_otp_email
from .models import (
    User, UserRole, Lab, LabStatus, Technique,
    TestRequest, TestRequestStatus, TestRequestUrgency,
    Bid, BidStatus, Booking, BookingStatus,
    lab_technique
)
from .technique_catalog import (
    TECHNIQUE_CATALOG,
    URGENCY_HINTS,
    with_urgency_prices,
)

# ── Create all tables ─────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(title="LabLink Pakistan API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # mobile app connects from device IP
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

_otp_store: dict = {}

# ── Helpers ───────────────────────────────────────────────────────────────────

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = auth.decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = auth.get_user_by_email(db, payload.get("sub"))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user

def require_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

def require_student(current_user: User = Depends(get_current_user)):
    if current_user.role != "STUDENT":
        raise HTTPException(status_code=403, detail="Students only")
    return current_user

def require_lab_owner(current_user: User = Depends(get_current_user)):
    if current_user.role != "LAB_OWNER":
        raise HTTPException(status_code=403, detail="Lab owners only")
    return current_user

# ── Root ──────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"message": "LabLink backend is running"}

# ── Auth ──────────────────────────────────────────────────────────────────────

@app.post("/auth/send-otp")
def send_otp(payload: schemas.SendOTPRequest, db: Session = Depends(get_db)):
    if auth.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    otp = generate_otp()
    _otp_store[payload.email] = {
        "otp": otp,
        "expires_at": datetime.utcnow() + timedelta(minutes=10),
        "full_name": payload.full_name,
        "password": payload.password,
        "role": payload.role.upper(),
    }
    sent = send_otp_email(payload.email, otp, payload.full_name)
    if not sent:
        raise HTTPException(status_code=500, detail="Failed to send OTP email")
    return {"detail": "OTP sent to your email"}


@app.post("/auth/verify-otp", response_model=schemas.UserOut)
def verify_otp(payload: schemas.VerifyOTPRequest, db: Session = Depends(get_db)):
    entry = _otp_store.get(payload.email)
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP found. Please request a new one")
    if datetime.utcnow() > entry["expires_at"]:
        _otp_store.pop(payload.email, None)
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new one")
    if entry["otp"] != payload.otp:
        raise HTTPException(status_code=400, detail="Incorrect OTP")
    if auth.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        full_name=entry["full_name"],
        email=payload.email,
        password_hash=auth.get_password_hash(entry["password"]),
        role=entry["role"],
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    _otp_store.pop(payload.email, None)
    return user


@app.post("/auth/register", response_model=schemas.UserOut)
def register_user(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    if auth.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=auth.get_password_hash(payload.password),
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
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    token = auth.create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "role": user.role, "full_name": user.full_name}


@app.get("/users/me", response_model=schemas.UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ── Techniques ────────────────────────────────────────────────────────────────

@app.get("/techniques")
def list_techniques(
    urgency: Optional[str] = "NORMAL",
    db: Session = Depends(get_db),
):
    """Return the full categorized test catalog (used by the student technique drawer)."""
    # Prefer the built-in commercial catalog when available
    if TECHNIQUE_CATALOG:
        return {
            "techniques": with_urgency_prices(urgency or "NORMAL"),
            "urgency_hints": URGENCY_HINTS,
            "count": len(TECHNIQUE_CATALOG),
        }
    rows = db.query(Technique).order_by(Technique.name).all()
    return {
        "techniques": [
            {
                "id": f"db_{t.id}",
                "name": t.name,
                "code": str(t.id),
                "category": "Other Lab Tests",
                "min_price": 0,
                "typical_days": 5,
                "description": t.name,
                "estimated_price": 0,
            }
            for t in rows
        ],
        "urgency_hints": URGENCY_HINTS,
        "count": len(rows),
    }


# ── Labs ──────────────────────────────────────────────────────────────────────

@app.get("/labs", response_model=List[schemas.LabOut])
def list_labs(
    city: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Lab).filter(Lab.status == "APPROVED")
    if city:
        query = query.filter(Lab.city.ilike(f"%{city}%"))
    return query.all()


@app.get("/labs/my", response_model=schemas.LabOut)
def get_my_lab(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    lab = db.query(Lab).filter(Lab.user_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab profile not found")
    return lab


@app.post("/labs", response_model=schemas.LabOut)
def register_lab(
    payload: schemas.LabCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    existing = db.query(Lab).filter(Lab.user_id == current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Lab already registered for this account")
    lab = Lab(
        user_id=current_user.id,
        lab_name=payload.lab_name,
        city=payload.city,
        address=payload.address,
        price_range=payload.price_range,
        turnaround_time=payload.turnaround_time,
        lab_type=payload.lab_type or "University",
    )
    for tid in payload.technique_ids:
        t = db.query(Technique).filter(Technique.id == tid).first()
        if t:
            lab.techniques.append(t)
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return lab


@app.get("/labs/recommended", response_model=List[schemas.LabOut])
def recommended_labs(
    technique: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Lab).filter(Lab.status == "APPROVED")
    if technique:
        query = query.join(Lab.techniques).filter(Technique.name.ilike(f"%{technique}%"))
    return query.order_by(Lab.reliability_score.desc()).limit(5).all()

# ── Bookings ──────────────────────────────────────────────────────────────────

@app.post("/bookings", response_model=schemas.BookingOut)
def create_booking(
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lab = db.query(Lab).filter(Lab.id == payload.lab_id, Lab.status == "APPROVED").first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found or not approved")
    booking = Booking(
        student_id=current_user.id,
        lab_id=payload.lab_id,
        technique=payload.technique,
        urgency=payload.urgency or "NORMAL",
        notes=payload.notes,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    out = schemas.BookingOut.model_validate(booking)
    out.lab_name = lab.lab_name
    return out


@app.get("/bookings/my", response_model=List[schemas.BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bookings = (
        db.query(Booking)
        .filter(Booking.student_id == current_user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )
    result = []
    for b in bookings:
        lab = db.query(Lab).filter(Lab.id == b.lab_id).first()
        out = schemas.BookingOut.model_validate(b)
        out.lab_name = lab.lab_name if lab else None
        result.append(out)
    return result


@app.delete("/bookings/{booking_id}")
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.student_id == current_user.id
    ).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status not in ("REQUESTED", "CONFIRMED"):
        raise HTTPException(status_code=400, detail="Cannot cancel booking at this stage")
    booking.status = "CANCELLED"
    db.commit()
    return {"detail": "Booking cancelled"}

# ── Test Requests (Bidding Flow) ──────────────────────────────────────────────

@app.post("/test-requests", response_model=schemas.TestRequestRead)
def create_test_request(
    payload: schemas.TestRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    if not payload.technique_ids:
        raise HTTPException(status_code=400, detail="Select at least one technique.")

    techniques = []
    for tid in payload.technique_ids:
        t = db.query(Technique).filter(Technique.id == tid).first()
        if not t:
            raise HTTPException(status_code=404, detail=f"Technique {tid} not found.")
        techniques.append(t)

    req = TestRequest(
        student_id=current_user.id,
        city=payload.city.strip(),
        location_text=payload.location_text,
        latitude=payload.latitude,
        longitude=payload.longitude,
        urgency=payload.urgency,
        preferred_datetime=payload.preferred_datetime,
        notes=payload.notes,
        status=TestRequestStatus.OPEN,
        created_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(hours=24),
    )
    req.techniques = techniques
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@app.get("/test-requests/my", response_model=List[schemas.TestRequestRead])
def my_test_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    return (
        db.query(TestRequest)
        .filter(TestRequest.student_id == current_user.id)
        .order_by(TestRequest.created_at.desc())
        .all()
    )


@app.get("/test-requests/open", response_model=List[schemas.TestRequestRead])
def open_test_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    """Fallback: all open requests (lab owner sees all, filtered by their lab below)."""
    now = datetime.utcnow()
    return (
        db.query(TestRequest)
        .filter(
            TestRequest.status.in_([TestRequestStatus.OPEN, TestRequestStatus.IN_BIDDING]),
            TestRequest.expires_at > now,
        )
        .order_by(TestRequest.created_at.desc())
        .all()
    )


@app.get("/test-requests/{request_id}", response_model=schemas.TestRequestRead)
def get_test_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    req = db.query(TestRequest).filter(TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Test request not found.")
    # students see only their own; lab owners and admins see all
    if current_user.role == "STUDENT" and req.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    return req


@app.get("/test-requests/{request_id}/bids", response_model=List[schemas.BidRead])
def get_request_bids(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    req = db.query(TestRequest).filter(TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Test request not found.")
    if current_user.role == "STUDENT" and req.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")

    bids = db.query(Bid).filter(Bid.test_request_id == request_id).order_by(Bid.created_at.desc()).all()
    result = []
    for bid in bids:
        lab = db.query(Lab).filter(Lab.id == bid.lab_id).first()
        result.append(schemas.BidRead(
            id=bid.id,
            test_request_id=bid.test_request_id,
            lab_id=bid.lab_id,
            price=bid.price,
            turnaround_days=bid.turnaround_days,
            note=bid.note,
            status=bid.status,
            created_at=bid.created_at,
            lab_name=lab.lab_name if lab else None,
            lab_reliability_score=lab.reliability_score if lab else None,
        ))
    return result


@app.post("/test-requests/{request_id}/bids/{bid_id}/accept")
def accept_bid(
    request_id: int,
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    req = db.query(TestRequest).filter(TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Test request not found.")
    if req.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if req.status in (TestRequestStatus.BOOKED, TestRequestStatus.CANCELLED):
        raise HTTPException(status_code=400, detail="Request is already closed.")

    bid = db.query(Bid).filter(Bid.id == bid_id, Bid.test_request_id == request_id).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found.")

    # reject all other bids
    db.query(Bid).filter(
        Bid.test_request_id == request_id,
        Bid.id != bid_id
    ).update({"status": BidStatus.REJECTED})

    bid.status = BidStatus.ACCEPTED
    req.status = TestRequestStatus.BOOKED

    booking = Booking(
        student_id=req.student_id,
        lab_id=bid.lab_id,
        status="REQUESTED",
        test_request_id=req.id,
        accepted_bid_id=bid.id,
    )
    db.add(booking)
    db.commit()
    return {"message": "Bid accepted.", "booking_id": booking.id}


@app.post("/test-requests/{request_id}/cancel")
def cancel_test_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
):
    req = db.query(TestRequest).filter(TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Test request not found.")
    if req.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if req.status == TestRequestStatus.BOOKED:
        raise HTTPException(status_code=400, detail="Cannot cancel a booked request.")
    if req.status == TestRequestStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="Already cancelled.")
    req.status = TestRequestStatus.CANCELLED
    db.commit()
    return {"message": "Request cancelled."}

# ── Lab Owner: open requests + bids ──────────────────────────────────────────

@app.get("/labs/{lab_id}/open-requests", response_model=List[schemas.TestRequestRead])
def open_requests_for_lab(
    lab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found.")
    if lab.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if lab.status != "APPROVED":
        raise HTTPException(status_code=400, detail="Only approved labs can view open requests.")

    now = datetime.utcnow()
    lab_technique_ids = {t.id for t in lab.techniques}

    candidates = (
        db.query(TestRequest)
        .filter(
            TestRequest.status.in_([TestRequestStatus.OPEN, TestRequestStatus.IN_BIDDING]),
            TestRequest.expires_at > now,
            TestRequest.city == lab.city,
        )
        .all()
    )

    matched = []
    for req in candidates:
        req_technique_ids = {t.id for t in req.techniques}
        if req_technique_ids & lab_technique_ids:
            matched.append(req)
    return matched


@app.post("/test-requests/{request_id}/bids", response_model=schemas.BidRead)
def submit_bid(
    request_id: int,
    payload: schemas.BidCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    req = db.query(TestRequest).filter(TestRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Test request not found.")
    if req.status in (TestRequestStatus.BOOKED, TestRequestStatus.CANCELLED):
        raise HTTPException(status_code=400, detail="Request is closed for bidding.")
    if req.expires_at <= datetime.utcnow():
        req.status = TestRequestStatus.CANCELLED
        db.commit()
        raise HTTPException(status_code=400, detail="Request has expired.")

    lab = db.query(Lab).filter(Lab.user_id == current_user.id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab profile not found.")
    if lab.status != "APPROVED":
        raise HTTPException(status_code=400, detail="Your lab must be approved before bidding.")

    existing = db.query(Bid).filter(
        Bid.test_request_id == request_id,
        Bid.lab_id == lab.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already submitted a bid for this request.")

    bid = Bid(
        test_request_id=request_id,
        lab_id=lab.id,
        price=payload.price,
        turnaround_days=payload.turnaround_days,
        note=payload.note,
        status=BidStatus.PENDING,
        created_at=datetime.utcnow(),
    )
    req.status = TestRequestStatus.IN_BIDDING
    db.add(bid)
    db.commit()
    db.refresh(bid)

    return schemas.BidRead(
        id=bid.id,
        test_request_id=bid.test_request_id,
        lab_id=bid.lab_id,
        price=bid.price,
        turnaround_days=bid.turnaround_days,
        note=bid.note,
        status=bid.status,
        created_at=bid.created_at,
        lab_name=lab.lab_name,
        lab_reliability_score=lab.reliability_score,
    )


@app.get("/labs/{lab_id}/bids", response_model=List[schemas.BidRead])
def list_lab_bids(
    lab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found.")
    if lab.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")

    bids = db.query(Bid).filter(Bid.lab_id == lab_id).order_by(Bid.created_at.desc()).all()
    return [
        schemas.BidRead(
            id=b.id,
            test_request_id=b.test_request_id,
            lab_id=b.lab_id,
            price=b.price,
            turnaround_days=b.turnaround_days,
            note=b.note,
            status=b.status,
            created_at=b.created_at,
            lab_name=lab.lab_name,
            lab_reliability_score=lab.reliability_score,
        )
        for b in bids
    ]


@app.delete("/bids/{bid_id}")
def withdraw_bid(
    bid_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_lab_owner),
):
    bid = db.query(Bid).filter(Bid.id == bid_id).first()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found.")
    lab = db.query(Lab).filter(Lab.id == bid.lab_id).first()
    if not lab or lab.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if bid.status != BidStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending bids can be withdrawn.")
    db.delete(bid)
    db.commit()
    return {"message": "Bid withdrawn."}


# ── Admin ─────────────────────────────────────────────────────────────────────

@app.get("/admin/stats", response_model=schemas.AdminStats)
def admin_stats(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return schemas.AdminStats(
        total_users=db.query(User).filter(User.role == "STUDENT").count(),
        total_labs=db.query(Lab).count(),
        pending_labs=db.query(Lab).filter(Lab.status == "PENDING").count(),
        total_bookings=db.query(Booking).count(),
        active_bookings=db.query(Booking).filter(
            Booking.status.in_(["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING"])
        ).count(),
    )


@app.get("/admin/labs", response_model=List[schemas.LabOut])
def admin_list_labs(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(Lab).order_by(Lab.created_at.desc()).all()


@app.patch("/admin/labs/{lab_id}")
def admin_update_lab_status(
    lab_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    new_status = payload.get("status", "").upper()
    if new_status not in ("APPROVED", "REJECTED", "PENDING"):
        raise HTTPException(status_code=400, detail="Invalid status")
    lab.status = new_status
    db.commit()
    db.refresh(lab)
    return schemas.LabOut.model_validate(lab)


@app.put("/admin/labs/{lab_id}/approve", response_model=schemas.LabOut)
def approve_lab(lab_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    lab.status = "APPROVED"
    db.commit()
    db.refresh(lab)
    return lab


@app.put("/admin/labs/{lab_id}/reject", response_model=schemas.LabOut)
def reject_lab(lab_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    lab.status = "REJECTED"
    db.commit()
    db.refresh(lab)
    return lab


@app.get("/admin/bookings", response_model=List[schemas.AdminBookingOut])
def admin_list_bookings(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    bookings = db.query(Booking).order_by(Booking.created_at.desc()).all()
    result = []
    for b in bookings:
        lab = db.query(Lab).filter(Lab.id == b.lab_id).first()
        student = db.query(User).filter(User.id == b.student_id).first()
        out = schemas.AdminBookingOut.model_validate(b)
        out.lab_name = lab.lab_name if lab else None
        out.student_name = student.full_name if student else None
        out.student_email = student.email if student else None
        result.append(out)
    return result


@app.put("/admin/bookings/{booking_id}/status")
def update_booking_status(
    booking_id: int,
    payload: schemas.BookingStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking.status = payload.status
    db.commit()
    return {"detail": "Status updated"}


@app.get("/admin/users", response_model=List[schemas.UserOut])
def admin_list_users(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(User).filter(User.role == "STUDENT").order_by(User.created_at.desc()).all()


@app.get("/admin/bidding-overview")
def admin_bidding_overview(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return {
        "open_requests": db.query(func.count(TestRequest.id)).filter(
            TestRequest.status.in_([TestRequestStatus.OPEN, TestRequestStatus.IN_BIDDING])
        ).scalar() or 0,
        "total_bids":    db.query(func.count(Bid.id)).scalar() or 0,
        "pending_bids":  db.query(func.count(Bid.id)).filter(Bid.status == BidStatus.PENDING).scalar() or 0,
        "accepted_bids": db.query(func.count(Bid.id)).filter(Bid.status == BidStatus.ACCEPTED).scalar() or 0,
    }


# ── Student aliases ───────────────────────────────────────────────────────────

@app.get("/student/stats", response_model=schemas.StudentStats)
def student_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    total = db.query(Booking).filter(Booking.student_id == current_user.id).count()
    active = db.query(Booking).filter(
        Booking.student_id == current_user.id,
        Booking.status.in_(["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY"])
    ).count()
    completed = db.query(Booking).filter(
        Booking.student_id == current_user.id,
        Booking.status == "COMPLETED"
    ).count()
    return schemas.StudentStats(total_bookings=total, active_orders=active, completed_orders=completed)

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field

# ─────────────────────────────────────────────
# Auth / User
# ─────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "STUDENT"

class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str

class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "STUDENT"

class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    full_name: str

# ─────────────────────────────────────────────
# Technique
# ─────────────────────────────────────────────

class TechniqueOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

# ─────────────────────────────────────────────
# Lab
# ─────────────────────────────────────────────

class LabCreate(BaseModel):
    lab_name: str
    city: str
    address: Optional[str] = None
    price_range: Optional[str] = None
    turnaround_time: Optional[str] = None
    lab_type: Optional[str] = "University"
    technique_ids: List[int] = []

class LabOut(BaseModel):
    id: int
    user_id: int
    lab_name: str
    city: str
    address: Optional[str] = None
    price_range: Optional[str] = None
    turnaround_time: Optional[str] = None
    reliability_score: float
    calibration_status: str
    lab_type: str
    status: str
    created_at: Optional[datetime] = None
    techniques: List[TechniqueOut] = []

    class Config:
        from_attributes = True

# ─────────────────────────────────────────────
# Booking
# ─────────────────────────────────────────────

class BookingCreate(BaseModel):
    lab_id: int
    technique: Optional[str] = None
    urgency: Optional[str] = "NORMAL"
    notes: Optional[str] = None

class BookingOut(BaseModel):
    id: int
    student_id: int
    lab_id: int
    technique: Optional[str] = None
    urgency: str
    status: str
    notes: Optional[str] = None
    test_request_id: Optional[int] = None
    accepted_bid_id: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    lab_name: Optional[str] = None

    class Config:
        from_attributes = True

class AdminBookingOut(BookingOut):
    student_name: Optional[str] = None
    student_email: Optional[str] = None

class BookingStatusUpdate(BaseModel):
    status: str

# ─────────────────────────────────────────────
# TestRequest
# ─────────────────────────────────────────────

class TestRequestCreate(BaseModel):
    technique_ids: List[int] = Field(default_factory=list)
    city: str = Field(..., min_length=2, max_length=120)
    location_text: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    urgency: str = "NORMAL"
    preferred_datetime: Optional[datetime] = None
    notes: Optional[str] = None

class TestRequestRead(BaseModel):
    id: int
    student_id: int
    city: str
    location_text: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    urgency: str
    preferred_datetime: Optional[datetime] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime
    expires_at: datetime
    techniques: List[TechniqueOut] = []

    class Config:
        from_attributes = True

# ─────────────────────────────────────────────
# Bid
# ─────────────────────────────────────────────

class BidCreate(BaseModel):
    price: float = Field(..., gt=0)
    turnaround_days: int = Field(..., ge=1)
    note: Optional[str] = None

class BidRead(BaseModel):
    id: int
    test_request_id: int
    lab_id: int
    price: float
    turnaround_days: int
    note: Optional[str] = None
    status: str
    created_at: datetime
    lab_name: Optional[str] = None
    lab_reliability_score: Optional[float] = None

    class Config:
        from_attributes = True

# ─────────────────────────────────────────────
# Stats
# ─────────────────────────────────────────────

class StudentStats(BaseModel):
    total_bookings: int
    active_orders: int
    completed_orders: int

class AdminStats(BaseModel):
    total_users: int
    total_labs: int
    pending_labs: int
    total_bookings: int
    active_bookings: int

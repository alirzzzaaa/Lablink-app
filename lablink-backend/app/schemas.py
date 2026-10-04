from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ── OTP ──────────────────────────────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "STUDENT"


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str


class ForgotPasswordSendOTP(BaseModel):
    email: EmailStr


class ForgotPasswordVerifyOTP(BaseModel):
    email: EmailStr
    otp: str


class ForgotPasswordReset(BaseModel):
    email: EmailStr
    otp: str
    new_password: str = Field(min_length=6)


# ── User ──────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "STUDENT"


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    password: Optional[str] = None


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


# ── Lab ───────────────────────────────────────────────────────────────────────

class LabCreate(BaseModel):
    name: str
    city: str
    techniques: str
    description: Optional[str] = None
    price_per_test: float = 0.0
    turnaround_days: int = 7
    lab_type: str = "University"
    calibration_status: str = "Calibrated"
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class LabUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    techniques: Optional[str] = None
    description: Optional[str] = None
    price_per_test: Optional[float] = None
    turnaround_days: Optional[int] = None
    lab_type: Optional[str] = None
    calibration_status: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class LabOut(BaseModel):
    id: int
    name: str
    city: str
    techniques: str = ""
    description: Optional[str] = None
    price_per_test: float = 0.0
    turnaround_days: int = 7
    reliability_score: float = 0.0
    calibration_status: str = "Calibrated"
    lab_type: str = "University"
    status: str = "PENDING"
    owner_id: Optional[int] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Booking ───────────────────────────────────────────────────────────────────

class BookingCreate(BaseModel):
    lab_id: int
    technique: str
    urgency: Optional[str] = "NORMAL"
    notes: Optional[str] = None


class BookingOut(BaseModel):
    id: int
    lab_id: int
    technique: str
    urgency: str
    status: str
    notes: Optional[str] = None
    test_price: Optional[float] = None
    result_file_url: Optional[str] = None
    result_file_name: Optional[str] = None
    delivery_requested: Optional[bool] = False
    delivery_address: Optional[str] = None
    delivery_city: Optional[str] = None
    delivery_fee: Optional[float] = None
    delivery_status: Optional[str] = None
    student_lat: Optional[float] = None
    student_lng: Optional[float] = None
    rider_lat: Optional[float] = None
    rider_lng: Optional[float] = None
    lab_lat: Optional[float] = None
    lab_lng: Optional[float] = None
    lab_city: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    lab_name: Optional[str] = None
    student_name: Optional[str] = None
    student_email: Optional[str] = None

    class Config:
        from_attributes = True


class AdminBookingOut(BaseModel):
    id: int
    student_id: int
    lab_id: int
    technique: str
    urgency: str
    status: str
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    lab_name: Optional[str] = None
    student_name: Optional[str] = None
    student_email: Optional[str] = None

    class Config:
        from_attributes = True


class BookingStatusUpdate(BaseModel):
    status: str


class DeliveryRequest(BaseModel):
    delivery_address: str
    delivery_city: str
    student_lat: Optional[float] = None
    student_lng: Optional[float] = None


class DeliveryQuoteOut(BaseModel):
    delivery_fee: float
    delivery_city: str
    lab_city: Optional[str] = None
    message: str


class RiderLocationUpdate(BaseModel):
    rider_lat: float
    rider_lng: float


class TrackOut(BaseModel):
    booking_id: int
    status: str
    delivery_status: Optional[str] = None
    lab_name: Optional[str] = None
    lab_lat: Optional[float] = None
    lab_lng: Optional[float] = None
    student_lat: Optional[float] = None
    student_lng: Optional[float] = None
    rider_lat: Optional[float] = None
    rider_lng: Optional[float] = None
    delivery_address: Optional[str] = None
    delivery_fee: Optional[float] = None


# ── Review ────────────────────────────────────────────────────────────────────

class ReviewCreate(BaseModel):
    booking_id: int
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    booking_id: int
    student_id: int
    lab_id: int
    rating: int
    comment: Optional[str] = None
    created_at: Optional[datetime] = None
    student_name: Optional[str] = None
    lab_name: Optional[str] = None

    class Config:
        from_attributes = True


# ── Stats ─────────────────────────────────────────────────────────────────────

class StudentStats(BaseModel):
    total_bookings: int
    active_orders: int
    completed_orders: int


class AdminStats(BaseModel):
    total_users: int
    total_students: int = 0
    total_lab_owners: int = 0
    total_labs: int
    pending_labs: int
    total_bookings: int
    active_bookings: int
    total_reviews: int = 0
    avg_rating: float = 0.0


class LabStats(BaseModel):
    total_bookings: int
    pending_bookings: int
    active_bookings: int
    completed_bookings: int


# ── Test Request + Bidding ────────────────────────────────────────────────────

class TestRequestCreate(BaseModel):
    technique: str
    city: Optional[str] = None
    urgency: Optional[str] = "NORMAL"
    notes: Optional[str] = None
    budget_max: Optional[float] = None


class BidOut(BaseModel):
    id: int
    request_id: int
    lab_id: int
    price: float
    turnaround_days: int
    message: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    lab_name: Optional[str] = None
    lab_city: Optional[str] = None
    lab_address: Optional[str] = None
    reliability_score: Optional[float] = None

    class Config:
        from_attributes = True


class TestRequestOut(BaseModel):
    id: int
    student_id: int
    technique: str
    city: Optional[str] = None
    urgency: str
    notes: Optional[str] = None
    budget_max: Optional[float] = None
    status: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    student_name: Optional[str] = None
    bid_count: Optional[int] = 0
    bids: Optional[List[BidOut]] = None

    class Config:
        from_attributes = True


class BidCreate(BaseModel):
    request_id: int
    price: float
    turnaround_days: int = 7
    message: Optional[str] = None


class AcceptBidRequest(BaseModel):
    bid_id: int

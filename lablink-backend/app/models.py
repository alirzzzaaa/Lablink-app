from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean
from datetime import datetime
from .database import Base


class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    full_name     = Column(String, nullable=False)
    email         = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role          = Column(String, nullable=False, default="STUDENT")  # STUDENT | LAB | ADMIN
    created_at    = Column(DateTime, default=datetime.utcnow)


class Lab(Base):
    __tablename__ = "labs"

    id                 = Column(Integer, primary_key=True, index=True)
    name               = Column(String, nullable=False)
    city               = Column(String, nullable=False)
    techniques         = Column(String, nullable=False)   # comma-separated e.g. "PCR,HPLC"
    description        = Column(Text, nullable=True)
    price_per_test     = Column(Float, nullable=False, default=0.0)
    turnaround_days    = Column(Integer, nullable=False, default=7)
    reliability_score  = Column(Float, nullable=False, default=0.0)
    calibration_status = Column(String, nullable=False, default="Calibrated")
    lab_type           = Column(String, nullable=False, default="University")
    status             = Column(String, nullable=False, default="PENDING")  # PENDING | APPROVED | REJECTED
    owner_id           = Column(Integer, nullable=True)  # FK → users.id (LAB role)
    address            = Column(String, nullable=True)
    latitude           = Column(Float, nullable=True)
    longitude          = Column(Float, nullable=True)
    created_at         = Column(DateTime, default=datetime.utcnow)


class Booking(Base):
    __tablename__ = "bookings"

    id         = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, nullable=False)   # FK → users.id
    lab_id     = Column(Integer, nullable=False)   # FK → labs.id
    technique  = Column(String, nullable=False)
    urgency    = Column(String, nullable=False, default="NORMAL")   # NORMAL | PRIORITY | URGENT
    status     = Column(String, nullable=False, default="REQUESTED")
    # REQUESTED | CONFIRMED | SAMPLE_RECEIVED | TESTING | REPORT_READY | OUT_FOR_DELIVERY | COMPLETED | CANCELLED
    notes      = Column(String, nullable=True)
    test_price = Column(Float, nullable=True)

    # Digital result (lab upload)
    result_file_url  = Column(String, nullable=True)
    result_file_name = Column(String, nullable=True)

    # Physical report delivery
    delivery_requested = Column(Boolean, nullable=False, default=False)
    delivery_address   = Column(String, nullable=True)
    delivery_city      = Column(String, nullable=True)
    delivery_fee       = Column(Float, nullable=True)
    delivery_status    = Column(String, nullable=True)  # NONE | REQUESTED | QUOTED | OUT_FOR_DELIVERY | DELIVERED

    # Map tracking coords
    student_lat = Column(Float, nullable=True)
    student_lng = Column(Float, nullable=True)
    rider_lat   = Column(Float, nullable=True)
    rider_lng   = Column(Float, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Review(Base):
    __tablename__ = "reviews"

    id         = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, nullable=False)
    student_id = Column(Integer, nullable=False)
    lab_id     = Column(Integer, nullable=False)
    rating     = Column(Integer, nullable=False)  # 1–5
    comment    = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class TestRequest(Base):
    """Student posts a test need; labs submit competing bids."""
    __tablename__ = "test_requests"

    id          = Column(Integer, primary_key=True, index=True)
    student_id  = Column(Integer, nullable=False)
    technique   = Column(String, nullable=False)
    city        = Column(String, nullable=True)
    urgency     = Column(String, nullable=False, default="NORMAL")
    notes       = Column(String, nullable=True)
    budget_max  = Column(Float, nullable=True)  # optional max price student can pay
    status      = Column(String, nullable=False, default="OPEN")
    # OPEN | IN_BIDDING | BOOKED | CANCELLED
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Bid(Base):
    __tablename__ = "bids"

    id              = Column(Integer, primary_key=True, index=True)
    request_id      = Column(Integer, nullable=False, index=True)
    lab_id          = Column(Integer, nullable=False)
    price           = Column(Float, nullable=False)
    turnaround_days = Column(Integer, nullable=False, default=7)
    message         = Column(String, nullable=True)
    status          = Column(String, nullable=False, default="PENDING")
    # PENDING | ACCEPTED | REJECTED | WITHDRAWN
    created_at      = Column(DateTime, default=datetime.utcnow)

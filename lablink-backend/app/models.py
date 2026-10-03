from datetime import datetime, timedelta
from enum import Enum
from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Text,
    ForeignKey, Table
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from .database import Base

# ─────────────────────────────────────────────
# Enums
# ─────────────────────────────────────────────

class UserRole(str, Enum):
    STUDENT   = "STUDENT"
    LAB_OWNER = "LAB_OWNER"
    ADMIN     = "ADMIN"

class LabStatus(str, Enum):
    PENDING  = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class BookingStatus(str, Enum):
    REQUESTED      = "REQUESTED"
    CONFIRMED      = "CONFIRMED"
    SAMPLE_RECEIVED = "SAMPLE_RECEIVED"
    TESTING        = "TESTING"
    REPORT_READY   = "REPORT_READY"
    COMPLETED      = "COMPLETED"
    CANCELLED      = "CANCELLED"

class TestRequestUrgency(str, Enum):
    NORMAL = "NORMAL"
    URGENT = "URGENT"

class TestRequestStatus(str, Enum):
    OPEN       = "OPEN"
    IN_BIDDING = "IN_BIDDING"
    BOOKED     = "BOOKED"
    CANCELLED  = "CANCELLED"

class BidStatus(str, Enum):
    PENDING  = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    EXPIRED  = "EXPIRED"

# ─────────────────────────────────────────────
# Association tables
# ─────────────────────────────────────────────

lab_technique = Table(
    "lab_techniques",
    Base.metadata,
    Column("lab_id",       Integer, ForeignKey("labs.id"),       primary_key=True),
    Column("technique_id", Integer, ForeignKey("techniques.id"), primary_key=True),
)

test_request_technique = Table(
    "test_request_technique",
    Base.metadata,
    Column("test_request_id", Integer, ForeignKey("test_requests.id"), primary_key=True),
    Column("technique_id",    Integer, ForeignKey("techniques.id"),    primary_key=True),
)

# ─────────────────────────────────────────────
# User
# ─────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    full_name     = Column(String(255), nullable=False)
    email         = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role          = Column(String(20),  nullable=False, default="STUDENT")
    created_at    = Column(DateTime, default=datetime.utcnow)

    lab           = relationship("Lab",         back_populates="owner",    uselist=False)
    test_requests = relationship("TestRequest", back_populates="student")
    bookings      = relationship("Booking",     back_populates="student")

# ─────────────────────────────────────────────
# Technique
# ─────────────────────────────────────────────

class Technique(Base):
    __tablename__ = "techniques"

    id   = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)

    labs          = relationship("Lab",         secondary=lab_technique,            back_populates="techniques")
    test_requests = relationship("TestRequest", secondary=test_request_technique,   back_populates="techniques")

# ─────────────────────────────────────────────
# Lab
# ─────────────────────────────────────────────

class Lab(Base):
    __tablename__ = "labs"

    id                 = Column(Integer, primary_key=True, index=True)
    user_id            = Column(Integer, ForeignKey("users.id"), nullable=False)
    lab_name           = Column(String(255), nullable=False)
    city               = Column(String(120), nullable=False)
    address            = Column(String(255), nullable=True)
    price_range        = Column(String(100), nullable=True)
    turnaround_time    = Column(String(100), nullable=True)
    reliability_score  = Column(Float, default=0.0)
    calibration_status = Column(String(50),  default="Calibrated")
    lab_type           = Column(String(50),  default="University")
    status             = Column(String(20),  nullable=False, default="PENDING")
    created_at         = Column(DateTime, default=datetime.utcnow)

    owner      = relationship("User",      back_populates="lab")
    techniques = relationship("Technique", secondary=lab_technique, back_populates="labs")
    bids       = relationship("Bid",       back_populates="lab")

# ─────────────────────────────────────────────
# TestRequest
# ─────────────────────────────────────────────

class TestRequest(Base):
    __tablename__ = "test_requests"

    id                 = Column(Integer, primary_key=True, index=True)
    student_id         = Column(Integer, ForeignKey("users.id"), nullable=False)
    city               = Column(String(120), nullable=False)
    location_text      = Column(String(255), nullable=True)
    latitude           = Column(Float, nullable=True)
    longitude          = Column(Float, nullable=True)
    urgency            = Column(SQLEnum(TestRequestUrgency), default=TestRequestUrgency.NORMAL, nullable=False)
    preferred_datetime = Column(DateTime, nullable=True)
    notes              = Column(Text, nullable=True)
    status             = Column(SQLEnum(TestRequestStatus), default=TestRequestStatus.OPEN, nullable=False)
    created_at         = Column(DateTime, default=datetime.utcnow)
    expires_at         = Column(DateTime, nullable=False)

    student    = relationship("User",      back_populates="test_requests")
    techniques = relationship("Technique", secondary=test_request_technique, back_populates="test_requests")
    bids       = relationship("Bid",       back_populates="test_request", cascade="all, delete-orphan")

# ─────────────────────────────────────────────
# Bid
# ─────────────────────────────────────────────

class Bid(Base):
    __tablename__ = "bids"

    id              = Column(Integer, primary_key=True, index=True)
    test_request_id = Column(Integer, ForeignKey("test_requests.id"), nullable=False)
    lab_id          = Column(Integer, ForeignKey("labs.id"),          nullable=False)
    price           = Column(Float,   nullable=False)
    turnaround_days = Column(Integer, nullable=False)
    note            = Column(Text,    nullable=True)
    status          = Column(SQLEnum(BidStatus), default=BidStatus.PENDING, nullable=False)
    created_at      = Column(DateTime, default=datetime.utcnow)

    test_request     = relationship("TestRequest", back_populates="bids")
    lab              = relationship("Lab",         back_populates="bids")
    accepted_booking = relationship("Booking",     back_populates="accepted_bid", uselist=False)

# ─────────────────────────────────────────────
# Booking
# ─────────────────────────────────────────────

class Booking(Base):
    __tablename__ = "bookings"

    id              = Column(Integer, primary_key=True, index=True)
    student_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    lab_id          = Column(Integer, ForeignKey("labs.id"),  nullable=False)
    technique       = Column(String(255), nullable=True)
    urgency         = Column(String(20),  nullable=False, default="NORMAL")
    status          = Column(String(30),  nullable=False, default="REQUESTED")
    notes           = Column(Text, nullable=True)
    # bidding flow links (nullable for direct bookings)
    test_request_id = Column(Integer, ForeignKey("test_requests.id"), nullable=True)
    accepted_bid_id = Column(Integer, ForeignKey("bids.id"),          nullable=True)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    student      = relationship("User", back_populates="bookings")
    accepted_bid = relationship("Bid",  back_populates="accepted_booking")

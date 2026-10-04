import os
import re
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from fastapi import HTTPException
from . import models

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "change_this_to_a_long_random_string")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60))

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

ALLOWED_EMAIL_DOMAINS = ("gmail.com", "outlook.com", "yahoo.com", "icloud.com")
PASSWORD_HINT = (
    "Password must be at least 6 characters and include uppercase, lowercase, "
    "a number, and a special character"
)


def is_allowed_email_domain(email: str) -> bool:
    value = str(email or "").strip().lower()
    if "@" not in value:
        return False
    domain = value.rsplit("@", 1)[-1]
    return domain in ALLOWED_EMAIL_DOMAINS


def require_allowed_email_domain(email: str) -> str:
    value = str(email or "").strip().lower()
    if not is_allowed_email_domain(value):
        raise HTTPException(
            status_code=400,
            detail="Email must end with @gmail.com, @outlook.com, @yahoo.com, or @icloud.com",
        )
    return value


def require_strong_password(password: str) -> str:
    value = str(password or "")
    if (
        len(value) < 6
        or not re.search(r"[A-Z]", value)
        or not re.search(r"[a-z]", value)
        or not re.search(r"[0-9]", value)
        or not re.search(r"[^A-Za-z0-9]", value)
    ):
        raise HTTPException(status_code=400, detail=PASSWORD_HINT)
    return value


def verify_password(plain_password: str, password_hash: str) -> bool:
    return pwd_context.verify(plain_password, password_hash)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()


def authenticate_user(db: Session, email: str, password: str):
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt

try:
    from .database import SessionLocal, engine
    from .models import Base, User
except ImportError:
    from database import SessionLocal, engine
    from models import Base, User

router = APIRouter(prefix="/api/auth", tags=["auth"])
pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = "REPLACE_ME_WITH_ENV_SECRET"
JWT_ALG = "HS256"
JWT_EXP_MIN = 60 * 24  # 24h

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class SignUpIn(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str  # 'athlete' or 'coach'

class LoginIn(BaseModel):
    email: EmailStr
    password: str
    role: str  # the UI sends role; we check it

@router.post("/signup")
def signup(body: SignUpIn, db: Session = Depends(get_db)):
    if body.role not in ("athlete", "coach"):
        raise HTTPException(status_code=400, detail="Invalid role")
    exists = db.query(User).filter(User.email == body.email).first()
    if exists:
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        full_name=body.full_name,
        email=body.email,
        password_hash=pwd.hash(body.password),
        role=body.role,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "ok"}

@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not pwd.verify(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if body.role != user.role:
        raise HTTPException(status_code=401, detail="Role mismatch")
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "exp": datetime.utcnow() + timedelta(minutes=JWT_EXP_MIN),
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)
    return {
        "token": token,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "phone_full": user.phone_full,
            "photo_url": user.photo_url,
        },
    }

def decode_access_token(token: str = Depends(HTTPBearer())) -> dict:
    """Decode JWT token and return payload"""
    try:
        payload = jwt.decode(token.credentials, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return payload
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

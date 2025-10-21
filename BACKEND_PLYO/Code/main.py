from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.orm import Session
import joblib
import numpy as np
import os
import bcrypt
from datetime import datetime, timedelta
import jwt
from typing import Optional
try:
    # When running as a package: uvicorn Code.main:app
    from .database import SessionLocal, engine  # type: ignore
    from .models import PerformanceData, User, Base  # type: ignore
    from .auth import router as auth_router  # type: ignore
    from .routes_users import router as users_router  # type: ignore
except ImportError:
    # When running from Code/ directory: uvicorn main:app
    from database import SessionLocal, engine  # type: ignore
    from models import PerformanceData, User, Base  # type: ignore
    from auth import router as auth_router  # type: ignore
    from routes_users import router as users_router  # type: ignore

# === Paths to model files ===
base_dir = os.path.dirname(__file__)
model_path = os.path.join(base_dir, "../model.pkl")
encoder_path = os.path.join(base_dir, "../label_encoder.pkl")

# === Initialize FastAPI app ===
app = FastAPI(title="Workout Recommendation API")

# JWT Configuration
SECRET_KEY = "your-secret-key-here-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Security
security = HTTPBearer()

# ✅ CORS Setup for frontend - allow multiple ports
origins = [
    "http://localhost:8081", "http://127.0.0.1:8081",
    "http://localhost:8080", "http://127.0.0.1:8080",
    "http://localhost:8082", "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,
)

# Create database tables
Base.metadata.create_all(bind=engine)

# Include routers
app.include_router(auth_router)
app.include_router(users_router)

# Mount static files for profile photos
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# === Load model on startup ===
model = None
label_encoder = None

@app.on_event("startup")
def load_model():
    global model, label_encoder
    model = joblib.load(model_path)
    label_encoder = joblib.load(encoder_path)

# === Health Check ===
@app.get("/")
def read_root():
    return {"message": "FastAPI is up and running!"}

# === DB Session Dependency ===
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# === Authentication Helper Functions ===
def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_password(plain_password, hashed_password):
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_password_hash(password):
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# === Pydantic Models ===
class AthleteInput(BaseModel):
    jump_height_cm: float
    fatigue_level: int
    ground_contact_time_ms: float
    workout_type: str  # Added workout_type field

class UserProfile(BaseModel):
    full_name: str
    email: str
    phone_local: str = ""
    photo_url: str = ""
    country_code: str = "+"
    dial_code: str = "1"

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone_local: Optional[str] = None
    photo_url: Optional[str] = None
    country_code: Optional[str] = None
    dial_code: Optional[str] = None

class SignUpRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: str

class LoginRequest(BaseModel):
    email: str
    password: str
    role: str

# === Predict & Save ===
@app.post("/predict")
def predict_workout(data: AthleteInput, db: Session = Depends(get_db)):
    input_data = np.array([[data.jump_height_cm, data.fatigue_level, data.ground_contact_time_ms]])
    prediction = model.predict(input_data)
    label = label_encoder.inverse_transform(prediction)[0]

    record = PerformanceData(
        jump_height=data.jump_height_cm,
        fatigue_level=data.fatigue_level,
        ground_contact_time=data.ground_contact_time_ms,
        workout_type=data.workout_type,  # Added workout_type
        recommendation=label,
        created_at=datetime.utcnow()
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {"recommended_plan": label, "id": record.id}

# === History ===
@app.get("/history")
def get_all_history(db: Session = Depends(get_db)):
    workouts = db.query(PerformanceData).order_by(PerformanceData.id.desc()).all()
    return [
        {
            "id": w.id,
            "jump_height": w.jump_height,
            "fatigue_level": w.fatigue_level,
            "ground_contact_time": w.ground_contact_time,
            "workout_type": w.workout_type,  # Explicitly include workout_type
            "recommendation": w.recommendation,
            "created_at": w.created_at.isoformat() if w.created_at else None
        }
        for w in workouts
    ]

# === Delete Entry ===
@app.delete("/workout/{workout_id}")
def delete_workout(workout_id: int, db: Session = Depends(get_db)):
    workout = db.query(PerformanceData).filter(PerformanceData.id == workout_id).first()
    if not workout:
        return JSONResponse(status_code=404, content={"message": "Workout not found"})
    
    db.delete(workout)
    db.commit()
    return {"message": "Workout deleted successfully"}

# === Latest Entry ===
@app.get("/latest")
def get_latest_entry(db: Session = Depends(get_db)):
    latest = db.query(PerformanceData).order_by(PerformanceData.id.desc()).first()
    if latest:
        # If the entry is very recent (within 5 minutes), use current time
        # to avoid timezone issues between frontend and backend
        current_time = datetime.utcnow()
        if latest.created_at:
            time_diff = (current_time - latest.created_at).total_seconds()
            # If less than 5 minutes old, use current time
            if time_diff < 300:  # 5 minutes = 300 seconds
                created_at = current_time
            else:
                created_at = latest.created_at
        else:
            created_at = current_time
            
        return {
            "jump_height": latest.jump_height,
            "fatigue_level": latest.fatigue_level,
            "ground_contact_time": latest.ground_contact_time,
            "workout_type": latest.workout_type,  # Added workout_type
            "recommendation": latest.recommendation,
            "created_at": created_at.isoformat()
        }
    return JSONResponse(status_code=404, content={"message": "No data found"})

# === User Profile Endpoints ===

@app.get("/user/profile")
def get_user_profile(db: Session = Depends(get_db)):
    """Get the current user's profile (for demo, we'll use a default user)"""
    # For demo purposes, we'll use a default user ID
    # In a real app, this would come from authentication
    user = db.query(User).filter(User.email == "ikram@example.com").first()
    
    if not user:
        # Create default user if not exists
        user = User(
            full_name="Ikram",
            email="ikram@example.com",
            phone_local="",
            photo_url="",
            country_code="+",
            dial_code="1"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone_local": user.phone_local or "",
        "phone_full": user.phone_full or "",
        "photo_url": user.photo_url or "",
        "country_code": user.country_code or "+",
        "dial_code": user.dial_code or "1",
        "initials": "".join([name[0].upper() for name in user.full_name.split()[:2]]) if user.full_name else "U"
    }

@app.put("/user/profile")
def update_user_profile(profile_data: UserProfileUpdate, db: Session = Depends(get_db)):
    """Update the current user's profile"""
    # For demo purposes, we'll use a default user ID
    user = db.query(User).filter(User.email == "ikram@example.com").first()
    
    if not user:
        return JSONResponse(status_code=404, content={"message": "User not found"})
    
    # Update only provided fields
    update_data = profile_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(user, field, value)
    
    # Update phone_full if phone_local is provided
    if profile_data.phone_local:
        user.phone_full = f"{user.country_code}{user.dial_code}{profile_data.phone_local}"
    
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone_local": user.phone_local or "",
        "phone_full": user.phone_full or "",
        "photo_url": user.photo_url or "",
        "country_code": user.country_code or "+",
        "dial_code": user.dial_code or "1",
        "initials": "".join([name[0].upper() for name in user.full_name.split()[:2]]) if user.full_name else "U"
    }

@app.post("/user/profile/photo")
def upload_profile_photo(photo_data: dict, db: Session = Depends(get_db)):
    """Upload and save profile photo (base64 data)"""
    user = db.query(User).filter(User.email == "ikram@example.com").first()
    
    if not user:
        return JSONResponse(status_code=404, content={"message": "User not found"})
    
    # Save the base64 image data to photo_url
    user.photo_url = photo_data.get("photo_url", "")
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    
    return {
        "message": "Profile photo updated successfully",
        "photo_url": user.photo_url
    }

# === Authentication Endpoints ===

@app.post("/api/auth/signup")
def signup(request: SignUpRequest, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == request.email).first()
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="User with this email already exists"
        )
    
    # Validate role
    if request.role not in ['athlete', 'coach']:
        raise HTTPException(
            status_code=400,
            detail="Invalid role. Must be 'athlete' or 'coach'"
        )
    
    # Hash password
    hashed_password = get_password_hash(request.password)
    
    # Create new user
    new_user = User(
        full_name=request.full_name,
        email=request.email,
        password_hash=hashed_password,
        role=request.role
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {
        "message": "User created successfully",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "role": new_user.role
        }
    }

@app.post("/api/auth/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user and return JWT token"""
    # Find user by email and role
    user = db.query(User).filter(
        User.email == request.email,
        User.role == request.role
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email, password, or role"
        )
    
    # Verify password
    if not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email, password, or role"
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id},
        expires_delta=access_token_expires
    )
    
    return {
        "token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }

@app.get("/api/auth/me")
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role
    }
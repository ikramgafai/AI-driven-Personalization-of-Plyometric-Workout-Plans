from sqlalchemy import Column, Integer, String, Text, TIMESTAMP, func, Float, DateTime
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(Text, nullable=False)
    role = Column(String(20), nullable=False)  # 'athlete' | 'coach'
    phone_full = Column(String(32), nullable=True)
    phone_local = Column(String(32), nullable=True)
    photo_url = Column(Text, nullable=True)
    country_code = Column(String(10), nullable=True, default="+")
    dial_code = Column(String(10), nullable=True, default="1")
    created_at = Column(TIMESTAMP(timezone=False), server_default=func.now())
    updated_at = Column(TIMESTAMP(timezone=False), server_default=func.now(), onupdate=func.now())

class PerformanceData(Base):
    __tablename__ = "performance_data"

    id = Column(Integer, primary_key=True, index=True)
    jump_height = Column(Float)
    fatigue_level = Column(Integer)
    ground_contact_time = Column(Float)
    workout_type = Column(String)
    recommendation = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)  # ✅ Add timestamp

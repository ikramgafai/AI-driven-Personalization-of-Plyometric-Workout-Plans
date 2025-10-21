from pydantic import BaseModel, EmailStr
from typing import Optional

class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    phone_full: Optional[str] = None
    photo_url: Optional[str] = None
    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_full: Optional[str] = None
    photo_url: Optional[str] = None

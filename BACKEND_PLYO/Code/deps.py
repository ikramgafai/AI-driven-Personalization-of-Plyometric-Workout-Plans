from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

try:
    from .database import SessionLocal
    from .models import User
    from .auth import decode_access_token  # must return dict with "sub" user_id
except ImportError:
    from database import SessionLocal
    from models import User
    from auth import decode_access_token  # must return dict with "sub" user_id

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(
    db: Session = Depends(get_db),
    token_data: dict = Depends(decode_access_token)
) -> User:
    user = db.query(User).filter(User.id == token_data["sub"]).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user")
    return user


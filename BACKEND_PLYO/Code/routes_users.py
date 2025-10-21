from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

try:
    from .deps import get_db, get_current_user
    from .schemas import UserOut, UserUpdate
    from .models import User
except ImportError:
    from deps import get_db, get_current_user
    from schemas import UserOut, UserUpdate
    from models import User

router = APIRouter(prefix="/api/users", tags=["users"])

@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserOut)
def update_me(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.email and payload.email != current_user.email:
        exists = db.query(User).filter(User.email == payload.email).first()
        if exists:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already in use")

    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.email is not None:
        current_user.email = payload.email
    if payload.phone_full is not None:
        current_user.phone_full = payload.phone_full
    if payload.photo_url is not None:
        current_user.photo_url = payload.photo_url

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user



from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import hash_password
from database import get_db
from models import User
from schemas import ForgotPasswordIn, ResetPasswordIn

router = APIRouter()


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    if user is None:
        raise HTTPException(status_code=404, detail="Email not found")

    return {"message": "Email found"}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    if user is None:
        raise HTTPException(status_code=404, detail="Email not found")

    user.password_hash = hash_password(payload.password)

    db.commit()

    return {"message": "Password updated successfully"}

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import verify_password
from database import get_db
from models import User
from schemas import LoginIn, UserOut

router = APIRouter()


@router.post("/login", response_model=UserOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if user.role.value != payload.role: 
        raise HTTPException(status_code=401, detail="Invalid role")
    return user

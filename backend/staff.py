from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import StaffOut

router = APIRouter()


@router.get("/staff", response_model=list[StaffOut])
def get_staff(db: Session = Depends(get_db)):
    return db.query(User).all()
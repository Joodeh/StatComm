from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Bed, LabResult, SampleRequest, SampleStatus, User
from schemas import SampleCompleteIn, SampleIn, SampleOut

router = APIRouter()


STEPS = [SampleStatus.collected, SampleStatus.testing, SampleStatus.ready]


@router.get("/samples", response_model=list[SampleOut])
def list_samples(db: Session = Depends(get_db)):
    return (
        db.query(SampleRequest)
        .filter(SampleRequest.result_id.is_(None))
        .order_by(SampleRequest.requested_at)
        .all()
    )


@router.post("/samples/{sample_id}/advance", response_model=SampleOut)
def advance_sample(sample_id: int, db: Session = Depends(get_db)):
    sample = db.get(SampleRequest, sample_id)
    if sample is None:
        raise HTTPException(status_code=404, detail="Sample not found")

    position = STEPS.index(sample.status)
    if position == len(STEPS) - 1:
        raise HTTPException(status_code=409, detail="Sample is already ready")

    sample.status = STEPS[position + 1]
    db.commit()
    db.refresh(sample)
    return sample


@router.post("/samples/{sample_id}/complete", response_model=SampleOut)
def complete_sample(sample_id: int, payload: SampleCompleteIn, db: Session = Depends(get_db)):
    sample = db.get(SampleRequest, sample_id)
    if sample is None:
        raise HTTPException(status_code=404, detail="Sample not found")
    if sample.status is not SampleStatus.ready:
        raise HTTPException(status_code=409, detail="Sample is not ready yet")
    if db.get(LabResult, payload.result_id) is None:
        raise HTTPException(status_code=404, detail="Result not found")

    sample.result_id = payload.result_id
    db.commit()
    db.refresh(sample)
    return sample

@router.post("/samples", response_model=SampleOut, status_code=201)
def create_sample(payload: SampleIn, db: Session = Depends(get_db)):
    bed = db.query(Bed).filter(Bed.bed_number == payload.bed_number).first()
    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if not payload.test_name.strip():
        raise HTTPException(status_code=422, detail="Test name is required")
    if payload.requested_by_id is not None and db.get(User, payload.requested_by_id) is None:
        raise HTTPException(status_code=404, detail="Requesting user not found")

    sample = SampleRequest(
        bed=bed,
        test_name=payload.test_name.strip(),
        requested_by_id=payload.requested_by_id,
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)
    return sample
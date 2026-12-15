from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import LabResult, SampleRequest, SampleStatus
from schemas import SampleCompleteIn, SampleOut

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
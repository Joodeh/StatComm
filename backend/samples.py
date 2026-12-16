from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import (
    Alert,
    AlertStatus,
    LabResult,
    SampleRequest,
    SampleStatus,
)
from schemas import SampleCompleteIn, SampleOut

router = APIRouter()

STEPS = [
    SampleStatus.collected,
    SampleStatus.testing,
    SampleStatus.ready,
]


@router.get("/samples", response_model=list[SampleOut])
def list_samples(db: Session = Depends(get_db)):
    return (
        db.query(SampleRequest)
        .options(
            selectinload(SampleRequest.result)
            .selectinload(LabResult.alerts)
        )
        .filter(
            or_(
                SampleRequest.result_id.is_(None),
                ~SampleRequest.result.has(
                    LabResult.alerts.any(
                        Alert.status == AlertStatus.acknowledged
                    )
                ),
            )
        )
        .order_by(SampleRequest.requested_at)
        .all()
    )


@router.post(
    "/samples/{sample_id}/advance",
    response_model=SampleOut,
)
def advance_sample(
    sample_id: int,
    db: Session = Depends(get_db),
):
    sample = db.get(SampleRequest, sample_id)

    if sample is None:
        raise HTTPException(
            status_code=404,
            detail="Sample not found",
        )

    if sample.result_id is not None:
        raise HTTPException(
            status_code=409,
            detail="Results have already been submitted",
        )

    position = STEPS.index(sample.status)

    if position == len(STEPS) - 1:
        raise HTTPException(
            status_code=409,
            detail="Sample is already ready",
        )

    sample.status = STEPS[position + 1]

    db.commit()
    db.refresh(sample)

    return sample


@router.post(
    "/samples/{sample_id}/complete",
    response_model=SampleOut,
)
def complete_sample(
    sample_id: int,
    payload: SampleCompleteIn,
    db: Session = Depends(get_db),
):
    sample = db.get(SampleRequest, sample_id)

    if sample is None:
        raise HTTPException(
            status_code=404,
            detail="Sample not found",
        )

    if sample.status != SampleStatus.ready:
        raise HTTPException(
            status_code=409,
            detail="Sample is not ready yet",
        )

    result = db.get(LabResult, payload.result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        )

    if sample.bed_id != result.bed_id:
        raise HTTPException(
            status_code=400,
            detail="Result does not belong to this sample's bed",
        )

    if sample.result_id == result.id:
        return sample

    if sample.result_id is not None:
        raise HTTPException(
            status_code=409,
            detail="Sample already has a result",
        )

    existing_sample = (
        db.query(SampleRequest)
        .filter(SampleRequest.result_id == result.id)
        .first()
    )

    if existing_sample is not None:
        raise HTTPException(
            status_code=409,
            detail="Result is already linked to another sample",
        )

    sample.result_id = result.id

    db.commit()
    db.refresh(sample)

    return sample
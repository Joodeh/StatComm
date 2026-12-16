from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from alerts import create_alerts_for_result
from database import get_db
from models import Bed, LabResult, SampleRequest, SampleStatus
from schemas import RecipientOut, ResultAlertsOut, ResultIn, ResultOut, SubmissionOut

router = APIRouter()

@router.post("/lab-results", response_model=SubmissionOut)
def submit_lab_result(payload: ResultIn, db: Session = Depends(get_db)):
    bed = db.query(Bed).filter(Bed.bed_number == payload.bed_number).first()
    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")

    sample = (
        db.query(SampleRequest)
        .filter(
            SampleRequest.bed_id == bed.id,
            SampleRequest.result_id.is_(None),
            SampleRequest.status == SampleStatus.ready,
        )
        .order_by(SampleRequest.requested_at)
        .first()
    )

    if sample is None:
        raise HTTPException(
            status_code=409,
            detail="No ready sample request found for this bed",
        )

    result = LabResult(
        bed_id=bed.id,
        urgency=payload.urgency,
        result_values=payload.result_values,
        summary=payload.summary,
        notes=payload.notes,
        requested_by_id=payload.requested_by_id,
    )

    db.add(result)
    db.flush()

    # Link the sample request to the new result
    sample.result_id = result.id

    created = create_alerts_for_result(db, result)
    db.commit()
    db.refresh(result)

    return SubmissionOut(
        result_id=result.id,
        alerts_created=len(created),
        recipients=[
            RecipientOut(
                staff_id=alert.recipient_id,
                name=alert.recipient.name,
                reason=alert.reason,
            )
            for alert in created
        ],
        unrouted=result.unrouted,
        unrouted_reason=result.unrouted_reason,
    )
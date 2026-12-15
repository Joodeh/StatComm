from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from alerts import create_alerts_for_result
from database import get_db
from models import Bed, LabResult
from schemas import RecipientOut, ResultAlertsOut, ResultIn, ResultOut, SubmissionOut

router = APIRouter()


@router.post("/lab-results", response_model=SubmissionOut)
def submit_lab_result(payload: ResultIn, db: Session = Depends(get_db)):
    bed = db.query(Bed).filter(Bed.bed_number == payload.bed_number).first()
    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")

    result = LabResult(
        bed_id=bed.id,
        urgency=payload.urgency,
        result_values=payload.result_values,
        summary=payload.summary,
        notes=payload.notes,
        requested_by_id=payload.requested_by_id,
    )
    db.add(result)
    db.commit()
    db.refresh(result)

    created = create_alerts_for_result(db, result)
    db.commit()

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


@router.get("/lab-results", response_model=list[ResultOut])
def list_lab_results(db: Session = Depends(get_db)):
    return (
        db.query(LabResult)
        .options(selectinload(LabResult.alerts))
        .order_by(LabResult.created_at.desc())
        .all()
    )


@router.get("/lab-results/{result_id}/alerts", response_model=ResultAlertsOut)
def get_result_alerts(result_id: int, db: Session = Depends(get_db)):
    result = db.get(LabResult, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")

    return result

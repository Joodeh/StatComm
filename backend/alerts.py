from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Alert, AlertReason, Bed, LabResult, Priority, RotaAssignment

router = APIRouter()


class ResultIn(BaseModel):
    bed_number: int
    urgency: Priority
    result_values: str | None = None
    summary: str | None = None
    notes: str | None = None
    requested_by_id: int | None = None


def alert_to_dict(alert):
    return {
        "id": alert.id,
        "result_id": alert.result_id,
        "bed_number": alert.result.bed.bed_number,
        "patient_initials": alert.result.bed.patient_initials,
        "urgency": alert.result.urgency.value,
        "summary": alert.result.summary,
        "reason": alert.reason.value,
        "status": alert.status.value,
        "created_at": alert.created_at,
        "acknowledged_at": alert.acknowledged_at,
        "resend_count": alert.resend_count,
    }


@router.post("/lab-results")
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

    return {
        "result_id": result.id,
        "alerts_created": len(created),
        "recipients": [
            {"staff_id": a.recipient_id, "name": a.recipient.name, "reason": a.reason.value}
            for a in created
        ],
    }


@router.get("/alerts")
def get_alerts(staff_id: int, db: Session = Depends(get_db)):
    alerts = (
        db.query(Alert)
        .filter(Alert.recipient_id == staff_id)
        .order_by(Alert.created_at.desc())
        .all()
    )
    return [alert_to_dict(a) for a in alerts]


def create_alerts_for_result(db: Session, result):
    recipients = []

    rota = (
        db.query(RotaAssignment)
        .filter(RotaAssignment.bed_id == result.bed_id)
        .first()
    )

    if rota is not None:
        for staff in (rota.doctor, rota.nurse):
            if staff is not None and staff.on_shift:
                recipients.append((staff, AlertReason.covering))

    if result.requested_by is not None:
        recipients.append((result.requested_by, AlertReason.requester))

    created = []
    already_alerted = set()

    for staff, reason in recipients:
        if staff.id in already_alerted:
            continue
        already_alerted.add(staff.id)
        alert = Alert(
            result_id=result.id,
            recipient_id=staff.id,
            reason=reason,
        )
        db.add(alert)
        created.append(alert)

    db.commit()
    return created
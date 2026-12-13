from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Alert,
    AlertReason,
    AlertStatus,
    Bed,
    LabResult,
    Priority,
    Role,
    RotaAssignment,
    User,
)

router = APIRouter()


class ResultIn(BaseModel):
    bed_number: int
    urgency: Priority
    result_values: str | None = None
    summary: str | None = None
    notes: str | None = None
    requested_by_id: int | None = None

class AcknowledgeIn(BaseModel):
    staff_id: int


class ResendIn(BaseModel):
    staff_id: int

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
        "response_seconds": alert.response_seconds,
        "resend_count": alert.resend_count,
        "last_resent_at": alert.last_resent_at,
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

    response = {
        "result_id": result.id,
        "alerts_created": len(created),
        "recipients": [
            {"staff_id": a.recipient_id, "name": a.recipient.name, "reason": a.reason.value}
            for a in created
        ],
        "unrouted": len(created) == 0,
    }

    if not created:
        response["unrouted_reason"] = unrouted_reason(db, result)

    return response


def unrouted_reason(db: Session, result):
    rota = (
        db.query(RotaAssignment)
        .filter(RotaAssignment.bed_id == result.bed_id)
        .first()
    )

    if rota is None:
        return "No rota assignment for this bed"

    if rota.doctor_id is None and rota.nurse_id is None:
        return "Rota exists but no staff are assigned to this bed"

    return "All staff covering this bed are off shift"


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


@router.post("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int, payload: AcknowledgeIn, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    if alert.recipient_id != payload.staff_id:
        raise HTTPException(status_code=403, detail="Not your alert")

    if alert.status is AlertStatus.acknowledged:
        return alert_to_dict(alert)

    alert.status = AlertStatus.acknowledged
    alert.acknowledged_at = datetime.now()
    alert.response_seconds = int(
        (alert.acknowledged_at - alert.created_at).total_seconds()
    )
    db.commit()
    db.refresh(alert)
    return alert_to_dict(alert)


@router.get("/lab-results/{result_id}/alerts")
def get_result_alerts(result_id: int, db: Session = Depends(get_db)):
    result = db.get(LabResult, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")

    alerts = db.query(Alert).filter(Alert.result_id == result_id).all()

    response = {
        "result_id": result_id,
        "unrouted": len(alerts) == 0,
        "acknowledged": any(a.status is AlertStatus.acknowledged for a in alerts),
        "alerts": [alert_to_dict(a) for a in alerts],
    }

    if not alerts:
        response["unrouted_reason"] = unrouted_reason(db, result)

    return response


@router.post("/alerts/{alert_id}/resend")
def resend_alert(alert_id: int, payload: ResendIn, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    staff = db.get(User, payload.staff_id)
    if staff is None or staff.role is not Role.lab:
        raise HTTPException(status_code=403, detail="Only lab staff can resend alerts")

    if alert.status is AlertStatus.acknowledged:
        raise HTTPException(status_code=409, detail="Alert already acknowledged")

    alert.resend_count = alert.resend_count + 1
    alert.last_resent_at = datetime.now()
    db.commit()
    db.refresh(alert)
    return alert_to_dict(alert)


@router.get("/lab-results")
def list_lab_results(db: Session = Depends(get_db)):
    results = db.query(LabResult).order_by(LabResult.created_at.desc()).all()

    rows = []
    for result in results:
        alerts = db.query(Alert).filter(Alert.result_id == result.id).all()
        rota = (
            db.query(RotaAssignment)
            .filter(RotaAssignment.bed_id == result.bed_id)
            .first()
        )
        rows.append(
            {
                "result_id": result.id,
                "bed_number": result.bed.bed_number,
                "patient_initials": result.bed.patient_initials,
                "patient_age": result.bed.patient_age,
                "urgency": result.urgency.value,
                "summary": result.summary,
                "created_at": result.created_at,
                "covering_doctor": rota.doctor.name if rota and rota.doctor else None,
                "covering_nurse": rota.nurse.name if rota and rota.nurse else None,
                "alerts_sent": len(alerts),
                "acknowledged": any(
                    a.status is AlertStatus.acknowledged for a in alerts
                ),
                "unrouted": len(alerts) == 0,
            }
        )

    return rows
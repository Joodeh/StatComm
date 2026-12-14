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

UNROUTED_REASON = "No on-shift staff cover this bed"


class ResultIn(BaseModel):
    bed_number: int
    urgency: Priority
    result_values: str | None = None
    summary: str | None = None
    notes: str | None = None
    requested_by_id: int | None = None


class StaffIn(BaseModel):
    staff_id: int


def alert_to_dict(alert):
    rota = alert.result.bed.rota

    return {
        "id": alert.id,
        "result_id": alert.result_id,
        "bed_number": alert.result.bed.bed_number,
        "patient_initials": alert.result.bed.patient_initials,
        "covering_doctor": rota.doctor.name if rota and rota.doctor else None,
        "urgency": alert.result.urgency.value,
        "summary": alert.result.summary,
        "result_values": alert.result.result_values,
        "notes": alert.result.notes,
        "reason": alert.reason.value,
        "status": alert.status.value,
        "created_at": alert.created_at,
        "acknowledged_at": alert.acknowledged_at,
        "acknowledged_by": (
            alert.acknowledged_by.name if alert.acknowledged_by else None
        ),
        "response_seconds": alert.response_seconds,
        "resend_count": alert.resend_count,
    }


def result_to_dict(result, alerts, rota):
    return {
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
        "acknowledged": any(a.status is AlertStatus.acknowledged for a in alerts),
        "unrouted": len(alerts) == 0,
    }


def rota_for_bed(db: Session, bed_id: int):
    return (
        db.query(RotaAssignment).filter(RotaAssignment.bed_id == bed_id).first()
    )


def create_alerts_for_result(db: Session, result):
    rota = rota_for_bed(db, result.bed_id)

    recipients = []
    if rota is not None:
        for staff in (rota.doctor, rota.nurse):
            if staff is not None and staff.on_shift:
                recipients.append((staff, AlertReason.covering))

    if result.requested_by is not None:
        recipients.append((result.requested_by, AlertReason.requester))

    created = []
    for staff, reason in recipients:
        if any(a.recipient_id == staff.id for a in created):
            continue
        alert = Alert(result_id=result.id, recipient_id=staff.id, reason=reason)
        db.add(alert)
        created.append(alert)

    db.commit()
    return created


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
            {
                "staff_id": a.recipient_id,
                "name": a.recipient.name,
                "reason": a.reason.value,
            }
            for a in created
        ],
        "unrouted": len(created) == 0,
        "unrouted_reason": UNROUTED_REASON if not created else None,
    }


@router.get("/lab-results")
def list_lab_results(db: Session = Depends(get_db)):
    results = db.query(LabResult).order_by(LabResult.created_at.desc()).all()
    alerts = db.query(Alert).all()

    return [
        result_to_dict(
            result,
            [a for a in alerts if a.result_id == result.id],
            rota_for_bed(db, result.bed_id),
        )
        for result in results
    ]


@router.get("/lab-results/{result_id}/alerts")
def get_result_alerts(result_id: int, db: Session = Depends(get_db)):
    result = db.get(LabResult, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found")

    alerts = db.query(Alert).filter(Alert.result_id == result_id).all()

    return {
        "result_id": result_id,
        "unrouted": len(alerts) == 0,
        "unrouted_reason": UNROUTED_REASON if not alerts else None,
        "acknowledged": any(a.status is AlertStatus.acknowledged for a in alerts),
        "alerts": [alert_to_dict(a) for a in alerts],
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


@router.post("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: int, payload: StaffIn, db: Session = Depends(get_db)
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    if alert.recipient_id != payload.staff_id:
        raise HTTPException(status_code=403, detail="Not your alert")

    if alert.status is AlertStatus.sent:
        acknowledged_at = datetime.now()

        waiting = (
            db.query(Alert)
            .filter(
                Alert.result_id == alert.result_id,
                Alert.status == AlertStatus.sent,
            )
            .all()
        )

        for pending in waiting:
            pending.status = AlertStatus.acknowledged
            pending.acknowledged_at = acknowledged_at
            pending.acknowledged_by_id = payload.staff_id
            pending.response_seconds = int(
                (acknowledged_at - pending.created_at).total_seconds()
            )

        db.commit()
        db.refresh(alert)

    return alert_to_dict(alert)


@router.post("/alerts/{alert_id}/resend")
def resend_alert(alert_id: int, payload: StaffIn, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    staff = db.get(User, payload.staff_id)
    if staff is None or staff.role is not Role.lab:
        raise HTTPException(status_code=403, detail="Only lab staff can resend alerts")

    if alert.status is AlertStatus.acknowledged:
        raise HTTPException(status_code=409, detail="Alert already acknowledged")

    alert.resend_count += 1
    db.commit()
    db.refresh(alert)
    return alert_to_dict(alert)

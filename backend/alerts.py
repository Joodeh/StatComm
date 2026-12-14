from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Alert, AlertReason, AlertStatus, Role, User
from schemas import AlertOut, StaffIn

router = APIRouter()


def create_alerts_for_result(db: Session, result):
    rota = result.bed.rota
    recipients = {}

    if rota is not None:
        for staff in (rota.doctor, rota.nurse):
            if staff is not None and staff.on_shift:
                recipients.setdefault(staff.id, (staff, AlertReason.covering))

    if result.requested_by is not None:
        recipients.setdefault(
            result.requested_by.id, (result.requested_by, AlertReason.requester)
        )

    created = [
        Alert(result_id=result.id, recipient_id=staff.id, reason=reason)
        for staff, reason in recipients.values()
    ]
    db.add_all(created)
    return created


@router.get("/alerts", response_model=list[AlertOut])
def get_alerts(staff_id: int, db: Session = Depends(get_db)):
    return (
        db.query(Alert)
        .filter(Alert.recipient_id == staff_id)
        .order_by(Alert.created_at.desc())
        .all()
    )


@router.post("/alerts/{alert_id}/acknowledge", response_model=AlertOut)
def acknowledge_alert(alert_id: int, payload: StaffIn, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    if alert.recipient_id != payload.staff_id:
        raise HTTPException(status_code=403, detail="Not your alert")

    if alert.status is AlertStatus.sent:
        acknowledged_at = datetime.now()

        for pending in alert.result.alerts:
            if pending.status is not AlertStatus.sent:
                continue

            pending.status = AlertStatus.acknowledged
            pending.acknowledged_at = acknowledged_at
            pending.acknowledged_by_id = payload.staff_id
            pending.response_seconds = int(
                (acknowledged_at - pending.created_at).total_seconds()
            )

        db.commit()

    return alert


@router.post("/alerts/{alert_id}/resend", response_model=AlertOut)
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
    return alert

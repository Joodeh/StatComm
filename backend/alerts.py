from sqlalchemy.orm import Session

from models import Alert, AlertReason, RotaAssignment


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
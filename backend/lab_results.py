from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from alerts import create_alerts_for_result
from database import get_db
from models import (
    AlertStatus,
    ArchivedLabResult,
    Bed,
    LabResult,
    Role,
    SampleRequest,
    SampleStatus,
    User,
)

from schemas import (
    RecipientOut,
    ResultAlertsOut,
    ResultIn,
    StaffIn,
    ResultOut,
    SubmissionOut,
)

router = APIRouter()


@router.post("/lab-results", response_model=SubmissionOut)
def submit_lab_result(payload: ResultIn, db: Session = Depends(get_db)):
    bed = db.query(Bed).filter(
        Bed.bed_number == payload.bed_number
    ).first()

    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")

    sample = None
    requested_by_id = payload.requested_by_id

    if payload.sample_id is not None:
        sample = db.get(SampleRequest, payload.sample_id)

        if sample is None:
            raise HTTPException(
                status_code=404,
                detail="Sample not found",
            )

        if sample.bed_id != bed.id:
            raise HTTPException(
                status_code=400,
                detail="Sample does not belong to this bed",
            )

        if sample.status != SampleStatus.ready:
            raise HTTPException(
                status_code=409,
                detail="Sample is not ready yet",
            )

        if sample.result_id is not None:
            raise HTTPException(
                status_code=409,
                detail="Results have already been submitted for this sample",
            )

        requested_by_id = sample.requested_by_id

    result = LabResult(
        bed_id=bed.id,
        urgency=payload.urgency,
        result_values=payload.result_values,
        summary=payload.summary,
        notes=payload.notes,
        requested_by_id=requested_by_id,
    )

    try:
        db.add(result)
        db.flush()

        if sample is not None:
            sample.result_id = result.id

        created = create_alerts_for_result(db, result)

        db.commit()
        db.refresh(result)

    except Exception:
        db.rollback()
        raise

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
        .options(
            selectinload(LabResult.alerts),
            selectinload(LabResult.sample),
        )
        .filter(
            ~LabResult.id.in_(
                db.query(ArchivedLabResult.result_id)
            )
        )
        .order_by(LabResult.created_at.desc())
        .all()
    )


@router.get(
    "/lab-results/{result_id}/alerts",
    response_model=ResultAlertsOut,
)
def get_result_alerts(
    result_id: int,
    db: Session = Depends(get_db),
):
    result = db.get(LabResult, result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        )

    return result


@router.post("/lab-results/{result_id}/archive")
def archive_lab_result(
    result_id: int,
    payload: StaffIn,
    db: Session = Depends(get_db),
):
    staff = db.get(User, payload.staff_id)

    if staff is None or staff.role != Role.lab:
        raise HTTPException(
            status_code=403,
            detail="Only lab technicians can archive results",
        )

    result = db.get(LabResult, result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        )

    if not result.acknowledged:
        raise HTTPException(
            status_code=409,
            detail="Result must be acknowledged before removal",
        )

    existing = db.get(ArchivedLabResult, result_id)

    if existing is not None:
        return {
            "result_id": result_id,
            "archived": True,
        }

    archived = ArchivedLabResult(
        result_id=result_id,
        archived_by_id=staff.id,
    )

    db.add(archived)
    db.commit()

    return {
        "result_id": result_id,
        "archived": True,
    }


@router.post("/lab-results/{result_id}/resend")
def resend_result_alerts(
    result_id: int,
    payload: StaffIn,
    db: Session = Depends(get_db),
):
    staff = db.get(User, payload.staff_id)

    if staff is None or staff.role != Role.lab:
        raise HTTPException(
            status_code=403,
            detail="Only lab technicians can resend alerts",
        )

    result = db.get(LabResult, result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        )

    if result.acknowledged:
        raise HTTPException(
            status_code=409,
            detail="Result has already been acknowledged",
        )

    pending_alerts = [
        alert
        for alert in result.alerts
        if alert.status == AlertStatus.sent
    ]

    if not pending_alerts:
        raise HTTPException(
            status_code=409,
            detail="No pending alerts available to resend",
        )

    for alert in pending_alerts:
        alert.resend_count += 1

    db.commit()

    return {
        "result_id": result_id,
        "alerts_resent": len(pending_alerts),
    }
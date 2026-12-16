from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.exc import IntegrityError

from alerts import create_alerts_for_result
from database import get_db

from models import (
    Bed,
    LabResult,
    SampleRequest,
    SampleStatus,
    ArchivedLabResult,
    Role,
    User,
)

from schemas import (
    RecipientOut,
    ResultAlertsOut,
    ResultIn,
    ResultOut,
    SubmissionOut,
    StaffIn,
    ArchiveOut,
)

router = APIRouter()

@router.post("/lab-results", response_model=SubmissionOut)
def submit_lab_result(
    payload: ResultIn,
    db: Session = Depends(get_db)
):
    bed = db.query(Bed).filter(
        Bed.bed_number == payload.bed_number
    ).first()

    if bed is None:
        raise HTTPException(
            status_code=404,
            detail="Bed not found"
        )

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


@router.get("/lab-results", response_model=list[ResultOut])
def list_lab_results(db: Session = Depends(get_db)):

    archived_ids = db.query(
        ArchivedLabResult.result_id
    )

    results = (
        db.query(LabResult)
        .options(selectinload(LabResult.alerts))
        .filter(~LabResult.id.in_(archived_ids))
        .order_by(LabResult.created_at.desc())
        .all()
    )

    if not results:
        return []

    result_ids = [result.id for result in results]

    samples = (
        db.query(SampleRequest)
        .filter(SampleRequest.result_id.in_(result_ids))
        .all()
    )

    samples_by_result = {}

    for sample in samples:
        samples_by_result.setdefault(
            sample.result_id, []
        ).append(sample)

    output = []

    for result in results:

        linked_samples = samples_by_result.get(
            result.id, []
        )

        sample = (
            linked_samples[0]
            if len(linked_samples) == 1
            else None
        )

        acknowledgement_times = [
            alert.acknowledged_at
            for alert in result.alerts
            if alert.acknowledged_at is not None
        ]

        acknowledged_at = (
            min(acknowledgement_times)
            if acknowledgement_times
            else None
        )

        result_data = ResultOut.model_validate(result)

        output.append(
            result_data.model_copy(
                update={
                    "sample_id": (
                        sample.id if sample else None
                    ),
                    "requested_at": (
                        sample.requested_at if sample else None
                    ),
                    "acknowledged_at": acknowledged_at,
                    "notes": result.notes,
                }
            )
        )

    return output


@router.get(
    "/lab-results/{result_id}/alerts",
    response_model=ResultAlertsOut
)
def get_result_alerts(
    result_id: int,
    db: Session = Depends(get_db)
):
    result = db.get(LabResult, result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found"
        )

    return result


@router.post(
    "/lab-results/{result_id}/archive",
    response_model=ArchiveOut
)
def archive_result(
    result_id: int,
    payload: StaffIn,
    db: Session = Depends(get_db)
):

    staff = db.get(User, payload.staff_id)

    if staff is None or staff.role is not Role.lab:
        raise HTTPException(
            status_code=403,
            detail="Only lab staff can archive results"
        )

    result = db.get(LabResult, result_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Result not found"
        )

    existing_archive = db.get(
        ArchivedLabResult,
        result_id
    )

    if existing_archive is not None:
        return ArchiveOut(
            result_id=result_id,
            archived=True,
            archived_at=existing_archive.archived_at,
        )

    if not result.acknowledged:
        raise HTTPException(
            status_code=409,
            detail="Result must be acknowledged before archiving"
        )

    archive = ArchivedLabResult(
        result_id=result_id,
        archived_by_id=staff.id,
        archived_at=datetime.now(),
    )

    db.add(archive)

    try:
        db.commit()
        db.refresh(archive)

    except IntegrityError:
        db.rollback()

        archive = db.get(
            ArchivedLabResult,
            result_id
        )

        if archive is None:
            raise HTTPException(
                status_code=500,
                detail="Unable to archive result"
            )

    return ArchiveOut(
        result_id=result_id,
        archived=True,
        archived_at=archive.archived_at,
    )
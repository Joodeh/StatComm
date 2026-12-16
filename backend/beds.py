
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Bed, LabResult, SampleRequest, RotaAssignment, Role
from schemas import BedOut

router = APIRouter()


@router.get("/beds", response_model=list[BedOut])
def list_beds(db: Session = Depends(get_db)):

    # Get all beds and their assigned staff
    beds = (
        db.query(Bed)
        .options(
            selectinload(Bed.rota).selectinload(RotaAssignment.staff),
        )
        .order_by(Bed.bed_number)
        .all()
    )

    # Get all lab results, newest first
    results = (
        db.query(LabResult)
        .options(selectinload(LabResult.alerts))
        .order_by(LabResult.created_at.desc())
        .all()
    )

    # Store the latest result for each bed
    latest_results = {}

    for result in results:
        if result.bed_id not in latest_results:
            latest_results[result.bed_id] = result

    # Get samples that haven't received a lab result
    pending_samples = (
        db.query(SampleRequest)
        .filter(SampleRequest.result_id.is_(None))
        .all()
    )

    pending_bed_ids = set()

    for sample in pending_samples:
        pending_bed_ids.add(sample.bed_id)

    bed_data = []

    for bed in beds:

        doctors = []

        nurses = []

        for assignment in bed.rota:

            if assignment.staff.role == Role.doctor:
                doctors.append(assignment.staff.name)

            elif assignment.staff.role == Role.nurse:
                nurses.append(assignment.staff.name)

        # Determine the bed status
        if bed.id in pending_bed_ids:
            status = "Awaiting Results"

        elif bed.id in latest_results:
            result = latest_results[bed.id]

            if result.acknowledged:
                status = "Stable"
            else:
                status = "Action Needed"

        else:
            status = "Stable"

        # Add the bed information to the response
        bed_data.append({
            "id": bed.id,
            "bed_number": bed.bed_number,
            "patient_initials": bed.patient_initials,
            "patient_age": bed.patient_age,
            "doctors": doctors,
            "nurses": nurses,
            "status": status,
        })

    return bed_data

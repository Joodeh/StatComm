
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Bed, LabResult, SampleRequest, RotaAssignment, Role, User
from schemas import BedOut, BedUpdateIn, RotaUpdateIn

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
        doctor_ids = []
        nurse_ids = []

        for assignment in bed.rota:

            if assignment.staff.role == Role.doctor:
                doctors.append(assignment.staff.name)
                doctor_ids.append(assignment.staff.id)

            elif assignment.staff.role == Role.nurse:
                nurses.append(assignment.staff.name)
                nurse_ids.append(assignment.staff.id)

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
            "doctor_ids": doctor_ids,
            "nurse_ids": nurse_ids
        })

    return bed_data

@router.put("/beds/{bed_id}")
def update_bed(
    bed_id: int,
    payload: BedUpdateIn,
    db: Session = Depends(get_db)
):
    bed = db.get(Bed, bed_id)

    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")

    bed.patient_initials = payload.patient_initials
    bed.patient_age = payload.patient_age

    db.commit()
    db.refresh(bed)

    return {"message": "Bed updated successfully"}

@router.put("/beds/{bed_id}/rota")
def update_bed_rota(
    bed_id: int,
    payload: RotaUpdateIn,
    db: Session = Depends(get_db)
):
    bed = db.get(Bed, bed_id)

    if bed is None:
        raise HTTPException(status_code=404, detail="Bed not found")

    staff = db.query(User).filter(User.id.in_(payload.staff_ids)).all()

    if len(staff) != len(set(payload.staff_ids)):
        raise HTTPException(status_code=404, detail="One or more staff members not found")

    for member in staff:
        if member.role not in [Role.doctor, Role.nurse]:
            raise HTTPException(
                status_code=400,
                detail="Only doctors and nurses can be assigned to a bed"
            )

    db.query(RotaAssignment).filter(
        RotaAssignment.bed_id == bed_id
    ).delete()

    for member in staff:
        db.add(RotaAssignment(bed_id=bed_id, staff_id=member.id))

    db.commit()

    return {"message": "Bed rota updated successfully"}
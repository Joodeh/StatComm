from faker import Faker

from auth import hash_password
from database import Base, SessionLocal, engine
from models import Bed, RotaAssignment, Role, SampleRequest, SampleStatus, User

fake = Faker("en_GB")

BEDS = [
    (101, "TC", 65, ["Dr. Harry", "Dr. Susie"], ["Kim Kitsuragi", "Ralsei"]),
    (102, "KD", 72, ["Dr. Susie", "Dr. Theo"], ["Ralsei", "Madeline"]),
    (103, "MO", 58, ["Dr. Theo"], ["Madeline"]),
    (104, "SZ", 35, ["Dr. Raiden"], ["Liu Kang"]),
    (105, "PP", 25, ["Dr. Mario"], ["Luigi"]),
    (106, "GF", 28, ["Dr. G-Man"], ["Chell"]),
]
SAMPLES = [
    (101, "Blood test", SampleStatus.ready),
    (102, "Urine test", SampleStatus.testing),
    (104, "Potassium", SampleStatus.collected),
    (106, "Allergy test", SampleStatus.collected),
]


def make_email(name):
    return name.replace("Dr. ", "").replace(" ", ".").lower() + "@statcomm.test"


def make_user(db, name, role, on_shift=True):
    user = User(
        name=name,
        email=make_email(name),
        password_hash=hash_password("password123"),
        role=role,
        contact=fake.numerify("+44 ## #### ####"),
        on_shift=on_shift,
    )
    db.add(user)
    return user


def seed():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()
    beds = {}
    doctors = {}
    staff_members = {}

    for number, initials, age, doctor_names, nurse_names in BEDS:

        for doctor_name in doctor_names:
            if doctor_name not in staff_members:
                staff_members[doctor_name] = make_user(
                    db, doctor_name, Role.doctor)

        for nurse_name in nurse_names:
            if nurse_name not in staff_members:
                staff_members[nurse_name] = make_user(
                    db, nurse_name, Role.nurse, on_shift=nurse_name != "Chell")

    for number, initials, age, doctor_names, nurse_names in BEDS:
        bed = Bed(
            bed_number=number,
            patient_initials=initials,
            patient_age=age,
        )
        db.add(bed)

        beds[number] = bed

        for doctor_name in doctor_names:
            doctor = staff_members[doctor_name]

            db.add(RotaAssignment(
                bed=bed, staff=doctor
            ))

        for nurse_name in nurse_names:

            nurse = staff_members[nurse_name]

            db.add(
                RotaAssignment(
                    bed=bed,
                    staff=nurse
                )
            )

        # Store the first doctor for sample requests
        doctors[number] = staff_members[doctor_names[0]]


    for number, test_name, status in SAMPLES:
        db.add(SampleRequest(
            bed=beds[number],
            requested_by=doctors[number],
            test_name=test_name,
            status=status,
        ))
    make_user(db, "Lab Technician", Role.lab)
    make_user(db, "Admin", Role.admin)
    db.commit()
    db.close()


if __name__ == "__main__":
    seed()
    print("Seeded")

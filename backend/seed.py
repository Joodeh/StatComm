from faker import Faker

from auth import hash_password
from database import Base, SessionLocal, engine
from models import Bed, RotaAssignment, Role, SampleRequest, SampleStatus, User

fake = Faker("en_GB")

BEDS = [
    (101, "TC", 65, "Dr. Harry", "Kim Kitsuragi"),
    (102, "KD", 72, "Dr. Susie", "Ralsei"),
    (103, "MO", 58, "Dr. Theo", "Madeline"),
    (104, "SZ", 35, "Dr. Raiden", "Liu Kang"),
    (105, "PP", 25, "Dr. Mario", "Luigi"),
    (106, "GF", 28, "Dr. G-Man", "Chell"),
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
        contact=f"ext {fake.random_int(1000, 9999)}",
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
    for number, initials, age, doctor_name, nurse_name in BEDS:
        doctor = make_user(db, doctor_name, Role.doctor)
        nurse = make_user(db, nurse_name, Role.nurse, on_shift=nurse_name != "Chell")
        bed = Bed(
            bed_number=number,
            patient_initials=initials,
            patient_age=age,
        )
        db.add(bed)
        db.add(RotaAssignment(bed=bed, doctor=doctor, nurse=nurse))
        beds[number] = bed
        doctors[number] = doctor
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
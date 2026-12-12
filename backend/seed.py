import hashlib

from faker import Faker

from database import Base, SessionLocal, engine
from models import Bed, RotaAssignment, Role, User, Ward

fake = Faker("en_GB")

BEDS = [
    (101, "TC", 65, "Dr. Harry", "Kim Kitsuragi"),
    (102, "KD", 72, "Dr. Susie", "Ralsei"),
    (103, "MO", 58, "Dr. Theo", "Madeline"),
    (104, "SZ", 35, "Dr. Raiden", "Liu Kang"),
    (105, "PP", 25, "Dr. Mario", "Luigi"),
    (106, "GF", 28, "Dr. G-Man", "Chell"),
]


def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()


def make_user(db, name, role, on_shift=True):
    user = User(
        name=name,
        email=fake.unique.email(),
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
    ward = Ward(name="Ward A")
    db.add(ward)
    for number, initials, age, doctor_name, nurse_name in BEDS:
        doctor = make_user(db, doctor_name, Role.doctor)
        nurse = make_user(db, nurse_name, Role.nurse, on_shift=nurse_name != "Chell")
        bed = Bed(
            ward=ward,
            bed_number=number,
            patient_initials=initials,
            patient_age=age,
        )
        db.add(RotaAssignment(bed=bed, doctor=doctor, nurse=nurse))
    make_user(db, "Lab Technician", Role.lab)
    make_user(db, "Admin", Role.admin)
    db.commit()
    db.close()


if __name__ == "__main__":
    seed()
    print("Seeded")
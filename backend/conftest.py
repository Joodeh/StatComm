import base64
import os
import pytest

# Independent AES key for automated testing only.
os.environ["AES_KEY"] = base64.b64encode(
    os.urandom(32)
).decode("ascii")


from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from auth import hash_password
from database import Base, get_db
from main import app
from models import Bed, Role, RotaAssignment, User

test_engine = create_engine(
    "sqlite:///test_statcomm.db",
    connect_args={"check_same_thread": False},
)
TestSession = sessionmaker(bind=test_engine)


def override_get_db():
    session = TestSession()
    try:
        yield session
    finally:
        session.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def db():
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)
    session = TestSession()
    yield session
    session.close()


@pytest.fixture
def add_user(db):
    def make(name, role=Role.doctor, on_shift=True, password="password123"):
        user = User(
            name=name,
            email=f"{name.replace(' ', '.').lower()}@statcomm.test",
            password_hash=hash_password(password),
            role=role,
            on_shift=on_shift,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return make


@pytest.fixture
def add_bed(db):
    def make(bed_number, doctor=None, nurse=None, rota=True):
        bed = Bed(bed_number=bed_number, patient_initials="AB", patient_age=40)
        db.add(bed)
        db.commit()
        db.refresh(bed)

        if rota:
            db.add(
                RotaAssignment(
                    bed_id=bed.id,
                    doctor_id=doctor.id if doctor else None,
                    nurse_id=nurse.id if nurse else None,
                )
            )
            db.commit()

        return bed

    return make

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base, get_db
from main import app
from models import Bed, Role, RotaAssignment, User

test_engine = create_engine(
    "sqlite:///test_statcomm.db",
    connect_args={"check_same_thread": False},
)
TestSession = sessionmaker(bind=test_engine)


def override_get_db():
    db = TestSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture
def db():
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)
    session = TestSession()
    yield session
    session.close()


def add_user(db, name, role=Role.doctor, on_shift=True):
    user = User(
        name=name,
        email=f"{name.replace(' ', '.').lower()}@statcomm.test",
        password_hash="x",
        role=role,
        on_shift=on_shift,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def add_bed(db, bed_number, doctor=None, nurse=None, rota=True):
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


def submit_result(bed_number, urgency="highly-urgent", requested_by_id=None):
    return client.post(
        "/lab-results",
        json={
            "bed_number": bed_number,
            "urgency": urgency,
            "summary": "Potassium 6.9",
            "requested_by_id": requested_by_id,
        },
    )


def test_covering_doctor_and_nurse_are_alerted(db):
    doctor = add_user(db, "Dr Harry")
    nurse = add_user(db, "Kim Kitsuragi", role=Role.nurse)
    add_bed(db, 101, doctor=doctor, nurse=nurse)

    response = submit_result(101)

    assert response.status_code == 200
    body = response.json()
    assert body["alerts_created"] == 2
    assert {r["name"] for r in body["recipients"]} == {"Dr Harry", "Kim Kitsuragi"}
    assert all(r["reason"] == "covering" for r in body["recipients"])


def test_off_shift_staff_are_not_alerted(db):
    doctor = add_user(db, "Dr G-Man")
    nurse = add_user(db, "Chell", role=Role.nurse, on_shift=False)
    add_bed(db, 106, doctor=doctor, nurse=nurse)

    body = submit_result(106).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["name"] == "Dr G-Man"


def test_no_rota_still_alerts_the_requester(db):
    requester = add_user(db, "Dr Requester")
    add_bed(db, 201, rota=False)

    body = submit_result(201, requested_by_id=requester.id).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["reason"] == "requester"


def test_no_rota_and_no_requester_creates_no_alerts(db):
    add_bed(db, 202, rota=False)

    body = submit_result(202).json()

    assert body["alerts_created"] == 0
    assert body["recipients"] == []


def test_requester_is_alerted_even_when_off_shift(db):
    requester = add_user(db, "Dr Nightshift", on_shift=False)
    add_bed(db, 203, rota=False)

    body = submit_result(203, requested_by_id=requester.id).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["name"] == "Dr Nightshift"


def test_rota_with_doctor_but_no_nurse(db):
    doctor = add_user(db, "Dr Solo")
    add_bed(db, 204, doctor=doctor)

    body = submit_result(204).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["name"] == "Dr Solo"


def test_requester_who_is_also_covering_gets_one_alert(db):
    doctor = add_user(db, "Dr Both")
    add_bed(db, 205, doctor=doctor)

    body = submit_result(205, requested_by_id=doctor.id).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["reason"] == "covering"


def test_unknown_bed_returns_404(db):
    response = submit_result(999)

    assert response.status_code == 404
    assert response.json()["detail"] == "Bed not found"


def test_invalid_urgency_is_rejected(db):
    response = submit_result(101, urgency="super-urgent")

    assert response.status_code == 422


def test_alerts_endpoint_returns_only_that_staff_members_alerts(db):
    doctor = add_user(db, "Dr Mine")
    other = add_user(db, "Dr Theirs")
    add_bed(db, 301, doctor=doctor)
    submit_result(301)

    mine = client.get("/alerts", params={"staff_id": doctor.id})
    theirs = client.get("/alerts", params={"staff_id": other.id})

    assert mine.status_code == 200
    assert len(mine.json()) == 1
    assert mine.json()[0]["bed_number"] == 301
    assert theirs.json() == []

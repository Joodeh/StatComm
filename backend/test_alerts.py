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


def first_alert_id(staff_id):
    return client.get("/alerts", params={"staff_id": staff_id}).json()[0]["id"]


def acknowledge(alert_id, staff_id):
    return client.post(f"/alerts/{alert_id}/acknowledge", json={"staff_id": staff_id})


def resend(alert_id, staff_id):
    return client.post(f"/alerts/{alert_id}/resend", json={"staff_id": staff_id})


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
    assert body["unrouted"] is True
    assert body["unrouted_reason"] == "No rota assignment for this bed"


def test_unrouted_when_all_covering_staff_are_off_shift(db):
    doctor = add_user(db, "Dr Asleep", on_shift=False)
    nurse = add_user(db, "Nurse Asleep", role=Role.nurse, on_shift=False)
    add_bed(db, 206, doctor=doctor, nurse=nurse)

    body = submit_result(206).json()

    assert body["unrouted"] is True
    assert body["unrouted_reason"] == "All staff covering this bed are off shift"


def test_unrouted_when_rota_row_has_no_staff(db):
    add_bed(db, 207)

    body = submit_result(207).json()

    assert body["unrouted"] is True
    assert body["unrouted_reason"] == "Rota exists but no staff are assigned to this bed"


def test_routed_result_is_not_flagged_unrouted(db):
    doctor = add_user(db, "Dr Awake")
    add_bed(db, 208, doctor=doctor)

    body = submit_result(208).json()

    assert body["unrouted"] is False
    assert "unrouted_reason" not in body


def test_lab_sees_unrouted_result(db):
    add_bed(db, 209, rota=False)
    result_id = submit_result(209).json()["result_id"]

    body = client.get(f"/lab-results/{result_id}/alerts").json()

    assert body["unrouted"] is True
    assert body["unrouted_reason"] == "No rota assignment for this bed"
    assert body["acknowledged"] is False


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


def test_acknowledging_updates_status_and_timestamp(db):
    doctor = add_user(db, "Dr Ack")
    add_bed(db, 401, doctor=doctor)
    submit_result(401)
    alert_id = first_alert_id(doctor.id)

    response = acknowledge(alert_id, doctor.id)

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "acknowledged"
    assert body["acknowledged_at"] is not None


def test_acknowledging_twice_keeps_the_first_timestamp(db):
    doctor = add_user(db, "Dr Twice")
    add_bed(db, 402, doctor=doctor)
    submit_result(402)
    alert_id = first_alert_id(doctor.id)

    first = acknowledge(alert_id, doctor.id).json()
    second = acknowledge(alert_id, doctor.id).json()

    assert second["status"] == "acknowledged"
    assert second["acknowledged_at"] == first["acknowledged_at"]


def test_cannot_acknowledge_someone_elses_alert(db):
    doctor = add_user(db, "Dr Owner")
    other = add_user(db, "Dr Stranger")
    add_bed(db, 403, doctor=doctor)
    submit_result(403)
    alert_id = first_alert_id(doctor.id)

    response = acknowledge(alert_id, other.id)

    assert response.status_code == 403
    assert client.get("/alerts", params={"staff_id": doctor.id}).json()[0]["status"] == "sent"


def test_acknowledging_unknown_alert_returns_404(db):
    response = acknowledge(9999, 1)

    assert response.status_code == 404
    assert response.json()["detail"] == "Alert not found"


def test_lab_sees_acknowledged_status_change(db):
    doctor = add_user(db, "Dr Lab View")
    nurse = add_user(db, "Nurse Lab View", role=Role.nurse)
    add_bed(db, 404, doctor=doctor, nurse=nurse)
    result_id = submit_result(404).json()["result_id"]

    before = client.get(f"/lab-results/{result_id}/alerts").json()
    assert before["acknowledged"] is False
    assert len(before["alerts"]) == 2

    acknowledge(first_alert_id(doctor.id), doctor.id)

    after = client.get(f"/lab-results/{result_id}/alerts").json()
    assert after["acknowledged"] is True
    statuses = sorted(a["status"] for a in after["alerts"])
    assert statuses == ["acknowledged", "sent"]


def test_lab_view_of_unknown_result_returns_404(db):
    response = client.get("/lab-results/9999/alerts")

    assert response.status_code == 404
    assert response.json()["detail"] == "Result not found"


def test_response_time_is_stored_on_acknowledge(db):
    doctor = add_user(db, "Dr Timer")
    add_bed(db, 501, doctor=doctor)
    submit_result(501)
    alert_id = first_alert_id(doctor.id)

    body = acknowledge(alert_id, doctor.id).json()

    assert body["response_seconds"] is not None
    assert body["response_seconds"] >= 0


def test_response_time_is_empty_before_acknowledge(db):
    doctor = add_user(db, "Dr Waiting")
    add_bed(db, 502, doctor=doctor)
    submit_result(502)

    body = client.get("/alerts", params={"staff_id": doctor.id}).json()[0]

    assert body["status"] == "sent"
    assert body["response_seconds"] is None


def test_response_time_is_not_overwritten_by_a_second_acknowledge(db):
    doctor = add_user(db, "Dr Steady")
    add_bed(db, 503, doctor=doctor)
    submit_result(503)
    alert_id = first_alert_id(doctor.id)

    first = acknowledge(alert_id, doctor.id).json()
    second = acknowledge(alert_id, doctor.id).json()

    assert second["response_seconds"] == first["response_seconds"]


def test_lab_staff_can_resend_an_unacknowledged_alert(db):
    doctor = add_user(db, "Dr Ignoring")
    lab = add_user(db, "Lab Tech", role=Role.lab)
    add_bed(db, 601, doctor=doctor)
    submit_result(601)
    alert_id = first_alert_id(doctor.id)
    sent_at = client.get("/alerts", params={"staff_id": doctor.id}).json()[0]["created_at"]

    body = resend(alert_id, lab.id).json()

    assert body["resend_count"] == 1
    assert body["last_resent_at"] is not None
    assert body["created_at"] == sent_at
    assert body["status"] == "sent"


def test_resending_twice_increments_the_count(db):
    doctor = add_user(db, "Dr Still Ignoring")
    lab = add_user(db, "Lab Tech", role=Role.lab)
    add_bed(db, 602, doctor=doctor)
    submit_result(602)
    alert_id = first_alert_id(doctor.id)

    resend(alert_id, lab.id)
    body = resend(alert_id, lab.id).json()

    assert body["resend_count"] == 2


def test_non_lab_staff_cannot_resend(db):
    doctor = add_user(db, "Dr Meddling")
    add_bed(db, 603, doctor=doctor)
    submit_result(603)
    alert_id = first_alert_id(doctor.id)

    response = resend(alert_id, doctor.id)

    assert response.status_code == 403
    assert response.json()["detail"] == "Only lab staff can resend alerts"


def test_cannot_resend_an_acknowledged_alert(db):
    doctor = add_user(db, "Dr Responsive")
    lab = add_user(db, "Lab Tech", role=Role.lab)
    add_bed(db, 604, doctor=doctor)
    submit_result(604)
    alert_id = first_alert_id(doctor.id)
    acknowledge(alert_id, doctor.id)

    response = resend(alert_id, lab.id)

    assert response.status_code == 409
    assert response.json()["detail"] == "Alert already acknowledged"


def test_resending_unknown_alert_returns_404(db):
    lab = add_user(db, "Lab Tech", role=Role.lab)

    response = resend(9999, lab.id)

    assert response.status_code == 404


def test_lab_results_list_shows_rota_and_acknowledgement(db):
    doctor = add_user(db, "Dr Listed")
    nurse = add_user(db, "Nurse Listed", role=Role.nurse)
    add_bed(db, 701, doctor=doctor, nurse=nurse)
    submit_result(701)

    rows = client.get("/lab-results").json()

    assert len(rows) == 1
    row = rows[0]
    assert row["bed_number"] == 701
    assert row["patient_initials"] == "AB"
    assert row["covering_doctor"] == "Dr Listed"
    assert row["covering_nurse"] == "Nurse Listed"
    assert row["alerts_sent"] == 2
    assert row["acknowledged"] is False

    acknowledge(first_alert_id(doctor.id), doctor.id)

    assert client.get("/lab-results").json()[0]["acknowledged"] is True

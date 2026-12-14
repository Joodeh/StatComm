from models import Role


def submit_result(client, bed_number, urgency="highly-urgent", requested_by_id=None):
    return client.post(
        "/lab-results",
        json={
            "bed_number": bed_number,
            "urgency": urgency,
            "summary": "Potassium 6.9",
            "requested_by_id": requested_by_id,
        },
    )


def alerts_for(client, staff_id):
    return client.get("/alerts", params={"staff_id": staff_id}).json()


def acknowledge(client, alert_id, staff_id):
    return client.post(f"/alerts/{alert_id}/acknowledge", json={"staff_id": staff_id})


def resend(client, alert_id, staff_id):
    return client.post(f"/alerts/{alert_id}/resend", json={"staff_id": staff_id})


def test_covering_doctor_and_nurse_are_both_alerted(client, add_user, add_bed):
    doctor = add_user("Dr Harry")
    nurse = add_user("Kim Kitsuragi", role=Role.nurse)
    add_bed(101, doctor=doctor, nurse=nurse)

    body = submit_result(client, 101).json()

    assert body["alerts_created"] == 2
    assert {r["name"] for r in body["recipients"]} == {"Dr Harry", "Kim Kitsuragi"}
    assert all(r["reason"] == "covering" for r in body["recipients"])


def test_off_shift_staff_are_skipped(client, add_user, add_bed):
    doctor = add_user("Dr G-Man")
    nurse = add_user("Chell", role=Role.nurse, on_shift=False)
    add_bed(106, doctor=doctor, nurse=nurse)

    body = submit_result(client, 106).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["name"] == "Dr G-Man"


def test_requester_is_alerted_even_with_no_rota_and_off_shift(
    client, add_user, add_bed
):
    requester = add_user("Dr Nightshift", on_shift=False)
    add_bed(201, rota=False)

    body = submit_result(client, 201, requested_by_id=requester.id).json()

    assert body["alerts_created"] == 1
    assert body["recipients"][0]["reason"] == "requester"
    assert body["unrouted"] is True
    assert body["unrouted_reason"] == "Only off-shift staff were alerted"


def test_on_shift_requester_counts_as_routed(client, add_user, add_bed):
    requester = add_user("Dr Dayshift")
    add_bed(207, rota=False)

    body = submit_result(client, 207, requested_by_id=requester.id).json()

    assert body["unrouted"] is False


def test_requester_who_is_also_covering_gets_one_alert(client, add_user, add_bed):
    doctor = add_user("Dr Both")
    add_bed(202, doctor=doctor)

    body = submit_result(client, 202, requested_by_id=doctor.id).json()

    assert body["alerts_created"] == 1


def test_unrouted_result_says_why_nobody_was_reached(client, add_user, add_bed):
    nurse = add_user("Nurse Asleep", role=Role.nurse, on_shift=False)
    add_bed(203, nurse=nurse)
    add_bed(205, rota=False)
    add_bed(206)

    off_shift = submit_result(client, 203).json()
    no_rota = submit_result(client, 205).json()
    empty_rota = submit_result(client, 206).json()

    assert off_shift["alerts_created"] == 0
    assert off_shift["unrouted"] is True
    assert off_shift["unrouted_reason"] == "All staff covering this bed are off shift"
    assert no_rota["unrouted_reason"] == "No rota assignment for this bed"
    assert empty_rota["unrouted_reason"] == "No staff are assigned to this bed"


def test_routed_result_is_not_flagged_unrouted(client, add_user, add_bed):
    doctor = add_user("Dr Awake")
    add_bed(204, doctor=doctor)

    body = submit_result(client, 204).json()

    assert body["unrouted"] is False
    assert body["unrouted_reason"] is None


def test_unknown_bed_is_rejected(client, db):
    response = submit_result(client, 999)

    assert response.status_code == 404
    assert response.json()["detail"] == "Bed not found"


def test_invalid_urgency_is_rejected(client, db):
    assert submit_result(client, 101, urgency="super-urgent").status_code == 422


def test_staff_only_see_their_own_alerts(client, add_user, add_bed):
    doctor = add_user("Dr Mine")
    other = add_user("Dr Theirs")
    add_bed(301, doctor=doctor)
    submit_result(client, 301)

    assert len(alerts_for(client, doctor.id)) == 1
    assert alerts_for(client, doctor.id)[0]["bed_number"] == 301
    assert alerts_for(client, other.id) == []


def test_acknowledging_records_status_and_response_time(client, add_user, add_bed):
    doctor = add_user("Dr Ack")
    add_bed(401, doctor=doctor)
    submit_result(client, 401)
    pending = alerts_for(client, doctor.id)[0]

    assert pending["status"] == "sent"
    assert pending["response_seconds"] is None

    body = acknowledge(client, pending["id"], doctor.id).json()

    assert body["status"] == "acknowledged"
    assert body["acknowledged_at"] is not None
    assert body["response_seconds"] >= 0


def test_acknowledging_twice_does_not_change_the_timing(client, add_user, add_bed):
    doctor = add_user("Dr Twice")
    add_bed(402, doctor=doctor)
    submit_result(client, 402)
    alert_id = alerts_for(client, doctor.id)[0]["id"]

    first = acknowledge(client, alert_id, doctor.id).json()
    second = acknowledge(client, alert_id, doctor.id).json()

    assert second["acknowledged_at"] == first["acknowledged_at"]
    assert second["response_seconds"] == first["response_seconds"]


def test_cannot_acknowledge_someone_elses_alert(client, add_user, add_bed):
    doctor = add_user("Dr Owner")
    other = add_user("Dr Stranger")
    add_bed(403, doctor=doctor)
    submit_result(client, 403)
    alert_id = alerts_for(client, doctor.id)[0]["id"]

    assert acknowledge(client, alert_id, other.id).status_code == 403
    assert alerts_for(client, doctor.id)[0]["status"] == "sent"


def test_acknowledging_unknown_alert_is_rejected(client, db):
    response = acknowledge(client, 9999, 1)

    assert response.status_code == 404
    assert response.json()["detail"] == "Alert not found"


def test_one_acknowledgement_clears_the_alert_for_everyone(client, add_user, add_bed):
    doctor = add_user("Dr Lab View")
    nurse = add_user("Nurse Lab View", role=Role.nurse)
    add_bed(404, doctor=doctor, nurse=nurse)
    result_id = submit_result(client, 404).json()["result_id"]

    before = client.get(f"/lab-results/{result_id}/alerts").json()
    assert before["acknowledged"] is False
    assert len(before["alerts"]) == 2

    acknowledge(client, alerts_for(client, doctor.id)[0]["id"], doctor.id)

    nurse_alert = alerts_for(client, nurse.id)[0]
    assert nurse_alert["status"] == "acknowledged"
    assert nurse_alert["acknowledged_by"] == "Dr Lab View"
    assert nurse_alert["response_seconds"] is not None

    after = client.get(f"/lab-results/{result_id}/alerts").json()
    assert after["acknowledged"] is True
    assert all(a["status"] == "acknowledged" for a in after["alerts"])


def test_acknowledging_does_not_touch_another_patients_alert(
    client, add_user, add_bed
):
    doctor = add_user("Dr Shared")
    add_bed(405, doctor=doctor)
    add_bed(406, doctor=doctor)
    submit_result(client, 405)
    submit_result(client, 406)

    first = alerts_for(client, doctor.id)[0]
    acknowledge(client, first["id"], doctor.id)

    statuses = {a["bed_number"]: a["status"] for a in alerts_for(client, doctor.id)}
    assert statuses[first["bed_number"]] == "acknowledged"
    assert len(set(statuses.values())) == 2


def test_lab_view_of_unknown_result_is_rejected(client, db):
    response = client.get("/lab-results/9999/alerts")

    assert response.status_code == 404
    assert response.json()["detail"] == "Result not found"


def test_lab_can_resend_an_unacknowledged_alert(client, add_user, add_bed):
    doctor = add_user("Dr Ignoring")
    lab = add_user("Lab Tech", role=Role.lab)
    add_bed(601, doctor=doctor)
    submit_result(client, 601)
    pending = alerts_for(client, doctor.id)[0]

    first = resend(client, pending["id"], lab.id).json()
    second = resend(client, pending["id"], lab.id).json()

    assert first["resend_count"] == 1
    assert second["resend_count"] == 2
    assert second["status"] == "sent"
    assert second["created_at"] == pending["created_at"]


def test_only_lab_staff_can_resend(client, add_user, add_bed):
    doctor = add_user("Dr Meddling")
    add_bed(602, doctor=doctor)
    submit_result(client, 602)
    alert_id = alerts_for(client, doctor.id)[0]["id"]

    response = resend(client, alert_id, doctor.id)

    assert response.status_code == 403
    assert response.json()["detail"] == "Only lab staff can resend alerts"


def test_cannot_resend_an_acknowledged_alert(client, add_user, add_bed):
    doctor = add_user("Dr Responsive")
    lab = add_user("Lab Tech", role=Role.lab)
    add_bed(603, doctor=doctor)
    submit_result(client, 603)
    alert_id = alerts_for(client, doctor.id)[0]["id"]
    acknowledge(client, alert_id, doctor.id)

    response = resend(client, alert_id, lab.id)

    assert response.status_code == 409
    assert response.json()["detail"] == "Alert already acknowledged"


def test_lab_results_list_shows_rota_and_acknowledgement(client, add_user, add_bed):
    doctor = add_user("Dr Listed")
    nurse = add_user("Nurse Listed", role=Role.nurse)
    add_bed(701, doctor=doctor, nurse=nurse)
    submit_result(client, 701)

    row = client.get("/lab-results").json()[0]

    assert row["bed_number"] == 701
    assert row["patient_initials"] == "AB"
    assert row["covering_doctor"] == "Dr Listed"
    assert row["covering_nurse"] == "Nurse Listed"
    assert row["alerts_sent"] == 2
    assert row["acknowledged"] is False

    acknowledge(client, alerts_for(client, doctor.id)[0]["id"], doctor.id)

    assert client.get("/lab-results").json()[0]["acknowledged"] is True

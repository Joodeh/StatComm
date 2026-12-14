def sign_in(client, email, password):
    return client.post("/login", json={"email": email, "password": password})


def test_login_returns_id_name_and_role(client, add_user):
    user = add_user("Dr Harry")

    body = sign_in(client, user.email, "password123").json()

    assert body["id"] == user.id
    assert body["name"] == "Dr Harry"
    assert body["role"] == "doctor"


def test_wrong_password_is_rejected(client, add_user):
    user = add_user("Dr Harry")

    response = sign_in(client, user.email, "wrong")

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_unknown_email_is_rejected(client, add_user):
    add_user("Dr Harry")

    assert sign_in(client, "nobody@statcomm.test", "password123").status_code == 401


def test_password_hash_is_never_returned(client, add_user):
    user = add_user("Dr Harry")

    body = sign_in(client, user.email, "password123").json()

    assert "password" not in body
    assert "password_hash" not in body

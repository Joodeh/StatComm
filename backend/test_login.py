import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from auth import hash_password
from database import Base, get_db
from main import app
from models import Role, User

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
    session.add(
        User(
            name="Dr. Harry",
            email="harry@statcomm.test",
            password_hash=hash_password("password123"),
            role=Role.doctor,
        )
    )
    session.commit()
    yield session
    session.close()


def sign_in(email, password):
    return client.post("/login", json={"email": email, "password": password})


def test_login_returns_id_name_and_role(db):
    response = sign_in("harry@statcomm.test", "password123")

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Dr. Harry"
    assert body["role"] == "doctor"
    assert isinstance(body["id"], int)


def test_wrong_password_is_rejected(db):
    response = sign_in("harry@statcomm.test", "wrong")

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_unknown_email_is_rejected(db):
    response = sign_in("nobody@statcomm.test", "password123")

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_password_is_never_returned(db):
    body = sign_in("harry@statcomm.test", "password123").json()

    assert "password" not in body
    assert "password_hash" not in body

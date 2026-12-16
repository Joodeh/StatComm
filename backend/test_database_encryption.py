import base64
import sqlite3

import pytest
from sqlalchemy import create_engine, URL
from sqlalchemy.orm import Session

from database import Base
from models import User, Bed, LabResult, Role, Priority
from auth import hash_password
from aes_service import decrypt_text


def test_automatic_database_encryption(tmp_path, monkeypatch):
    # Independent test key, never used for real data.
    test_key = base64.b64encode(b"\x01" * 32).decode()
    monkeypatch.setenv("AES_KEY", test_key)

    database_path = tmp_path / "encryption_test.db"

    engine = create_engine(
        URL.create("sqlite", database=str(database_path))
    )

    Base.metadata.create_all(engine)

    try:
        # Insert normal readable information using SQLAlchemy.
        with Session(engine) as db:
            user = User(
                name="AES Test Doctor",
                email="aes-test@statcomm.test",
                password_hash=hash_password("test-password"),
                role=Role.doctor,
                contact="01234567890",
                on_shift=True,
            )

            bed = Bed(
                bed_number=999,
                patient_initials="AT",
                patient_age=45,
            )

            db.add_all([user, bed])
            db.flush()

            result = LabResult(
                bed_id=bed.id,
                requested_by_id=user.id,
                urgency=Priority.highly_urgent,
                result_values="Haemoglobin: 13.5",
                summary="AES test summary",
                notes="Confidential test notes",
            )

            db.add(result)
            db.commit()

        # Inspect raw database values without SQLAlchemy.
        expected = {
            "users": {
                "name": "AES Test Doctor",
                "contact": "01234567890",
            },
            "beds": {
                "patient_initials": "AT",
                "patient_age": "45",
            },
            "lab_results": {
                "result_values": "Haemoglobin: 13.5",
                "summary": "AES test summary",
                "notes": "Confidential test notes",
            },
        }

        connection = sqlite3.connect(database_path)

        try:
            for table, columns in expected.items():
                for column, plaintext in columns.items():
                    stored = connection.execute(
                        f"SELECT {column} FROM {table}"
                    ).fetchone()[0]

                    assert isinstance(stored, str)
                    assert stored != plaintext
                    assert decrypt_text(stored) == plaintext

                    print(f"{table}.{column}: encrypted correctly")

        finally:
            connection.close()

        # Retrieve using a new SQLAlchemy session.
        with Session(engine) as db:
            user = db.query(User).one()
            bed = db.query(Bed).one()
            result = db.query(LabResult).one()

            assert user.name == "AES Test Doctor"
            assert user.contact == "01234567890"
            assert bed.patient_initials == "AT"
            assert bed.patient_age == 45
            assert isinstance(bed.patient_age, int)

            assert result.result_values == "Haemoglobin: 13.5"
            assert result.summary == "AES test summary"
            assert result.notes == "Confidential test notes"

            print("All seven fields decrypted automatically.")

    finally:
        engine.dispose()
def test_automatic_encryption_on_update(tmp_path, monkeypatch):
    test_key = base64.b64encode(b"\x02" * 32).decode()
    monkeypatch.setenv("AES_KEY", test_key)

    database_path = tmp_path / "update_test.db"

    engine = create_engine(
        URL.create("sqlite", database=str(database_path))
    )

    Base.metadata.create_all(engine)

    try:
        with Session(engine) as db:
            bed = Bed(
                bed_number=999,
                patient_initials="AB",
                patient_age=40,
            )

            db.add(bed)
            db.commit()

        with Session(engine) as db:
            bed = db.query(Bed).one()
            bed.patient_initials = "CD"
            bed.patient_age = 50
            db.commit()

        connection = sqlite3.connect(database_path)

        try:
            initials, age = connection.execute(
                "SELECT patient_initials, patient_age FROM beds"
            ).fetchone()

            assert initials != "CD"
            assert age != "50"

            assert decrypt_text(initials) == "CD"
            assert decrypt_text(age) == "50"

        finally:
            connection.close()

        with Session(engine) as db:
            bed = db.query(Bed).one()

            assert bed.patient_initials == "CD"
            assert bed.patient_age == 50
            assert isinstance(bed.patient_age, int)

        print("Updated patient information encrypted correctly.")

    finally:
        engine.dispose()
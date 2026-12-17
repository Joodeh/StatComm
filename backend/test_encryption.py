import os
import base64
import pytest

from sqlalchemy import create_engine, Column, Integer, text
from sqlalchemy.orm import declarative_base, Session

from encrypted_types import EncryptedString, EncryptedInteger
from cryptography.exceptions import InvalidTag
from encryption import encrypt_data, decrypt_data, PREFIX


@pytest.fixture(autouse=True)
def encryption_key(monkeypatch):
    key = base64.b64encode(os.urandom(32)).decode("ascii")
    monkeypatch.setenv("AES_ENCRYPTION_KEY", key)


def test_encryption():
    plaintext = "Patient laboratory result"
    encrypted = encrypt_data(plaintext)

    assert encrypted != plaintext
    assert encrypted.startswith(PREFIX)
    assert plaintext not in encrypted


def test_decryption():
    plaintext = "Patient laboratory result"
    encrypted = encrypt_data(plaintext)

    assert decrypt_data(encrypted) == plaintext


def test_unique_nonce():
    plaintext = "Same laboratory result"

    encrypted1 = encrypt_data(plaintext)
    encrypted2 = encrypt_data(plaintext)

    assert encrypted1 != encrypted2
    assert decrypt_data(encrypted1) == plaintext
    assert decrypt_data(encrypted2) == plaintext


def test_wrong_key(monkeypatch):
    encrypted = encrypt_data("Confidential patient data")

    wrong_key = base64.b64encode(os.urandom(32)).decode("ascii")
    monkeypatch.setenv("AES_ENCRYPTION_KEY", wrong_key)

    with pytest.raises(InvalidTag):
        decrypt_data(encrypted)


def test_tampered_ciphertext():
    encrypted = encrypt_data("Confidential patient data")

    raw_data = bytearray(
        base64.b64decode(encrypted[len(PREFIX):])
    )

    raw_data[-1] ^= 1

    tampered = PREFIX + base64.b64encode(raw_data).decode("ascii")

    with pytest.raises(InvalidTag):
        decrypt_data(tampered)


def test_empty_string():
    encrypted = encrypt_data("")

    assert decrypt_data(encrypted) == ""


def test_missing_key(monkeypatch):
    monkeypatch.delenv("AES_ENCRYPTION_KEY", raising=False)

    with pytest.raises(RuntimeError):
        encrypt_data("Confidential patient data")


def test_invalid_key(monkeypatch):
    monkeypatch.setenv("AES_ENCRYPTION_KEY", "invalid-key")

    with pytest.raises(RuntimeError):
        encrypt_data("Confidential patient data")


def test_invalid_ciphertext():
    with pytest.raises(ValueError):
        decrypt_data("Unencrypted patient data")


def test_unicode_data():
    plaintext = "Patient result"

    assert decrypt_data(encrypt_data(plaintext)) == plaintext


Base = declarative_base()


class EncryptionRecord(Base):
    __tablename__ = "encryption_records"

    id = Column(Integer, primary_key=True)
    patient_initials = Column(EncryptedString())
    patient_age = Column(EncryptedInteger())
    notes = Column(EncryptedString())

@pytest.fixture
def test_engine():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)

    yield engine

    engine.dispose()


def test_database_encryption(test_engine):
    with Session(test_engine) as session:
        record = EncryptionRecord(
            patient_initials="AB",
            patient_age=45,
            notes="Confidential laboratory result"
        )

        session.add(record)
        session.commit()

    with test_engine.connect() as connection:
        row = connection.execute(
            text("SELECT patient_initials, patient_age, notes "
                 "FROM encryption_records")
        ).one()

        assert row.patient_initials.startswith(PREFIX)
        assert row.patient_age.startswith(PREFIX)
        assert row.notes.startswith(PREFIX)

        assert row.patient_initials != "AB"
        assert row.patient_age != "45"
        assert row.notes != "Confidential laboratory result"


def test_database_decryption(test_engine):
    with Session(test_engine) as session:
        record = EncryptionRecord(
            patient_initials="AB",
            patient_age=45,
            notes="Confidential laboratory result"
        )

        session.add(record)
        session.commit()

    with Session(test_engine) as session:
        record = session.query(EncryptionRecord).one()

        assert record.patient_initials == "AB"
        assert record.patient_age == 45
        assert record.notes == "Confidential laboratory result"


def test_database_null_values(test_engine):
    with Session(test_engine) as session:
        record = EncryptionRecord(
            patient_initials=None,
            patient_age=None,
            notes=None
        )

        session.add(record)
        session.commit()

    with Session(test_engine) as session:
        record = session.query(EncryptionRecord).one()

        assert record.patient_initials is None
        assert record.patient_age is None
        assert record.notes is None


def test_database_update(test_engine):
    with Session(test_engine) as session:
        record = EncryptionRecord(
            patient_initials="AB",
            patient_age=45,
            notes="Original notes"
        )

        session.add(record)
        session.commit()

        record.patient_initials = "CD"
        record.patient_age = 46
        record.notes = "Updated notes"

        session.commit()

    with test_engine.connect() as connection:
        row = connection.execute(
            text("SELECT patient_initials, patient_age, notes "
                 "FROM encryption_records")
        ).one()

        assert row.patient_initials.startswith(PREFIX)
        assert row.patient_age.startswith(PREFIX)
        assert row.notes.startswith(PREFIX)

        assert decrypt_data(row.patient_initials) == "CD"
        assert decrypt_data(row.patient_age) == "46"
        assert decrypt_data(row.notes) == "Updated notes"

    with Session(test_engine) as session:
        record = session.query(EncryptionRecord).one()

        assert record.patient_initials == "CD"
        assert record.patient_age == 46
        assert record.notes == "Updated notes"
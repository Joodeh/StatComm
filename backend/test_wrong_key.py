import base64
import os

import pytest
from cryptography.exceptions import InvalidTag

from aes_service import encrypt_text, decrypt_text


def test_wrong_encryption_key(monkeypatch):
    encrypted = encrypt_text("AES security test")

    wrong_key = base64.b64encode(
        os.urandom(32)
    ).decode("ascii")

    monkeypatch.setenv("AES_KEY", wrong_key)

    with pytest.raises(InvalidTag):
        decrypt_text(encrypted)
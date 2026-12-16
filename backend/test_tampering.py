import base64

import pytest
from cryptography.exceptions import InvalidTag

from aes_service import encrypt_text, decrypt_text


def test_tampered_ciphertext():
    encrypted = encrypt_text("AES security test")

    combined = bytearray(base64.b64decode(encrypted))

    # Modify one byte of the encrypted data.
    combined[-1] ^= 1

    tampered = base64.b64encode(combined).decode("ascii")

    with pytest.raises(InvalidTag):
        decrypt_text(tampered)
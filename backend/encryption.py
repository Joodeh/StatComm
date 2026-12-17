import os
import base64
import binascii

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env", override=False)

NONCE_SIZE = 12
KEY_SIZE = 32
PREFIX = "aesgcm:v1:"


def get_encryption_key() -> bytes:
    encoded_key = os.getenv("AES_ENCRYPTION_KEY")

    if not encoded_key:
        raise RuntimeError("AES encryption key is missing.")

    try:
        key = base64.b64decode(encoded_key, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise RuntimeError("Invalid AES encryption key format.") from exc

    if len(key) != KEY_SIZE:
        raise RuntimeError("AES encryption key must be 32 bytes.")

    return key


def encrypt_data(plaintext: str) -> str:
    key = get_encryption_key()
    aes = AESGCM(key)

    nonce = os.urandom(NONCE_SIZE)

    ciphertext = aes.encrypt(
        nonce,
        plaintext.encode("utf-8"),
        PREFIX.encode("utf-8")
    )

    encrypted_data = base64.b64encode(
        nonce + ciphertext
    ).decode("ascii")

    return PREFIX + encrypted_data


def decrypt_data(encrypted_data: str) -> str:
    if not encrypted_data.startswith(PREFIX):
        raise ValueError("Invalid encrypted data format.")

    key = get_encryption_key()
    aes = AESGCM(key)

    encoded_data = encrypted_data[len(PREFIX):]

    raw_data = base64.b64decode(
        encoded_data,
        validate=True
    )

    if len(raw_data) < NONCE_SIZE + 16:
        raise ValueError("Invalid encrypted data length.")

    nonce = raw_data[:NONCE_SIZE]
    ciphertext = raw_data[NONCE_SIZE:]

    plaintext = aes.decrypt(
        nonce,
        ciphertext,
        PREFIX.encode("utf-8")
    )

    return plaintext.decode("utf-8")
# base64 turns binary data into text that can be stored in a text file
# or sent in JSON. We use it for the AES key and encrypted result.
import base64

# os gives us access to random bytes and environment variables.
import os

# AESGCM is the AES encryption method we use.
# It encrypts the text and checks that the encrypted data wasn't changed.
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# load_dotenv reads settings from the .env file in the current project folder.
from dotenv import load_dotenv

from pathlib import Path


# Read settings from the .env file, including AES_KEY.
load_dotenv(dotenv_path=Path(__file__).resolve().with_name(".env"))


def get_aes_cipher() -> AESGCM:
    """
    Read the secret AES key and create an AES-GCM object.

    The AES key must be kept secret. It should not be written directly
    into this Python file or committed to GitHub.
    """

    # Look for a setting named AES_KEY in the environment or .env file.
    # This value should be a Base64-encoded AES key.
    encoded_key = os.getenv("AES_KEY")

    # Stop with a helpful error if the key has not been set.
    if not encoded_key:
        raise RuntimeError(
            "AES_KEY is missing. Add it to backend/.env"
        )

    # Convert the key from Base64 text back into its original binary form.
    key = base64.b64decode(encoded_key)

    # Create and return the AES-GCM cipher using that key.
    # AESGCM will check that the key has a supported length.
    return AESGCM(key)


def encrypt_text(plaintext: str) -> str:
    """
    Encrypt a normal text string.

    Returns one Base64 string containing:
    - the nonce (needed later for decryption)
    - the encrypted text and its authentication tag
    """

    # Generate a fresh, random 12-byte nonce for this encryption.
    # The nonce is not secret, but it must be different for each encryption
    # when using the same key.
    nonce = os.urandom(12)

    # Convert the text into bytes, then encrypt it.
    # The final None means we are not adding extra authenticated data.
    # AES-GCM includes an authentication tag in the encrypted result.
    encrypted = get_aes_cipher().encrypt(
        nonce,
        plaintext.encode("utf-8"),
        None,
    )

    # Join the nonce and encrypted result together.
    # Then convert them to Base64 text so they are easy to return in JSON.
    encrypted_text = base64.b64encode(nonce + encrypted).decode("utf-8")

    # Give the caller the Base64 text.
    return encrypted_text


def decrypt_text(encrypted_text: str) -> str:
    """
    Decrypt a string that was created by encrypt_text().
    """

    # Convert the Base64 text back into binary bytes.
    combined = base64.b64decode(encrypted_text)

    # The first 12 bytes are the nonce that encryption created.
    # Decryption needs the same nonce.
    nonce = combined[:12]

    # Everything after the first 12 bytes is the encrypted data
    # and its authentication tag.
    encrypted = combined[12:]

    # Decrypt the data using the same AES key and nonce.
    # AES-GCM also checks the authentication tag here.
    # If the key is wrong or data was changed, decryption raises an error.
    plaintext_bytes = get_aes_cipher().decrypt(
        nonce,
        encrypted,
        None,
    )

    # Convert the decrypted bytes back into a normal text string.
    plaintext = plaintext_bytes.decode("utf-8")

    # Return the readable original text.
    return plaintext
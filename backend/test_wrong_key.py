
import os
import base64
from dotenv import dotenv_values
from aes_service import encrypt_text, decrypt_text
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag

# Encrypt a message using the original AES key
message = "Hello AES security test"
encrypted = encrypt_text(message)

# Generate a different, random AES-256 key
wrong_key = AESGCM(os.urandom(32))

# Extract the nonce and encrypted data
combined = base64.b64decode(encrypted)
nonce = combined[:12]
ciphertext = combined[12:]

# Attempt decryption using the wrong key
try:
    wrong_key.decrypt(nonce, ciphertext, None)
    print("Wrong key rejected: False")

except InvalidTag:
    print("Decryption rejected: InvalidTag")
    print("Wrong key rejected: True")


from aes_service import encrypt_text, decrypt_text
from cryptography.exceptions import InvalidTag

message = "Hello AES security test"

# Encrypt the original message
encrypted = encrypt_text(message)

# Modify the encrypted data
replacement = "AAAA" if encrypted[-4:] != "AAAA" else "BBBB"
tampered = encrypted[:-4] + replacement

print("Original encrypted data:", encrypted)
print("Modified encrypted data:", tampered)

# Attempt to decrypt the modified data
try:
    decrypt_text(tampered)
    print("Tampering detected: False")

except InvalidTag:
    print("Decryption rejected: InvalidTag")
    print("Tampering detected: True")

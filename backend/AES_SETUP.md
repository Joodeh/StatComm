# AES-256-GCM Database Encryption

## Overview

AES-256-GCM encryption protects selected sensitive database
fields. Encryption and decryption are handled automatically
through SQLAlchemy custom types.

## Protected Fields

- User name
- User contact
- Patient initials
- Patient age
- Lab result values
- Lab result summary
- Lab result notes

## Installation

From the backend directory, install the dependencies:

```bash
pip install -r requirements.txt
```

## Encryption Key Setup

For a new database without an existing encryption key,
generate a 256-bit key:

```bash
python -c "import secrets,base64; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Add the generated key to backend/.env:

```env
AES_KEY=your_generated_key
```

Never commit the encryption key or .env file to GitHub.

If using an existing encrypted database, use its original
encryption key. Do not generate a replacement key.

## Existing Database Migration

Stop the backend server and create a secure database backup
before migration.

Only run the following command on a verified legacy
plaintext database:

```bash
python migrate_encryption.py --database statcomm.db --confirm-plaintext
```

Do not run this migration on a newly created encrypted
database.

The migration uses a transaction and rolls back if an
error occurs.

Protect plaintext backups because they contain sensitive
information.

## Testing

Run the automated tests using:

```bash
python -m pytest -v
```

The security tests cover automatic encryption, decryption,
record updates, ciphertext tampering and incorrect keys.

## Important Limitations

- This implementation provides field-level encryption,
  not full database encryption.
- Password hashing remains separate from AES encryption.
- Losing the encryption key prevents access to encrypted data.
- Key rotation is not currently implemented.
- Ciphertext is not bound to individual database rows
  or columns through additional authenticated data.
- Existing SQLite files and backups may retain historical
  plaintext data.
- Encrypted fields should not be used for direct plaintext
  filtering or sorting.
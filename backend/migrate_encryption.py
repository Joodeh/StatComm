import sqlite3
from pathlib import Path

from encryption import (
    encrypt_data,
    decrypt_data,
    get_encryption_key,
    PREFIX,
)


DB_PATH = Path(__file__).resolve().parent / "statcomm.db"

ENCRYPTED_FIELDS = {
    "beds": [
        "patient_initials",
        "patient_age",
    ],
    "lab_results": [
        "result_values",
        "summary",
        "notes",
    ],
    "sample_requests": [
        "test_name",
    ],
    "users": [
        "contact",
    ],
}


def migrate_database():
    get_encryption_key()

    if not DB_PATH.is_file():
        raise FileNotFoundError("StatComm database not found.")

    connection = sqlite3.connect(DB_PATH)
    encrypted_count = 0
    skipped_count = 0

    try:
        connection.execute("BEGIN IMMEDIATE")

        for table, columns in ENCRYPTED_FIELDS.items():
            for column in columns:
                rows = connection.execute(
                    f"SELECT id, {column} FROM {table} "
                    f"WHERE {column} IS NOT NULL"
                ).fetchall()

                for record_id, value in rows:
                    plaintext = str(value)

                    if plaintext.startswith(PREFIX):
                        decrypted = decrypt_data(plaintext)

                        if column == "patient_age":
                            int(decrypted)

                        skipped_count += 1
                        continue

                    if column == "patient_age":
                        int(plaintext)

                    encrypted = encrypt_data(plaintext)

                    if decrypt_data(encrypted) != plaintext:
                        raise RuntimeError(
                            "Encryption verification failed."
                        )

                    connection.execute(
                        f"UPDATE {table} SET {column} = ? "
                        "WHERE id = ?",
                        (encrypted, record_id),
                    )

                    encrypted_count += 1

                print(f"Processed: {table}.{column}")

        integrity = connection.execute(
            "PRAGMA integrity_check"
        ).fetchone()

        if integrity != ("ok",):
            raise RuntimeError("Database integrity check failed.")

        connection.commit()

        print("\nMigration completed successfully.")
        print(f"Newly encrypted values: {encrypted_count}")
        print(f"Already encrypted values: {skipped_count}")

    except Exception:
        connection.rollback()
        print("Migration failed. Changes rolled back.")
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    migrate_database()
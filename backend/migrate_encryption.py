import sqlite3
from pathlib import Path
import argparse

from aes_service import encrypt_text, decrypt_text, get_aes_cipher



ENCRYPTED_COLUMNS = {
    "users": ("name", "contact"),
    "beds": ("patient_initials", "patient_age"),
    "lab_results": ("result_values", "summary", "notes"),
}

MIGRATION_NAME = "aes_encryption_v1"


def migrate(database: Path):
    get_aes_cipher()

    if not database.is_file():
        raise FileNotFoundError("Database not found")
    connection = sqlite3.connect(database)
    connection.execute("PRAGMA secure_delete = ON")

    try:
        connection.execute("BEGIN IMMEDIATE")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS encryption_migrations (
                name TEXT PRIMARY KEY
            )
        """)

        existing = connection.execute(
            "SELECT name FROM encryption_migrations WHERE name = ?",
            (MIGRATION_NAME,),
        ).fetchone()

        if existing:
            print("Encryption migration already applied.")
            connection.rollback()
            return

        total = 0

        for table, columns in ENCRYPTED_COLUMNS.items():
            for column in columns:
                rows = connection.execute(
                    f"SELECT id, {column} FROM {table} "
                    f"WHERE {column} IS NOT NULL"
                ).fetchall()

                for row_id, value in rows:
                    plaintext = str(value)
                    encrypted = encrypt_text(plaintext)

                    if decrypt_text(encrypted) != plaintext:
                        raise RuntimeError("Encryption verification failed")

                    connection.execute(
                        f"UPDATE {table} SET {column} = ? WHERE id = ?",
                        (encrypted, row_id),
                    )

                total += len(rows)

                print(
                    f"{table}.{column}: "
                    f"{len(rows)} values encrypted"
                )

        connection.execute(
            "INSERT INTO encryption_migrations (name) VALUES (?)",
            (MIGRATION_NAME,),
        )

        connection.commit()

        print(f"Migration completed: {total} values encrypted.")

    except Exception:
        connection.rollback()
        print("Migration failed. Changes rolled back.")
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Migrate a verified plaintext database to AES encryption"
    )

    parser.add_argument(
        "--database",
        type=Path,
        required=True,
        help="Path to the SQLite database",
    )

    parser.add_argument(
        "--confirm-plaintext",
        action="store_true",
        help="Confirm that the database contains legacy plaintext records",
    )

    args = parser.parse_args()

    if not args.confirm_plaintext:
        parser.error("You must confirm this is a legacy plaintext database")

    migrate(args.database.resolve())
import sqlite3
import sys

from aes_service import decrypt_text
from migrate_encryption import ENCRYPTED_COLUMNS


original = sqlite3.connect(sys.argv[1])
encrypted = sqlite3.connect(sys.argv[2])

total = 0

try:
    for table, columns in ENCRYPTED_COLUMNS.items():
        for column in columns:
            before = original.execute(
                f"SELECT id, {column} FROM {table} ORDER BY id"
            ).fetchall()

            after = encrypted.execute(
                f"SELECT id, {column} FROM {table} ORDER BY id"
            ).fetchall()

            assert len(before) == len(after)

            for (old_id, old_value), (new_id, new_value) in zip(
                before, after
            ):
                assert old_id == new_id

                if old_value is None:
                    assert new_value is None
                    continue

                assert isinstance(new_value, str)
                assert new_value != str(old_value)
                assert decrypt_text(new_value) == str(old_value)

                total += 1

            print(f"{table}.{column}: PASSED")

    print(f"All {total} encrypted values verified successfully.")

finally:
    original.close()
    encrypted.close()
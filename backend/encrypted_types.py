from sqlalchemy.types import TypeDecorator, Text

from aes_service import encrypt_text, decrypt_text


class EncryptedString(TypeDecorator):
    """Automatically encrypt and decrypt sensitive text."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None

        return encrypt_text(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None

        return decrypt_text(value)


class EncryptedInteger(TypeDecorator):
    """Automatically encrypt integers and restore their original type."""

    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None

        return encrypt_text(str(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None

        return int(decrypt_text(value))
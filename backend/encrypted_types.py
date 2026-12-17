from sqlalchemy.types import TypeDecorator, Text

from encryption import encrypt_data, decrypt_data


class EncryptedString(TypeDecorator):
    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None

        return encrypt_data(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None

        return decrypt_data(value)


class EncryptedInteger(TypeDecorator):
    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None

        return encrypt_data(str(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None

        return int(decrypt_data(value))
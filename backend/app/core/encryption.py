from __future__ import annotations

from cryptography.fernet import Fernet, InvalidToken


class EncryptionError(ValueError):
    """Raised when credential encryption or decryption fails."""


class CredentialEncryptor:
    def __init__(self, key: str) -> None:
        if not key:
            raise EncryptionError("Credential encryption key is required.")
        try:
            self._fernet = Fernet(key.encode("utf-8"))
        except ValueError as exc:
            raise EncryptionError("Credential encryption key must be a valid Fernet key.") from exc

    @staticmethod
    def generate_key() -> str:
        return Fernet.generate_key().decode("utf-8")

    def encrypt(self, plaintext: str) -> str:
        if plaintext is None or plaintext == "":
            raise EncryptionError("Cannot encrypt an empty credential value.")
        return self._fernet.encrypt(plaintext.encode("utf-8")).decode("utf-8")

    def decrypt(self, ciphertext: str) -> str:
        if not ciphertext:
            raise EncryptionError("Cannot decrypt an empty credential value.")
        try:
            return self._fernet.decrypt(ciphertext.encode("utf-8")).decode("utf-8")
        except InvalidToken as exc:
            raise EncryptionError("Credential ciphertext could not be decrypted.") from exc

"""Fernet-based symmetric encryption for exchange credentials."""

from __future__ import annotations

from cryptography.fernet import Fernet, InvalidToken


def encrypt(plaintext: str, key: str) -> str:
    """Encrypt *plaintext* with a Fernet *key* and return the ciphertext string.

    Raises ``ValueError`` if *key* is not a valid Fernet key.
    """
    try:
        f = Fernet(key.encode() if isinstance(key, str) else key)
    except Exception as exc:
        raise ValueError(f"Invalid Fernet key: {exc}") from exc
    return f.encrypt(plaintext.encode()).decode()


def decrypt(ciphertext: str, key: str) -> str:
    """Decrypt *ciphertext* with a Fernet *key* and return the plaintext string.

    Raises ``ValueError`` if *key* is invalid or *ciphertext* was tampered with.
    """
    try:
        f = Fernet(key.encode() if isinstance(key, str) else key)
        return f.decrypt(ciphertext.encode()).decode()
    except InvalidToken as exc:
        raise ValueError(f"Decryption failed – invalid token: {exc}") from exc
    except Exception as exc:
        raise ValueError(f"Decryption failed: {exc}") from exc

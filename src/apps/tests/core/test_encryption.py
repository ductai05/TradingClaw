"""Unit tests for symmetric encryption utils."""

import pytest
from cryptography.fernet import Fernet

from src.apps.core.encryption import encrypt, decrypt


def test_encrypt_decrypt_cycle():
    key = Fernet.generate_key().decode()
    plaintext = "my_super_secret_api_key_123!"
    
    ciphertext = encrypt(plaintext, key)
    assert ciphertext != plaintext
    assert isinstance(ciphertext, str)
    
    decrypted = decrypt(ciphertext, key)
    assert decrypted == plaintext


def test_encrypt_decrypt_bytes_key():
    key = Fernet.generate_key()
    plaintext = "my_super_secret_api_key_123!"
    
    ciphertext = encrypt(plaintext, key)
    assert ciphertext != plaintext
    
    decrypted = decrypt(ciphertext, key)
    assert decrypted == plaintext


def test_encrypt_empty_string():
    key = Fernet.generate_key().decode()
    ciphertext = encrypt("", key)
    assert decrypt(ciphertext, key) == ""


def test_encrypt_invalid_key():
    with pytest.raises(ValueError) as exc_info:
        encrypt("data", "invalid-key-length")
    assert "Invalid Fernet key" in str(exc_info.value)


def test_decrypt_invalid_key():
    with pytest.raises(ValueError) as exc_info:
        decrypt("some-ciphertext", "invalid-key-length")
    assert "Decryption failed" in str(exc_info.value)


def test_decrypt_invalid_ciphertext():
    key = Fernet.generate_key().decode()
    
    with pytest.raises(ValueError) as exc_info:
        decrypt("not-a-valid-fernet-token", key)
    assert "invalid token" in str(exc_info.value).lower()


def test_decrypt_wrong_key():
    key1 = Fernet.generate_key().decode()
    key2 = Fernet.generate_key().decode()
    
    ciphertext = encrypt("data", key1)
    
    with pytest.raises(ValueError) as exc_info:
        decrypt(ciphertext, key2)
    assert "invalid token" in str(exc_info.value).lower()

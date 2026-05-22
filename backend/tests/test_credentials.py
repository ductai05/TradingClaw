from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

import pytest

from app.core.encryption import CredentialEncryptor
from app.repositories.credentials import ExchangeCredentialRepository
from app.schemas.credentials import ExchangeCredentialResponse, ExchangeCredentialSave, ExchangeName
from app.services.credentials import ExchangeCredentialService


class InMemoryCredentialRepository(ExchangeCredentialRepository):
    def __init__(self) -> None:
        self.rows: dict[tuple[str, str], dict] = {}
        self.last_payload: dict | None = None

    def list_by_user_id(self, user_id: str) -> list[dict]:
        return [row for row in self.rows.values() if row["user_id"] == user_id]

    def upsert(self, payload: dict) -> dict:
        self.last_payload = payload
        now = datetime.now(timezone.utc).isoformat()
        key = (payload["user_id"], payload["exchange_name"])
        existing = self.rows.get(key, {})
        row = {
            "id": existing.get("id", str(uuid4())),
            "created_at": existing.get("created_at", now),
            "updated_at": now,
            **payload,
        }
        self.rows[key] = row
        return row

    def delete_by_user_and_exchange(self, user_id: str, exchange_name: str) -> bool:
        return self.rows.pop((user_id, exchange_name), None) is not None


def test_credentials_are_encrypted_before_storage_and_not_exposed() -> None:
    repository = InMemoryCredentialRepository()
    encryptor = CredentialEncryptor(CredentialEncryptor.generate_key())
    service = ExchangeCredentialService(repository, encryptor)
    user_id = UUID("33333333-3333-3333-3333-333333333333")

    row = service.save_credential(
        user_id,
        ExchangeName.binance,
        ExchangeCredentialSave(
            api_key="plain-api-key",
            secret_key="plain-secret-key",
            key_label="Main",
        ),
    )

    assert repository.last_payload is not None
    assert repository.last_payload["encrypted_api_key"] != "plain-api-key"
    assert repository.last_payload["encrypted_secret_key"] != "plain-secret-key"
    assert encryptor.decrypt(repository.last_payload["encrypted_api_key"]) == "plain-api-key"
    audit = repository.last_payload["metadata"]["audit_events"][0]
    assert audit["user_id"] == str(user_id)
    assert audit["exchange"] == "binance"
    assert "timestamp" in audit
    assert "api_key" not in row
    assert "secret_key" not in row

    response = ExchangeCredentialResponse.model_validate(row)
    dumped = response.model_dump()
    assert "encrypted_api_key" not in dumped
    assert "encrypted_secret_key" not in dumped


def test_invalid_exchange_name_is_rejected_by_schema() -> None:
    with pytest.raises(ValueError):
        ExchangeName("unknown")

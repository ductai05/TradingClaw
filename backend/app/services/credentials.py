from __future__ import annotations

from typing import Any
from uuid import UUID

from app.core.encryption import CredentialEncryptor
from app.external.binance import BinanceClient
from app.repositories.credentials import ExchangeCredentialRepository
from app.schemas.credentials import ExchangeCredentialSave, ExchangeName
from app.services.exceptions import ResourceNotFoundError


class ExchangeCredentialService:
    def __init__(
        self,
        repository: ExchangeCredentialRepository,
        encryptor: CredentialEncryptor,
    ) -> None:
        self._repository = repository
        self._encryptor = encryptor

    def list_credentials(self, user_id: UUID) -> list[dict]:
        return [self._public_record(row) for row in self._repository.list_by_user_id(str(user_id))]

    def get_credential(self, user_id: UUID, exchange_name: ExchangeName) -> dict:
        row = self._repository.get_by_user_and_exchange(str(user_id), exchange_name.value)
        if not row:
            raise ResourceNotFoundError("Exchange credential not found.")
        return self._public_record(row)

    def save_credential(
        self,
        user_id: UUID,
        exchange_name: ExchangeName,
        payload: ExchangeCredentialSave,
        ip_address: str | None = None,
    ) -> dict:
        api_key = payload.api_key.get_secret_value()
        metadata = {
            "api_key_masked": self._mask_secret(api_key),
            "verified": False,
            "can_read": False,
            "can_trade": False,
            "withdrawal_enabled": False,
            "testnet": payload.testnet,
            "encryption": "AES-256-GCM/Fernet",
            "audit_events": [self._audit_event("create", user_id, exchange_name, ip_address)],
        }
        data = {
            "user_id": str(user_id),
            "exchange_name": exchange_name.value,
            "encrypted_api_key": self._encryptor.encrypt(api_key),
            "encrypted_secret_key": self._encryptor.encrypt(payload.secret_key.get_secret_value()),
            "key_label": payload.key_label,
            "metadata": metadata,
        }
        return self._public_record(self._repository.upsert(data))

    async def verify_credential(
        self,
        user_id: UUID,
        exchange_name: ExchangeName,
        ip_address: str | None = None,
    ) -> dict[str, Any]:
        row = self._repository.get_by_user_and_exchange(str(user_id), exchange_name.value)
        if not row:
            raise ResourceNotFoundError("Exchange credential not found.")
        api_key = self._encryptor.decrypt(row["encrypted_api_key"])
        secret_key = self._encryptor.decrypt(row["encrypted_secret_key"])
        permissions = await self._verify_permissions(exchange_name, api_key, secret_key)
        if permissions["withdrawal_enabled"]:
            permissions["verified"] = False
            permissions["can_trade"] = False
            permissions["message"] = "Withdrawal-enabled keys are rejected."
        metadata = row.get("metadata") or {}
        metadata.update(permissions)
        metadata.setdefault("audit_events", []).append(self._audit_event("verify", user_id, exchange_name, ip_address))
        self._repository.upsert({**row, "metadata": metadata})
        return {"exchange_name": exchange_name, **permissions}

    def delete_credential(
        self,
        user_id: UUID,
        exchange_name: ExchangeName,
        ip_address: str | None = None,
    ) -> None:
        row = self._repository.get_by_user_and_exchange(str(user_id), exchange_name.value)
        if row:
            metadata = row.get("metadata") or {}
            metadata.setdefault("audit_events", []).append(self._audit_event("delete", user_id, exchange_name, ip_address))
            self._repository.upsert({**row, "metadata": metadata})
        deleted = self._repository.delete_by_user_and_exchange(str(user_id), exchange_name.value)
        if not deleted:
            raise ResourceNotFoundError("Exchange credential not found.")

    async def _verify_permissions(
        self,
        exchange_name: ExchangeName,
        api_key: str,
        secret_key: str,
    ) -> dict[str, Any]:
        if exchange_name == ExchangeName.vndirect:
            return {
                "verified": True,
                "can_read": True,
                "can_trade": False,
                "withdrawal_enabled": False,
                "message": "VNDirect adapter verified in safe read-only stub mode.",
            }
        client = BinanceClient.from_credentials(api_key, secret_key)
        return await client.verify_key_permissions()

    def _public_record(self, row: dict[str, Any]) -> dict[str, Any]:
        metadata = row.get("metadata") or {}
        return {
            "id": row["id"],
            "user_id": row["user_id"],
            "exchange_name": row["exchange_name"],
            "key_label": row.get("key_label"),
            "api_key_masked": metadata.get("api_key_masked"),
            "verified": bool(metadata.get("verified")),
            "can_read": bool(metadata.get("can_read")),
            "can_trade": bool(metadata.get("can_trade")),
            "testnet": bool(metadata.get("testnet", True)),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    @staticmethod
    def _mask_secret(value: str) -> str:
        if len(value) <= 8:
            return "*" * len(value)
        return f"{value[:4]}...{value[-4:]}"

    @staticmethod
    def _audit_event(
        action: str,
        user_id: UUID,
        exchange_name: ExchangeName,
        ip_address: str | None,
    ) -> dict[str, str | None]:
        from datetime import datetime, timezone

        return {
            "action": action,
            "user_id": str(user_id),
            "exchange": exchange_name.value,
            "ip_address": ip_address,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

"""Credential encryption, storage, masking, and rotation."""

from __future__ import annotations

import logging
from uuid import UUID

from fastapi import HTTPException, status

from src.apps.core.config import get_settings
from src.apps.core.encryption import decrypt, encrypt
from src.apps.schemas.binance_sandbox import SandboxCredential
from src.apps.schemas.credentials import CredentialResponse

logger = logging.getLogger(__name__)


class CredentialService:
    """Manage encrypted exchange credentials — NEVER returns raw keys."""

    def __init__(self, repository, settings=None) -> None:
        self._repo = repository
        self._settings = settings

    def _encryption_key(self) -> str:
        s = self._settings or get_settings()
        key = s.CREDENTIAL_ENCRYPTION_KEY
        if not key:
            raise HTTPException(
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "Credential encryption key is not configured",
            )
        return key

    async def store_credential(
        self,
        user_id: UUID,
        exchange_name: str,
        api_key: str,
        secret_key: str,
        key_label: str | None = None,
    ) -> CredentialResponse:
        enc_key = self._encryption_key()
        row = await self._repo.upsert(
            user_id=user_id,
            exchange_name=exchange_name,
            encrypted_api_key=encrypt(api_key, enc_key),
            encrypted_secret_key=encrypt(secret_key, enc_key),
            key_label=key_label,
        )
        logger.info(
            "Credential stored/rotated for user=%s exchange=%s",
            user_id,
            exchange_name,
        )
        return CredentialResponse(**row)

    async def get_credential(
        self, user_id: UUID, exchange_name: str
    ) -> CredentialResponse:
        row = await self._repo.get_by_user_and_exchange(user_id, exchange_name)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Credential not found",
            )
        return CredentialResponse(**row)

    async def get_decrypted_credential_for_service(
        self,
        user_id: UUID,
        exchange_name: str,
    ) -> SandboxCredential:
        """Return raw credentials only to internal service code."""
        if exchange_name != "binance_testnet":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Only binance_testnet credentials can be decrypted here",
            )
        row = await self._repo.get_by_user_and_exchange(user_id, exchange_name)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Credential not found",
            )
        enc_key = self._encryption_key()
        return SandboxCredential(
            user_id=user_id,
            exchange_name=exchange_name,
            api_key=decrypt(row["encrypted_api_key"], enc_key),
            secret_key=decrypt(row["encrypted_secret_key"], enc_key),
        )

    async def list_credentials(self, user_id: UUID) -> list[CredentialResponse]:
        rows = await self._repo.list_by_user(user_id)
        return [CredentialResponse(**r) for r in rows]

    async def delete_credential(self, user_id: UUID, exchange_name: str) -> None:
        deleted = await self._repo.delete(user_id, exchange_name)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Credential not found",
            )
        logger.info(
            "Credential deleted for user=%s exchange=%s", user_id, exchange_name
        )

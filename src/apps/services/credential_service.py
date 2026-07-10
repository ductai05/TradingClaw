"""Credential encryption, storage, masking, and rotation."""

from __future__ import annotations

import logging
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status

from src.apps.core.config import get_settings
from src.apps.core.encryption import decrypt, encrypt
from src.apps.schemas.binance_sandbox import SandboxCredential
from src.apps.schemas.credentials import (
    CredentialCapability,
    CredentialConnectionStatus,
    CredentialResponse,
    CredentialValidationResponse,
)

logger = logging.getLogger(__name__)

CapabilityChecker = Callable[[], Awaitable[dict]]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _safe_message(value: str) -> str:
    return value.strip()[:240]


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
        if row.get("enabled") is False:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Credential is disabled",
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

    async def set_enabled(
        self,
        user_id: UUID,
        exchange_name: str,
        *,
        enabled: bool,
    ) -> CredentialResponse:
        checked_at = _utc_now()
        connection_status = (
            CredentialConnectionStatus.unknown
            if enabled
            else CredentialConnectionStatus.disabled
        )
        row = await self._repo.update_state(
            user_id,
            exchange_name,
            enabled=enabled,
            connection_status=connection_status.value,
            status_updated_at=checked_at.isoformat(),
        )
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Credential not found",
            )
        return CredentialResponse(**row)

    async def validate_credential(
        self,
        user_id: UUID,
        exchange_name: str,
        *,
        capability: CredentialCapability,
        capability_checker: CapabilityChecker,
    ) -> tuple[CredentialValidationResponse, int]:
        row = await self._repo.get_by_user_and_exchange(user_id, exchange_name)
        if row is None:
            checked_at = _utc_now()
            return (
                CredentialValidationResponse(
                    exchange_name=exchange_name,
                    status=CredentialConnectionStatus.unknown,
                    capability=capability,
                    checked_at=checked_at,
                    error_code="credential_not_found",
                    message="Credential not found.",
                ),
                status.HTTP_404_NOT_FOUND,
            )

        if row.get("enabled") is False:
            return await self._persist_validation_result(
                user_id=user_id,
                exchange_name=exchange_name,
                credential_id=UUID(str(row["id"])),
                status_value=CredentialConnectionStatus.disabled,
                capability=capability,
                http_status=status.HTTP_409_CONFLICT,
                error_code="credential_disabled",
                message="Credential is disabled.",
                capabilities={},
            )

        try:
            capabilities = await capability_checker()
            return await self._persist_validation_result(
                user_id=user_id,
                exchange_name=exchange_name,
                credential_id=UUID(str(row["id"])),
                status_value=CredentialConnectionStatus.connected,
                capability=capability,
                http_status=status.HTTP_200_OK,
                error_code=None,
                message="Binance Testnet account balance check succeeded.",
                capabilities=capabilities,
            )
        except Exception as exc:
            return await self._persist_failure(
                user_id=user_id,
                exchange_name=exchange_name,
                credential_id=UUID(str(row["id"])),
                capability=capability,
                exc=exc,
            )

    async def _persist_failure(
        self,
        *,
        user_id: UUID,
        exchange_name: str,
        credential_id: UUID,
        capability: CredentialCapability,
        exc: Exception,
    ) -> tuple[CredentialValidationResponse, int]:
        if isinstance(exc, TimeoutError):
            status_value = CredentialConnectionStatus.timeout
            http_status = status.HTTP_504_GATEWAY_TIMEOUT
            error_code = "provider_timeout"
            message = "Provider capability check timed out."
        elif isinstance(exc, PermissionError):
            status_value = CredentialConnectionStatus.insufficient_permission
            http_status = status.HTTP_403_FORBIDDEN
            error_code = "insufficient_permission"
            message = "Credential lacks permission for this capability."
        else:
            http_status = int(getattr(exc, "status_code", status.HTTP_503_SERVICE_UNAVAILABLE))
            if http_status in (status.HTTP_400_BAD_REQUEST, status.HTTP_401_UNAUTHORIZED, status.HTTP_422_UNPROCESSABLE_CONTENT):
                status_value = CredentialConnectionStatus.invalid
                http_status = status.HTTP_400_BAD_REQUEST
                error_code = "invalid_credential"
                message = "Provider rejected the credential."
            elif http_status == status.HTTP_403_FORBIDDEN:
                status_value = CredentialConnectionStatus.insufficient_permission
                error_code = "insufficient_permission"
                message = "Credential lacks permission for this capability."
            elif http_status == status.HTTP_409_CONFLICT:
                status_value = CredentialConnectionStatus.disabled
                error_code = "credential_disabled"
                message = "Credential is disabled."
            elif http_status == status.HTTP_404_NOT_FOUND:
                status_value = CredentialConnectionStatus.unknown
                error_code = "credential_not_found"
                message = "Credential not found."
            else:
                status_value = CredentialConnectionStatus.error
                http_status = status.HTTP_503_SERVICE_UNAVAILABLE
                error_code = "provider_error"
                message = "Provider capability check failed."

        return await self._persist_validation_result(
            user_id=user_id,
            exchange_name=exchange_name,
            credential_id=credential_id,
            status_value=status_value,
            capability=capability,
            http_status=http_status,
            error_code=error_code,
            message=_safe_message(message),
            capabilities={},
        )

    async def _persist_validation_result(
        self,
        *,
        user_id: UUID,
        exchange_name: str,
        credential_id: UUID,
        status_value: CredentialConnectionStatus,
        capability: CredentialCapability,
        http_status: int,
        error_code: str | None,
        message: str | None,
        capabilities: dict,
    ) -> tuple[CredentialValidationResponse, int]:
        checked_at = _utc_now()
        await self._repo.update_validation_status(
            user_id=user_id,
            exchange_name=exchange_name,
            credential_id=credential_id,
            connection_status=status_value.value,
            capability=capability.value,
            checked_at=checked_at.isoformat(),
            error_code=error_code,
            message=message,
            capabilities=capabilities,
        )
        return (
            CredentialValidationResponse(
                exchange_name=exchange_name,
                status=status_value,
                capability=capability,
                checked_at=checked_at,
                error_code=error_code,
                message=message,
                capabilities=capabilities,
            ),
            http_status,
        )

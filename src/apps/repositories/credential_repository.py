"""Supabase access for encrypted exchange credentials (service role — RLS revoked)."""

from __future__ import annotations

import logging
from uuid import UUID

from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)


class CredentialRepository:
    """CRUD operations on the exchange credentials table."""

    TABLE = "exchange_credentials"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def get_by_user_and_exchange(
        self,
        user_id: UUID,
        exchange_name: str,
    ) -> dict | None:
        try:
            resp = (
                self._client.table(self.TABLE)
                .select("*")
                .eq("user_id", str(user_id))
                .eq("exchange_name", exchange_name)
                .maybe_single()
                .execute()
            )

            if resp is None:
                return None

            return resp.data

        except APIError:
            logger.exception(
                "Failed to fetch credential for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise

    async def list_by_user(self, user_id: UUID) -> list[dict]:
        try:
            resp = (
                self._client.table(self.TABLE)
                .select("*")
                .eq("user_id", str(user_id))
                .execute()
            )

            if resp is None or resp.data is None:
                return []

            return resp.data

        except APIError:
            logger.exception("Failed to list credentials for user_id=%s", user_id)
            raise

    async def upsert(
        self,
        user_id: UUID,
        exchange_name: str,
        encrypted_api_key: str,
        encrypted_secret_key: str,
        key_label: str | None = None,
        metadata: dict | None = None,
    ) -> dict:
        payload = {
            "user_id": str(user_id),
            "exchange_name": exchange_name,
            "encrypted_api_key": encrypted_api_key,
            "encrypted_secret_key": encrypted_secret_key,
            "key_label": key_label,
            "metadata": metadata or {},
            "enabled": True,
            "connection_status": "unknown",
            "last_checked_at": None,
            "last_error_code": None,
            "last_error_message": None,
            "capabilities": {},
            "status_updated_at": None,
        }

        try:
            resp = (
                self._client.table(self.TABLE)
                .upsert(
                    payload,
                    on_conflict="user_id,exchange_name",
                )
                .execute()
            )

            if resp is None or not resp.data:
                raise RuntimeError("Supabase returned no data after upserting credential")

            return resp.data[0]

        except APIError:
            logger.exception(
                "Failed to upsert credential for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise

    async def update_state(
        self,
        user_id: UUID,
        exchange_name: str,
        *,
        enabled: bool,
        connection_status: str,
        status_updated_at: str,
    ) -> dict | None:
        payload = {
            "enabled": enabled,
            "connection_status": connection_status,
            "status_updated_at": status_updated_at,
            "last_error_code": None if enabled else "credential_disabled",
            "last_error_message": None if enabled else "Credential is disabled.",
        }
        try:
            resp = (
                self._client.table(self.TABLE)
                .update(payload)
                .eq("user_id", str(user_id))
                .eq("exchange_name", exchange_name)
                .execute()
            )
            if resp is None or not resp.data:
                return None
            return resp.data[0]
        except APIError:
            logger.exception(
                "Failed to update credential state for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise

    async def update_validation_status(
        self,
        *,
        user_id: UUID,
        exchange_name: str,
        credential_id: UUID,
        connection_status: str,
        capability: str,
        checked_at: str,
        error_code: str | None,
        message: str | None,
        capabilities: dict,
    ) -> None:
        credential_payload = {
            "connection_status": connection_status,
            "last_checked_at": checked_at,
            "last_error_code": error_code,
            "last_error_message": message,
            "capabilities": capabilities,
            "status_updated_at": checked_at,
        }
        event_payload = {
            "credential_id": str(credential_id),
            "user_id": str(user_id),
            "exchange_name": exchange_name,
            "status": connection_status,
            "capability": capability,
            "error_code": error_code,
            "message": message,
            "capabilities": capabilities,
            "checked_at": checked_at,
        }
        try:
            (
                self._client.table(self.TABLE)
                .update(credential_payload)
                .eq("user_id", str(user_id))
                .eq("exchange_name", exchange_name)
                .execute()
            )
            self._client.table("credential_validation_events").insert(
                event_payload
            ).execute()
        except APIError:
            logger.exception(
                "Failed to persist credential validation for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise

    async def delete(self, user_id: UUID, exchange_name: str) -> bool:
        try:
            resp = (
                self._client.table(self.TABLE)
                .delete()
                .eq("user_id", str(user_id))
                .eq("exchange_name", exchange_name)
                .execute()
            )

            if resp is None or resp.data is None:
                return False

            return bool(resp.data)

        except APIError:
            logger.exception(
                "Failed to delete credential for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise

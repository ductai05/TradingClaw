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

        except APIError as exc:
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

        except APIError as exc:
            logger.exception("Failed to list credentials for user_id=%s", user_id)
            raise

    async def upsert(
        self,
        user_id: UUID,
        exchange_name: str,
        encrypted_api_key: str,
        encrypted_secret_key: str,
        key_label: str | None = None,
    ) -> dict:
        payload = {
            "user_id": str(user_id),
            "exchange_name": exchange_name,
            "encrypted_api_key": encrypted_api_key,
            "encrypted_secret_key": encrypted_secret_key,
            "key_label": key_label,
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

        except APIError as exc:
            logger.exception(
                "Failed to upsert credential for user_id=%s exchange=%s",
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

        except APIError as exc:
            logger.exception(
                "Failed to delete credential for user_id=%s exchange=%s",
                user_id,
                exchange_name,
            )
            raise
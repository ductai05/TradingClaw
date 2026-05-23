"""Supabase access for ``exchange_credentials`` (service role — RLS revoked)."""

from __future__ import annotations

from uuid import UUID

from supabase import Client


class CredentialRepository:
    """CRUD operations on the ``exchange_credentials`` table."""

    TABLE = "exchange_credentials"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def get_by_user_and_exchange(
        self, user_id: UUID, exchange_name: str
    ) -> dict | None:
        resp = (
            self._client.table(self.TABLE)
            .select("*")
            .eq("user_id", str(user_id))
            .eq("exchange_name", exchange_name)
            .maybe_single()
            .execute()
        )
        return resp.data

    async def list_by_user(self, user_id: UUID) -> list[dict]:
        resp = (
            self._client.table(self.TABLE)
            .select("*")
            .eq("user_id", str(user_id))
            .execute()
        )
        return resp.data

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
            "key_label": key_label or "",
            "metadata": metadata or {},
        }
        resp = (
            self._client.table(self.TABLE)
            .upsert(payload, on_conflict="user_id,exchange_name")
            .execute()
        )
        return resp.data[0]

    async def delete(self, user_id: UUID, exchange_name: str) -> bool:
        resp = (
            self._client.table(self.TABLE)
            .delete()
            .eq("user_id", str(user_id))
            .eq("exchange_name", exchange_name)
            .execute()
        )
        return bool(resp.data)

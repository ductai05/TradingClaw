"""Supabase access for ``user_profiles``."""

from __future__ import annotations

from uuid import UUID

from supabase import Client


class ProfileRepository:
    """CRUD operations on the ``user_profiles`` table."""

    TABLE = "user_profiles"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def get_by_user_id(self, user_id: UUID) -> dict | None:
        resp = (
            self._client.table(self.TABLE)
            .select("*")
            .eq("user_id", str(user_id))
            .maybe_single()
            .execute()
        )
        return resp.data

    async def create(self, user_id: UUID, data: dict) -> dict:
        payload = {**data, "user_id": str(user_id)}
        resp = self._client.table(self.TABLE).insert(payload).execute()
        return resp.data[0]

    async def update(self, user_id: UUID, data: dict) -> dict | None:
        # Filter out None values
        update_data = {k: v for k, v in data.items() if v is not None}
        if not update_data:
            return await self.get_by_user_id(user_id)
        resp = (
            self._client.table(self.TABLE)
            .update(update_data)
            .eq("user_id", str(user_id))
            .execute()
        )
        return resp.data[0] if resp.data else None

    async def delete(self, user_id: UUID) -> bool:
        resp = (
            self._client.table(self.TABLE)
            .delete()
            .eq("user_id", str(user_id))
            .execute()
        )
        return bool(resp.data)

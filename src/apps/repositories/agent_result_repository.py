"""Supabase access for ``agent_results``."""

from __future__ import annotations

from uuid import UUID

from supabase import Client


class AgentResultRepository:
    """Insert and query operations on the ``agent_results`` table."""

    TABLE = "agent_results"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def create(self, data: dict) -> dict:
        resp = self._client.table(self.TABLE).insert(data).execute()
        return resp.data[0]

    async def list_by_user_id(
        self, user_id: UUID, *, limit: int = 50, offset: int = 0
    ) -> list[dict]:
        resp = (
            self._client.table(self.TABLE)
            .select("*")
            .eq("user_id", str(user_id))
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        return resp.data

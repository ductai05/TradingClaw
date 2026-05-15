from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class AgentResultRepository:
    table_name = "agent_results"

    def __init__(self, client: Any) -> None:
        self._client = client

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table(self.table_name).insert(payload).execute()
        return (response_data(response) or [])[0]

    def list_by_user_id(
        self,
        user_id: str,
        asset_symbol: str | None = None,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table(self.table_name)
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(limit)
        )
        if asset_symbol:
            query = query.eq("asset_symbol", asset_symbol)
        response = query.execute()
        return response_data(response) or []

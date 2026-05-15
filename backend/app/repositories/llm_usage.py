from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class LLMUsageRepository:
    def __init__(self, client: Any) -> None:
        self._client = client

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("api_usage_logs").insert(payload).execute()
        return (response_data(response) or [])[0]

    def list_by_user(self, user_id: str) -> list[dict[str, Any]]:
        response = (
            self._client.table("api_usage_logs")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return response_data(response) or []

    def list_all(self) -> list[dict[str, Any]]:
        response = self._client.table("api_usage_logs").select("*").execute()
        return response_data(response) or []

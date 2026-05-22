from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class OrderRepository:
    def __init__(self, client: Any) -> None:
        self._client = client

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("orders").insert(payload).execute()
        return (response_data(response) or [])[0]

    def get_by_idempotency_key(self, user_id: str, key: str) -> dict[str, Any] | None:
        response = (
            self._client.table("orders")
            .select("*")
            .eq("user_id", user_id)
            .eq("idempotency_key", key)
            .limit(1)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

    def list_by_user(self, user_id: str) -> list[dict[str, Any]]:
        response = (
            self._client.table("orders")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return response_data(response) or []

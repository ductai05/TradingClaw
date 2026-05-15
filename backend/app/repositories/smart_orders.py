from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class SmartOrderRepository:
    def __init__(self, client: Any) -> None:
        self._client = client

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("smart_orders").insert(payload).execute()
        return (response_data(response) or [])[0]

    def list_by_user(self, user_id: str) -> list[dict[str, Any]]:
        response = (
            self._client.table("smart_orders")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return response_data(response) or []

    def get_for_user(self, user_id: str, order_id: str) -> dict[str, Any] | None:
        response = (
            self._client.table("smart_orders")
            .select("*")
            .eq("user_id", user_id)
            .eq("id", order_id)
            .limit(1)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

    def list_active_by_symbol(self, symbol: str) -> list[dict[str, Any]]:
        response = (
            self._client.table("smart_orders")
            .select("*")
            .eq("symbol", symbol)
            .eq("status", "active")
            .execute()
        )
        return response_data(response) or []

    def update(self, order_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("smart_orders").update(payload).eq("id", order_id).execute()
        return (response_data(response) or [])[0]


class SmartOrderEventRepository:
    def __init__(self, client: Any) -> None:
        self._client = client

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("smart_order_events").insert(payload).execute()
        return (response_data(response) or [])[0]

    def list_by_user(self, user_id: str) -> list[dict[str, Any]]:
        response = (
            self._client.table("smart_order_events")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        return response_data(response) or []

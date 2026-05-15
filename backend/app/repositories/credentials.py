from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class ExchangeCredentialRepository:
    table_name = "exchange_credentials"

    def __init__(self, client: Any) -> None:
        self._client = client

    def list_by_user_id(self, user_id: str) -> list[dict[str, Any]]:
        response = (
            self._client.table(self.table_name)
            .select("id,user_id,exchange_name,key_label,metadata,created_at,updated_at")
            .eq("user_id", user_id)
            .order("exchange_name")
            .execute()
        )
        return response_data(response) or []

    def get_by_user_and_exchange(self, user_id: str, exchange_name: str) -> dict[str, Any] | None:
        response = (
            self._client.table(self.table_name)
            .select("*")
            .eq("user_id", user_id)
            .eq("exchange_name", exchange_name)
            .limit(1)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

    def upsert(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = (
            self._client.table(self.table_name)
            .upsert(payload, on_conflict="user_id,exchange_name")
            .execute()
        )
        return (response_data(response) or [])[0]

    def delete_by_user_and_exchange(self, user_id: str, exchange_name: str) -> bool:
        response = (
            self._client.table(self.table_name)
            .delete()
            .eq("user_id", user_id)
            .eq("exchange_name", exchange_name)
            .execute()
        )
        return bool(response_data(response))

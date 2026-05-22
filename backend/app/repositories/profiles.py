from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class UserProfileRepository:
    table_name = "user_profiles"

    def __init__(self, client: Any) -> None:
        self._client = client

    def get_by_user_id(self, user_id: str) -> dict[str, Any] | None:
        response = (
            self._client.table(self.table_name)
            .select("*")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table(self.table_name).insert(payload).execute()
        return (response_data(response) or [])[0]

    def update_by_user_id(self, user_id: str, payload: dict[str, Any]) -> dict[str, Any] | None:
        response = (
            self._client.table(self.table_name)
            .update(payload)
            .eq("user_id", user_id)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

    def delete_by_user_id(self, user_id: str) -> bool:
        response = self._client.table(self.table_name).delete().eq("user_id", user_id).execute()
        return bool(response_data(response))

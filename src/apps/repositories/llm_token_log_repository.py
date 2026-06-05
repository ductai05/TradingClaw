"""Supabase repository for LLM token usage logs."""

from __future__ import annotations

from decimal import Decimal

from supabase import Client

from src.apps.schemas.llm_usage import LLMTokenLogCreate


class LLMTokenLogRepository:
    """Insert operations for the llm_token_logs table."""

    TABLE = "llm_token_logs"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def create(self, entry: LLMTokenLogCreate) -> dict:
        payload = entry.model_dump(mode="json")
        if isinstance(entry.cost, Decimal):
            payload["cost"] = format(entry.cost, "f")
        response = self._client.table(self.TABLE).insert(payload).execute()
        if response is None or not response.data:
            raise RuntimeError("Supabase returned no data after logging LLM usage")
        return response.data[0]

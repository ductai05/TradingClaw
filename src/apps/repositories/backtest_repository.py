"""Supabase access for ``backtest_results`` (arch doc §5.6)."""

from __future__ import annotations

from uuid import UUID

from supabase import Client


class BacktestRepository:
    """Insert and query operations on the ``backtest_results`` table."""

    TABLE = "backtest_results"

    # Columns needed for the run-history list (skips the heavy JSON blobs).
    SUMMARY_COLUMNS = (
        "id,symbol,interval,strategy_type,metrics,candles_evaluated,created_at"
    )

    def __init__(self, client: Client) -> None:
        self._client = client

    async def create(self, data: dict) -> dict:
        resp = self._client.table(self.TABLE).insert(data).execute()
        return resp.data[0]

    async def get_by_id(self, user_id: UUID, result_id: UUID) -> dict | None:
        resp = (
            self._client.table(self.TABLE)
            .select("*")
            .eq("user_id", str(user_id))
            .eq("id", str(result_id))
            .limit(1)
            .execute()
        )
        return resp.data[0] if resp.data else None

    async def list_by_user_id(
        self, user_id: UUID, *, limit: int = 50, offset: int = 0
    ) -> list[dict]:
        resp = (
            self._client.table(self.TABLE)
            .select(self.SUMMARY_COLUMNS)
            .eq("user_id", str(user_id))
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        return resp.data

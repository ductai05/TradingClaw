"""Service-role Supabase write access for sanitized ML result persistence.

Companion to the read-only :mod:`ml_history_repository`. Only the backend
service role may insert into these tables (see migration
``006_ml_result_persistence.sql``); rows written here are what the ML history
read endpoints — and therefore the web Report panels — surface.
"""

from __future__ import annotations

import asyncio
from typing import Any

from supabase import AsyncClient

from src.apps.dependencies.supabase import get_async_supabase_client


class MLResultWriterRepository:
    """Insert sanitized ML model-run and typed-result rows via the service role."""

    MODEL_RUNS = "ml_model_runs"
    FORECASTS = "ml_forecasts"
    SENTIMENT = "ml_sentiment_results"
    ANOMALIES = "ml_anomaly_events"

    def __init__(self, client: AsyncClient | None = None) -> None:
        self._client = client

    async def _table(self, name: str) -> Any:
        client = self._client or await get_async_supabase_client()
        return client.table(name)

    async def _insert(self, table: str, row: dict[str, Any]) -> dict[str, Any]:
        table_ref = await self._table(table)
        db_query = table_ref.insert(row)
        response = await db_query.execute()
        data = list(response.data or []) if response else []
        return data[0] if data else {}

    async def insert_model_run(self, row: dict[str, Any]) -> dict[str, Any]:
        return await self._insert(self.MODEL_RUNS, row)

    async def insert_forecast(self, row: dict[str, Any]) -> dict[str, Any]:
        return await self._insert(self.FORECASTS, row)

    async def insert_sentiment(self, row: dict[str, Any]) -> dict[str, Any]:
        return await self._insert(self.SENTIMENT, row)

    async def insert_anomaly(self, row: dict[str, Any]) -> dict[str, Any]:
        return await self._insert(self.ANOMALIES, row)

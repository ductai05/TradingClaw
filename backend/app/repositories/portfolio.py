from __future__ import annotations

from typing import Any

from app.repositories.base import response_data


class PortfolioRepository:
    def __init__(self, client: Any) -> None:
        self._client = client

    def save_balance(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("portfolio_balances").insert(payload).execute()
        return (response_data(response) or [])[0]

    def save_snapshot(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("portfolio_snapshots").insert(payload).execute()
        return (response_data(response) or [])[0]

    def save_market_snapshot(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("market_data_snapshots").insert(payload).execute()
        return (response_data(response) or [])[0]

    def latest_market_snapshot(self, provider: str, symbol: str) -> dict[str, Any] | None:
        response = (
            self._client.table("market_data_snapshots")
            .select("*")
            .eq("provider", provider)
            .eq("asset_symbol", symbol)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = response_data(response) or []
        return rows[0] if rows else None

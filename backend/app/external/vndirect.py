from __future__ import annotations

from typing import Any

import httpx


class VNDirectClient:
    def __init__(self, base_url: str, timeout_seconds: float = 10.0) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds

    async def _get(self, path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        async with httpx.AsyncClient(
            base_url=self._base_url,
            timeout=self._timeout_seconds,
            headers={"User-Agent": "TradingClaw/0.1"},
        ) as client:
            response = await client.get(path, params=params)
            response.raise_for_status()
            return response.json()

    async def get_stocks(self, query: str | None = None, limit: int = 50) -> dict[str, Any]:
        params: dict[str, Any] = {"sort": "code", "size": limit}
        if query:
            params["q"] = f"code:{query.upper()}"
        return await self._get("/v4/stocks", params)

    async def get_latest_price(self, symbol: str) -> dict[str, Any]:
        return await self._get(
            "/v4/stock_prices",
            {"sort": "date:desc", "q": f"code:{symbol.upper()}", "size": 1},
        )

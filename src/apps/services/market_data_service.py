"""Market data service — dispatches to exchange connectors (Phase 2).

The service does NOT catch connector exceptions; they propagate to the
route handlers which translate them into HTTP status codes.
"""

from __future__ import annotations

from src.apps.external.registry import ConnectorRegistry
from src.apps.schemas.market_data import Asset, OHLCV, Ticker


class MarketDataService:
    """Thin dispatcher that delegates to the correct exchange connector."""

    def __init__(self, registry: ConnectorRegistry) -> None:
        self._registry = registry

    async def get_assets(self, provider: str) -> list[Asset]:
        client = self._registry.get(provider)
        return await client.get_assets()

    async def get_ticker(self, provider: str, symbol: str) -> Ticker:
        client = self._registry.get(provider)
        return await client.get_ticker(symbol)

    async def get_ohlcv(
        self, provider: str, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]:
        client = self._registry.get(provider)
        return await client.get_ohlcv(symbol, interval=interval, limit=limit)

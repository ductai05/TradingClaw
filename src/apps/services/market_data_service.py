"""Market data service — dispatches to exchange connectors (Phase 2).

The service does NOT catch connector exceptions; they propagate to the
route handlers which translate them into HTTP status codes.
"""

from __future__ import annotations

from src.apps.external.errors import NotSupported
from src.apps.external.registry import ConnectorRegistry
from src.apps.schemas.market_data import Asset, OHLCV, Ticker


class MarketDataService:
    """Thin dispatcher that delegates to the correct exchange connector."""

    def __init__(
        self,
        registry: ConnectorRegistry,
        *,
        binance_sandbox_service=None,
    ) -> None:
        self._registry = registry
        self._binance_sandbox_service = binance_sandbox_service

    async def get_assets(self, provider: str) -> list[Asset]:
        if provider.lower() in {"binance", "vndirect"}:
            raise NotSupported(provider=provider.lower(), operation="legacy assets")
        client = self._registry.get(provider)
        return await client.get_assets()

    async def get_ticker(self, provider: str, symbol: str) -> Ticker:
        if provider.lower() in {"binance", "vndirect"}:
            raise NotSupported(provider=provider.lower(), operation="legacy ticker")
        client = self._registry.get(provider)
        return await client.get_ticker(symbol)

    async def get_ohlcv(
        self, provider: str, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]:
        if provider.lower() == "binance" and self._binance_sandbox_service is not None:
            response = await self._binance_sandbox_service.get_candles(
                symbol=symbol,
                interval=interval,
                limit=limit,
            )
            return [
                OHLCV(
                    symbol=candle.symbol,
                    provider=candle.source,
                    timestamp=candle.open_time,
                    open=candle.open,
                    high=candle.high,
                    low=candle.low,
                    close=candle.close,
                    volume=candle.volume,
                )
                for candle in response.candles
            ]
        if provider.lower() == "vndirect":
            raise NotSupported(provider="vndirect", operation="retired provider")
        client = self._registry.get(provider)
        return await client.get_ohlcv(symbol, interval=interval, limit=limit)

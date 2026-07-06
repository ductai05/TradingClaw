"""Market data service that dispatches to exchange connectors."""

from __future__ import annotations

import logging

from src.apps.external.registry import ConnectorRegistry
from datetime import datetime, timezone

from src.apps.external.errors import NotSupported

logger = logging.getLogger(__name__)
from src.apps.schemas.binance_sandbox import SUPPORTED_KLINE_INTERVALS
from src.apps.schemas.market_data import (
    Asset,
    FundingSupport,
    MarketAssetSummary,
    MarketAssetSummaryResponse,
    OHLCV,
    OrderBookResponse,
    RecentTradesResponse,
    Ticker,
    TradingRules,
)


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
        client = self._registry.get(provider)
        return await client.get_assets()

    async def get_ticker(self, provider: str, symbol: str) -> Ticker:
        client = self._registry.get(provider)
        return await client.get_ticker(symbol)

    async def get_ohlcv(
        self,
        provider: str,
        symbol: str,
        interval: str = "1h",
        limit: int = 24,
    ) -> list[OHLCV]:
        if provider.lower() == "binance" and self._binance_sandbox_service is not None:
            from src.apps.services.binance_sandbox_service import (
                SandboxProviderUnavailable,
            )

            try:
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
            except SandboxProviderUnavailable:
                # The sandbox provider (python-binance) may be unavailable — e.g. the
                # dependency is not installed in the running interpreter. Fall back to
                # the public Binance REST connector so market data keeps flowing.
                logger.warning(
                    "Sandbox OHLCV unavailable for %s %s; falling back to public "
                    "Binance REST connector.",
                    symbol,
                    interval,
                )
        client = self._registry.get(provider)
        return await client.get_ohlcv(symbol, interval=interval, limit=limit)

    async def get_asset_summaries(
        self,
        provider: str,
        *,
        symbols: list[str] | None = None,
        quote_asset: str | None = None,
        limit: int = 50,
        include_ticker: bool = True,
    ) -> MarketAssetSummaryResponse:
        client = self._registry.get(provider)
        if hasattr(client, "get_asset_summaries"):
            return await client.get_asset_summaries(
                symbols=symbols,
                quote_asset=quote_asset,
                limit=limit,
                include_ticker=include_ticker,
            )

        requested = {symbol.upper() for symbol in symbols or []}
        quote_filter = quote_asset.upper() if quote_asset else None
        assets: list[MarketAssetSummary] = []
        for asset in await client.get_assets():
            if requested and asset.symbol.upper() not in requested:
                continue
            if quote_filter and asset.quote_asset.upper() != quote_filter:
                continue
            ticker = None
            if include_ticker:
                ticker = await client.get_ticker(asset.symbol)
            assets.append(
                MarketAssetSummary(
                    symbol=asset.symbol,
                    base_asset=asset.base_asset,
                    quote_asset=asset.quote_asset,
                    provider=provider,
                    display_name=f"{asset.base_asset} / {asset.quote_asset}",
                    icon_key=asset.base_asset.lower(),
                    status="TRADING",
                    last_price=ticker.price if ticker else None,
                    change_24h_pct=ticker.change_24h_pct if ticker else None,
                    volume_24h=ticker.volume_24h if ticker else None,
                    trading_rules=TradingRules(
                        supported_intervals=list(SUPPORTED_KLINE_INTERVALS),
                        supported_order_types=["MARKET", "LIMIT"],
                    ),
                    funding=FundingSupport(),
                )
            )
            if len(assets) >= limit:
                break
        return MarketAssetSummaryResponse(
            provider=provider,
            source="binance_testnet" if provider.lower() == "binance" else provider,
            retrieved_at=datetime.now(timezone.utc),
            assets=assets,
            unavailable=[],
        )

    async def get_order_book(
        self,
        provider: str,
        symbol: str,
        *,
        limit: int = 20,
    ) -> OrderBookResponse:
        client = self._registry.get(provider)
        if not hasattr(client, "get_order_book"):
            raise NotSupported(provider=provider, operation="order_book")
        return await client.get_order_book(symbol.upper(), limit=limit)

    async def get_recent_trades(
        self,
        provider: str,
        symbol: str,
        *,
        limit: int = 50,
    ) -> RecentTradesResponse:
        client = self._registry.get(provider)
        if not hasattr(client, "get_recent_trades"):
            raise NotSupported(provider=provider, operation="recent_trades")
        return await client.get_recent_trades(symbol.upper(), limit=limit)

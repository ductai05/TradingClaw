"""Binance REST connector implementing IExchangeClient (Phase 2)."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

import httpx

from src.apps.external.errors import ProviderUnavailable, SymbolNotFound
from src.apps.schemas.binance_sandbox import SUPPORTED_KLINE_INTERVALS
from src.apps.schemas.market_data import (
    Asset,
    FundingSupport,
    MarketAssetSummary,
    MarketAssetSummaryResponse,
    OHLCV,
    OrderBookLevel,
    OrderBookResponse,
    RecentTrade,
    RecentTradesResponse,
    Ticker,
    TradingRules,
)

logger = logging.getLogger(__name__)

_MAX_RETRIES = 3
_BACKOFF_BASE = 1  # seconds


class BinanceClient:
    """Binance public REST API connector.

    Parameters
    ----------
    http_client:
        An ``httpx.AsyncClient`` instance (injected for testability).
    base_url:
        Binance REST base URL, read from ``Settings.BINANCE_BASE_URL``.
    """

    PROVIDER = "binance"

    def __init__(self, http_client: httpx.AsyncClient, base_url: str) -> None:
        self._http = http_client
        self._base = base_url.rstrip("/")
        self._source = (
            "binance_testnet"
            if "testnet.binance.vision" in self._base
            else self.PROVIDER
        )

    # ── IExchangeClient methods ──────────────────────────────────────

    async def get_assets(self) -> list[Asset]:
        """GET /api/v3/exchangeInfo → list[Asset]."""
        data = await self._request("GET", "/api/v3/exchangeInfo")
        return [
            Asset(
                symbol=s["symbol"],
                base_asset=s["baseAsset"],
                quote_asset=s["quoteAsset"],
                provider=self.PROVIDER,
            )
            for s in data.get("symbols", [])
            if s.get("status") == "TRADING"
        ]

    async def get_ticker(self, symbol: str) -> Ticker:
        """GET /api/v3/ticker/24hr?symbol=<SYMBOL> → Ticker."""
        data = await self._request(
            "GET", "/api/v3/ticker/24hr", params={"symbol": symbol}
        )
        return Ticker(
            symbol=data["symbol"],
            provider=self.PROVIDER,
            price=data["lastPrice"],
            volume_24h=data["volume"],
            change_24h_pct=data["priceChangePercent"],
            high_24h=data["highPrice"],
            low_24h=data["lowPrice"],
            timestamp=datetime.fromtimestamp(
                data["closeTime"] / 1000, tz=timezone.utc
            ),
        )

    async def get_ohlcv(
        self, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]:
        """GET /api/v3/klines → list[OHLCV]."""
        data = await self._request(
            "GET",
            "/api/v3/klines",
            params={"symbol": symbol, "interval": interval, "limit": limit},
        )
        return [
            OHLCV(
                symbol=symbol,
                provider=self.PROVIDER,
                timestamp=datetime.fromtimestamp(k[0] / 1000, tz=timezone.utc),
                open=k[1],
                high=k[2],
                low=k[3],
                close=k[4],
                volume=k[5],
            )
            for k in data
        ]

    async def get_asset_summaries(
        self,
        *,
        symbols: list[str] | None = None,
        quote_asset: str | None = None,
        limit: int = 50,
        include_ticker: bool = True,
    ) -> MarketAssetSummaryResponse:
        """Return asset metadata, trading rules, and optional ticker snapshots."""
        exchange_info = await self._request("GET", "/api/v3/exchangeInfo")
        requested = {symbol.upper() for symbol in symbols or []}
        quote_filter = quote_asset.upper() if quote_asset else None
        ticker_by_symbol: dict[str, dict] = {}
        if include_ticker:
            tickers = await self._request("GET", "/api/v3/ticker/24hr")
            ticker_by_symbol = {
                item["symbol"]: item
                for item in tickers
                if isinstance(item, dict) and "symbol" in item
            }

        assets: list[MarketAssetSummary] = []
        for item in exchange_info.get("symbols", []):
            symbol = str(item.get("symbol", "")).upper()
            if requested and symbol not in requested:
                continue
            if quote_filter and str(item.get("quoteAsset", "")).upper() != quote_filter:
                continue
            if item.get("status") != "TRADING":
                continue
            ticker = ticker_by_symbol.get(symbol, {})
            base_asset = str(item.get("baseAsset", "")).upper()
            quote = str(item.get("quoteAsset", "")).upper()
            assets.append(
                MarketAssetSummary(
                    symbol=symbol,
                    base_asset=base_asset,
                    quote_asset=quote,
                    provider=self.PROVIDER,
                    display_name=f"{base_asset} / {quote}",
                    icon_key=base_asset.lower() or None,
                    status=str(item.get("status", "TRADING")),
                    last_price=(
                        str(ticker.get("lastPrice"))
                        if ticker.get("lastPrice") is not None
                        else None
                    ),
                    change_24h_pct=(
                        str(ticker.get("priceChangePercent"))
                        if ticker.get("priceChangePercent") is not None
                        else None
                    ),
                    volume_24h=(
                        str(ticker.get("volume"))
                        if ticker.get("volume") is not None
                        else None
                    ),
                    trading_rules=self._trading_rules(item),
                    funding=FundingSupport(),
                )
            )
            if len(assets) >= limit:
                break

        return MarketAssetSummaryResponse(
            provider=self.PROVIDER,
            source=self._source,
            retrieved_at=datetime.now(timezone.utc),
            assets=assets,
            unavailable=[],
        )

    async def get_order_book(self, symbol: str, limit: int = 20) -> OrderBookResponse:
        """GET /api/v3/depth as a read-only order book snapshot."""
        data = await self._request(
            "GET",
            "/api/v3/depth",
            params={"symbol": symbol.upper(), "limit": limit},
        )
        return OrderBookResponse(
            symbol=symbol.upper(),
            provider=self.PROVIDER,
            source=self._source,
            depth=limit,
            timestamp=datetime.now(timezone.utc),
            last_update_id=str(data.get("lastUpdateId", "")),
            bids=[
                OrderBookLevel(price=str(level[0]), quantity=str(level[1]))
                for level in data.get("bids", [])
            ],
            asks=[
                OrderBookLevel(price=str(level[0]), quantity=str(level[1]))
                for level in data.get("asks", [])
            ],
        )

    async def get_recent_trades(
        self,
        symbol: str,
        limit: int = 50,
    ) -> RecentTradesResponse:
        """GET /api/v3/trades as read-only recent trades."""
        data = await self._request(
            "GET",
            "/api/v3/trades",
            params={"symbol": symbol.upper(), "limit": limit},
        )
        trades = [
            RecentTrade(
                trade_id=str(item.get("id")) if item.get("id") is not None else None,
                price=str(item.get("price", "0")),
                quantity=str(item.get("qty", "0")),
                side="unknown",
                timestamp=datetime.fromtimestamp(
                    int(item.get("time", 0)) / 1000,
                    tz=timezone.utc,
                ),
                source=self._source,
            )
            for item in data
            if isinstance(item, dict)
        ]
        return RecentTradesResponse(
            symbol=symbol.upper(),
            provider=self.PROVIDER,
            source=self._source,
            timestamp=datetime.now(timezone.utc),
            trades=trades,
        )

    def _trading_rules(self, symbol_info: dict) -> TradingRules:
        filters = {
            str(item.get("filterType")): item
            for item in symbol_info.get("filters", [])
            if isinstance(item, dict)
        }
        lot_size = filters.get("LOT_SIZE", {})
        price_filter = filters.get("PRICE_FILTER", {})
        notional = filters.get("MIN_NOTIONAL") or filters.get("NOTIONAL") or {}
        return TradingRules(
            min_quantity=lot_size.get("minQty"),
            min_notional=notional.get("minNotional"),
            step_size=lot_size.get("stepSize"),
            tick_size=price_filter.get("tickSize"),
            quote_precision=symbol_info.get("quotePrecision"),
            base_precision=symbol_info.get("baseAssetPrecision"),
            supported_intervals=list(SUPPORTED_KLINE_INTERVALS),
            supported_order_types=[
                str(value)
                for value in symbol_info.get("orderTypes", ["MARKET", "LIMIT"])
                if value in {"MARKET", "LIMIT"}
            ],
        )

    # ── HTTP helper with retry ───────────────────────────────────────

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict | None = None,
    ) -> dict | list:
        """Execute an HTTP request with exponential-backoff retry."""
        url = f"{self._base}{path}"
        last_exc: Exception | None = None

        for attempt in range(_MAX_RETRIES + 1):
            try:
                resp = await self._http.request(method, url, params=params)

                if resp.status_code == 400:
                    # Binance returns 400 for unknown symbols
                    resp.json()
                    raise SymbolNotFound(
                        symbol=params.get("symbol", "?") if params else "?",
                        provider=self.PROVIDER,
                    )

                if resp.status_code in (429, 500, 502, 503):
                    raise httpx.HTTPStatusError(
                        f"HTTP {resp.status_code}",
                        request=resp.request,
                        response=resp,
                    )

                resp.raise_for_status()
                return resp.json()

            except SymbolNotFound:
                raise
            except Exception as exc:
                last_exc = exc
                if attempt < _MAX_RETRIES:
                    delay = _BACKOFF_BASE * (2**attempt)
                    logger.warning(
                        "Binance request %s failed (attempt %d/%d), retrying in %ss: %s",
                        path, attempt + 1, _MAX_RETRIES + 1, delay, exc,
                    )
                    await asyncio.sleep(delay)

        raise ProviderUnavailable(self.PROVIDER) from last_exc

"""Binance REST connector implementing IExchangeClient (Phase 2)."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

import httpx

from src.apps.external.errors import ProviderUnavailable, SymbolNotFound
from src.apps.schemas.market_data import Asset, OHLCV, Ticker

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
                    body = resp.json()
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

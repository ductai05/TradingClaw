"""VNDirect REST connector implementing IExchangeClient (Phase 2).

VNDirect does not offer OHLCV or authenticated endpoints.
``get_ohlcv`` raises ``NotSupported``.
"""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

import httpx

from src.apps.external.errors import NotSupported, ProviderUnavailable, SymbolNotFound
from src.apps.schemas.market_data import Asset, OHLCV, Ticker

logger = logging.getLogger(__name__)

_MAX_RETRIES = 3
_BACKOFF_BASE = 1  # seconds


class VNDirectClient:
    """VNDirect public ``finfo-api`` connector.

    Parameters
    ----------
    http_client:
        An ``httpx.AsyncClient`` instance (injected for testability).
    base_url:
        VNDirect API base URL, read from ``Settings.VNDIRECT_BASE_URL``.
    """

    PROVIDER = "vndirect"

    def __init__(self, http_client: httpx.AsyncClient, base_url: str) -> None:
        self._http = http_client
        self._base = base_url.rstrip("/")

    # ── IExchangeClient methods ──────────────────────────────────────

    async def get_assets(self) -> list[Asset]:
        """GET /v4/stock_prices?sort=code:asc&size=9999&page=1 → list[Asset]."""
        data = await self._request(
            "GET",
            "/v4/stock_prices",
            params={"sort": "code:asc", "size": 9999, "page": 1},
        )
        seen: set[str] = set()
        assets: list[Asset] = []
        for item in data.get("data", []):
            code = item.get("code", "")
            if code and code not in seen:
                seen.add(code)
                assets.append(
                    Asset(
                        symbol=code,
                        base_asset=code,
                        quote_asset="VND",
                        provider=self.PROVIDER,
                    )
                )
        return assets

    async def get_ticker(self, symbol: str) -> Ticker:
        """GET /v4/stock_prices?q=code:<SYMBOL> → Ticker."""
        data = await self._request(
            "GET",
            "/v4/stock_prices",
            params={
                "sort": "date:desc",
                "size": 1,
                "q": f"code:{symbol}",
            },
        )
        rows = data.get("data", [])
        if not rows:
            raise SymbolNotFound(symbol=symbol, provider=self.PROVIDER)

        row = rows[0]
        # VNDirect date field format: "2026-05-23"
        date_str = row.get("date", "")
        try:
            ts = datetime.strptime(date_str, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except (ValueError, TypeError):
            ts = datetime.now(tz=timezone.utc)

        price = row.get("close", row.get("basicPrice", "0"))
        return Ticker(
            symbol=row.get("code", symbol),
            provider=self.PROVIDER,
            price=str(price),
            volume_24h=str(row.get("nmVolume", row.get("totalVolume", "0"))),
            change_24h_pct=str(row.get("pctChange", "0")),
            high_24h=str(row.get("high", price)),
            low_24h=str(row.get("low", price)),
            timestamp=ts,
        )

    async def get_ohlcv(
        self, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]:
        """VNDirect does not support OHLCV — always raises ``NotSupported``."""
        raise NotSupported(provider=self.PROVIDER, operation="OHLCV")

    # ── HTTP helper with retry ───────────────────────────────────────

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict | None = None,
    ) -> dict:
        """Execute an HTTP request with exponential-backoff retry."""
        url = f"{self._base}{path}"
        last_exc: Exception | None = None

        for attempt in range(_MAX_RETRIES + 1):
            try:
                resp = await self._http.request(method, url, params=params)

                if resp.status_code in (429, 500, 502, 503):
                    raise httpx.HTTPStatusError(
                        f"HTTP {resp.status_code}",
                        request=resp.request,
                        response=resp,
                    )

                if 400 <= resp.status_code < 500:
                    raise ProviderUnavailable(self.PROVIDER)

                resp.raise_for_status()
                return resp.json()

            except ProviderUnavailable:
                raise
            except Exception as exc:
                last_exc = exc
                if attempt < _MAX_RETRIES:
                    delay = _BACKOFF_BASE * (2**attempt)
                    logger.warning(
                        "VNDirect request %s failed (attempt %d/%d), retrying in %ss: %s",
                        path, attempt + 1, _MAX_RETRIES + 1, delay, exc,
                    )
                    await asyncio.sleep(delay)

        raise ProviderUnavailable(self.PROVIDER) from last_exc

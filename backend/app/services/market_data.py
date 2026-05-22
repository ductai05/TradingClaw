from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.core.config import Settings, get_settings
from app.external.binance import BinanceClient
from app.external.vndirect import VNDirectClient
from app.schemas.market_data import MarketAsset, MarketDataProvider, MarketTicker


class MarketDataService:
    def __init__(
        self,
        binance_client: BinanceClient | None = None,
        vndirect_client: VNDirectClient | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._binance_client = binance_client or BinanceClient(
            self._settings.binance_base_url,
            self._settings.request_timeout_seconds,
        )
        self._vndirect_client = vndirect_client or VNDirectClient(
            self._settings.vndirect_base_url,
            self._settings.request_timeout_seconds,
        )

    async def list_assets(
        self,
        provider: MarketDataProvider,
        query: str | None = None,
        limit: int = 50,
    ) -> list[MarketAsset]:
        safe_limit = min(max(limit, 1), 100)
        if provider == MarketDataProvider.binance:
            payload = await self._binance_client.get_exchange_info()
            return self._normalize_binance_assets(payload, query, safe_limit)
        payload = await self._vndirect_client.get_stocks(query, safe_limit)
        return self._normalize_vndirect_assets(payload, safe_limit)

    async def get_ticker(self, provider: MarketDataProvider, symbol: str) -> MarketTicker:
        normalized_symbol = symbol.strip().upper()
        try:
            if provider == MarketDataProvider.binance:
                payload = await self._binance_client.get_24hr_ticker(normalized_symbol)
                return self._normalize_binance_ticker(payload)
            payload = await self._vndirect_client.get_latest_price(normalized_symbol)
            return self._normalize_vndirect_ticker(normalized_symbol, payload)
        except Exception:
            return MarketTicker(
                provider=provider,
                symbol=normalized_symbol,
                price=None,
                fetched_at=datetime.now(timezone.utc),
                metadata={"fallback": True},
            )

    async def get_ohlcv(self, provider: MarketDataProvider, symbol: str, interval: str = "1m", limit: int = 100) -> dict[str, Any]:
        normalized_symbol = symbol.strip().upper()
        if provider != MarketDataProvider.binance:
            return {"provider": provider, "symbol": normalized_symbol, "klines": [], "fallback": True}
        try:
            return {"provider": provider, "symbol": normalized_symbol, "klines": await self._binance_client.get_klines(normalized_symbol, interval, limit)}
        except Exception:
            return {"provider": provider, "symbol": normalized_symbol, "klines": [], "fallback": True}

    def _normalize_binance_assets(
        self,
        payload: dict[str, Any],
        query: str | None,
        limit: int,
    ) -> list[MarketAsset]:
        needle = query.strip().upper() if query else None
        assets: list[MarketAsset] = []
        for item in payload.get("symbols", []):
            symbol = str(item.get("symbol", "")).upper()
            if not symbol or (needle and needle not in symbol):
                continue
            assets.append(
                MarketAsset(
                    provider=MarketDataProvider.binance,
                    symbol=symbol,
                    base_asset=item.get("baseAsset"),
                    quote_asset=item.get("quoteAsset"),
                    status=item.get("status"),
                    metadata={"permissions": item.get("permissions", [])},
                )
            )
            if len(assets) >= limit:
                break
        return assets

    def _normalize_vndirect_assets(
        self,
        payload: dict[str, Any],
        limit: int,
    ) -> list[MarketAsset]:
        assets: list[MarketAsset] = []
        for item in payload.get("data", []):
            symbol = str(item.get("code", "")).upper()
            if not symbol:
                continue
            assets.append(
                MarketAsset(
                    provider=MarketDataProvider.vndirect,
                    symbol=symbol,
                    name=item.get("companyName") or item.get("shortName"),
                    status=item.get("status"),
                    metadata={
                        "exchange": item.get("floor"),
                        "industry": item.get("industryName"),
                    },
                )
            )
            if len(assets) >= limit:
                break
        return assets

    def _normalize_binance_ticker(self, payload: dict[str, Any]) -> MarketTicker:
        return MarketTicker(
            provider=MarketDataProvider.binance,
            symbol=str(payload.get("symbol", "")).upper(),
            price=self._as_float(payload.get("lastPrice")),
            open_price=self._as_float(payload.get("openPrice")),
            high_price=self._as_float(payload.get("highPrice")),
            low_price=self._as_float(payload.get("lowPrice")),
            volume=self._as_float(payload.get("volume")),
            price_change_percent=self._as_float(payload.get("priceChangePercent")),
            fetched_at=datetime.now(timezone.utc),
        )

    def _normalize_vndirect_ticker(self, symbol: str, payload: dict[str, Any]) -> MarketTicker:
        rows = payload.get("data") or []
        item = rows[0] if rows else {}
        price = (
            item.get("close")
            or item.get("last")
            or item.get("matchPrice")
            or item.get("basicPrice")
        )
        return MarketTicker(
            provider=MarketDataProvider.vndirect,
            symbol=symbol,
            price=self._as_float(price),
            open_price=self._as_float(item.get("open")),
            high_price=self._as_float(item.get("high")),
            low_price=self._as_float(item.get("low")),
            volume=self._as_float(item.get("nmVolume") or item.get("volume")),
            price_change_percent=self._as_float(item.get("pctChange")),
            currency="VND",
            fetched_at=datetime.now(timezone.utc),
            metadata={"trading_date": item.get("date")},
        )

    @staticmethod
    def _as_float(value: Any) -> float | None:
        if value in (None, ""):
            return None
        try:
            return float(value)
        except (TypeError, ValueError):
            return None

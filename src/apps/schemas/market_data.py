"""Normalized market data response models (Phase 2).

All price/volume fields use ``str`` to preserve decimal precision
across JSON serialization.  The ``provider`` field disambiguates the
data source for multi-exchange support.
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class Asset(BaseModel):
    """A tradable instrument on an exchange."""

    symbol: str          # e.g. "BTCUSDT"
    base_asset: str      # e.g. "BTC"
    quote_asset: str     # e.g. "USDT"
    provider: str        # "binance" | "vndirect"


class Ticker(BaseModel):
    """Real-time price snapshot for a single symbol."""

    symbol: str
    provider: str
    price: str
    volume_24h: str
    change_24h_pct: str
    high_24h: str
    low_24h: str
    timestamp: datetime


class OHLCV(BaseModel):
    """Single candlestick / kline data point."""

    symbol: str
    provider: str
    timestamp: datetime
    open: str
    high: str
    low: str
    close: str
    volume: str

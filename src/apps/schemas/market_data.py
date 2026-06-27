"""Normalized market data response models (Phase 2).

All price/volume fields use ``str`` to preserve decimal precision
across JSON serialization.  The ``provider`` field disambiguates the
data source for multi-exchange support.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class Asset(BaseModel):
    """A tradable instrument on an exchange."""

    symbol: str          # e.g. "BTCUSDT"
    base_asset: str      # e.g. "BTC"
    quote_asset: str     # e.g. "USDT"
    provider: str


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


class TradingRules(BaseModel):
    """Order-form validation hints for a spot symbol."""

    min_quantity: str | None = None
    min_notional: str | None = None
    step_size: str | None = None
    tick_size: str | None = None
    quote_precision: int | None = None
    base_precision: int | None = None
    supported_intervals: list[str] = Field(default_factory=list)
    supported_order_types: list[str] = Field(default_factory=list)


class FundingSupport(BaseModel):
    """Funding state for symbols. Spot Testnet is explicitly unsupported."""

    supported: bool = False
    state: Literal["unsupported", "available", "unavailable"] = "unsupported"
    rate: str | None = None
    next_funding_time: datetime | None = None
    source: str | None = None


class MarketAssetSummary(BaseModel):
    """Asset selector row with ticker snapshot and trading rules."""

    symbol: str
    base_asset: str
    quote_asset: str
    provider: str
    display_name: str
    icon_key: str | None = None
    status: str = "TRADING"
    last_price: str | None = None
    change_24h_pct: str | None = None
    volume_24h: str | None = None
    trading_rules: TradingRules
    funding: FundingSupport = Field(default_factory=FundingSupport)


class MarketUnavailableItem(BaseModel):
    """Partial failure entry for batch market-data endpoints."""

    symbol: str
    code: str
    message: str


class MarketAssetSummaryResponse(BaseModel):
    """Batch asset summaries for the Phase D asset selector."""

    provider: str
    source: str
    retrieved_at: datetime
    assets: list[MarketAssetSummary]
    unavailable: list[MarketUnavailableItem] = Field(default_factory=list)


class OrderBookLevel(BaseModel):
    """One side of a read-only order book."""

    price: str
    quantity: str


class OrderBookResponse(BaseModel):
    """Read-only order book depth."""

    symbol: str
    provider: str
    source: str
    depth: int
    timestamp: datetime
    last_update_id: str | None = None
    bids: list[OrderBookLevel]
    asks: list[OrderBookLevel]


class RecentTrade(BaseModel):
    """One read-only recent trade row."""

    trade_id: str | None = None
    price: str
    quantity: str
    side: Literal["buy", "sell", "unknown"] = "unknown"
    timestamp: datetime
    source: str


class RecentTradesResponse(BaseModel):
    """Recent read-only trades."""

    symbol: str
    provider: str
    source: str
    timestamp: datetime
    trades: list[RecentTrade]

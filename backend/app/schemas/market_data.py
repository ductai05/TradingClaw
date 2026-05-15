from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class MarketDataProvider(str, Enum):
    binance = "binance"
    vndirect = "vndirect"


class MarketAsset(BaseModel):
    provider: MarketDataProvider
    symbol: str
    name: str | None = None
    base_asset: str | None = None
    quote_asset: str | None = None
    status: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()

    model_config = ConfigDict(extra="ignore")


class MarketTicker(BaseModel):
    provider: MarketDataProvider
    symbol: str
    price: float | None = None
    open_price: float | None = None
    high_price: float | None = None
    low_price: float | None = None
    volume: float | None = None
    price_change_percent: float | None = None
    currency: str | None = None
    fetched_at: datetime
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()

    model_config = ConfigDict(extra="ignore")

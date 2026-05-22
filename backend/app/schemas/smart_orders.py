from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SmartOrderType(str, Enum):
    price_alert = "price_alert"
    trailing_stop = "trailing_stop"
    oco = "oco"


class SmartOrderStatus(str, Enum):
    active = "active"
    triggered = "triggered"
    cancelled = "cancelled"


class SmartOrderMode(str, Enum):
    alert_only = "alert_only"
    paper = "paper"
    testnet = "testnet"
    live = "live"


class SmartOrderCreate(BaseModel):
    exchange: str = Field(default="binance", pattern="^(binance|vndirect)$")
    symbol: str = Field(..., min_length=1, max_length=30)
    order_type: SmartOrderType
    mode: SmartOrderMode = SmartOrderMode.alert_only
    side: str = Field(default="sell", pattern="^(buy|sell)$")
    quantity: float | None = Field(default=None, gt=0)
    trigger_price: float | None = Field(default=None, gt=0)
    stop_price: float | None = Field(default=None, gt=0)
    limit_price: float | None = Field(default=None, gt=0)
    trail_percent: float | None = Field(default=None, gt=0, le=100)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()


class SmartOrderResponse(SmartOrderCreate):
    id: UUID
    user_id: UUID
    status: SmartOrderStatus
    peak_price: float | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SmartOrderTick(BaseModel):
    symbol: str
    price: float = Field(..., gt=0)

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()


class SmartOrderEventResponse(BaseModel):
    id: UUID
    user_id: UUID
    smart_order_id: UUID
    event_type: str
    payload: dict[str, Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")

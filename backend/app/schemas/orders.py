from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ExecutionMode(str, Enum):
    paper = "paper"
    testnet = "testnet"
    live = "live"


class OrderCreate(BaseModel):
    exchange: str = Field(default="binance", pattern="^(binance|vndirect)$")
    symbol: str = Field(..., min_length=1, max_length=30)
    side: str = Field(..., pattern="^(buy|sell)$")
    quantity: float = Field(..., gt=0)
    mode: ExecutionMode = ExecutionMode.paper
    order_type: str = Field(default="market", pattern="^(market|limit)$")
    price: float | None = Field(default=None, gt=0)
    user_confirmed: bool = False
    trigger_price: float | None = Field(default=None, gt=0)
    current_price: float | None = Field(default=None, gt=0)
    idempotency_key: str = Field(..., min_length=8, max_length=120)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()


class OrderResponse(BaseModel):
    id: UUID
    user_id: UUID
    exchange: str
    symbol: str
    side: str
    quantity: float
    mode: ExecutionMode
    order_type: str
    price: float | None = None
    trigger_price: float | None = None
    current_price: float | None = None
    status: str
    exchange_order_id: str | None = None
    failure_reason: str | None = None
    idempotency_key: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")

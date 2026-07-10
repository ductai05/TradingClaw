"""Pydantic contracts for the Binance Testnet sandbox API."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal, InvalidOperation
from enum import Enum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

BINANCE_TESTNET_SOURCE = "binance_testnet"
SANDBOX_ACCOUNT_MODE = "sandbox"

SUPPORTED_KLINE_INTERVALS = (
    "1s",
    "1m",
    "3m",
    "5m",
    "15m",
    "30m",
    "1h",
    "2h",
    "4h",
    "6h",
    "8h",
    "12h",
    "1d",
    "3d",
    "1w",
    "1M",
)

_SYMBOL_RE = re.compile(r"^[A-Z0-9]{5,20}$")


class ApiError(BaseModel):
    """Stable machine-readable API error."""

    code: str
    message: str
    details: dict[str, Any] | None = None


def normalize_binance_symbol(value: str) -> str:
    """Normalize and validate Binance Spot-style symbols."""
    symbol = (value or "").strip().upper()
    if not _SYMBOL_RE.fullmatch(symbol):
        raise ValueError("Symbol must be an uppercase Binance Spot symbol")
    return symbol


def validate_positive_decimal(value: str | None, field_name: str) -> str | None:
    """Return a normalized decimal string if value is positive."""
    if value is None:
        return None
    raw = str(value).strip()
    try:
        parsed = Decimal(raw)
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"{field_name} must be a decimal string") from exc
    if parsed <= 0:
        raise ValueError(f"{field_name} must be positive")
    return format(parsed, "f")


class CandleQuery(BaseModel):
    """Validated query object for historical candles."""

    symbol: str
    interval: str
    start_time: datetime | None = None
    end_time: datetime | None = None
    limit: int = Field(default=20, ge=1, le=1000)

    @field_validator("symbol")
    @classmethod
    def _validate_symbol(cls, value: str) -> str:
        return normalize_binance_symbol(value)

    @field_validator("interval")
    @classmethod
    def _validate_interval(cls, value: str) -> str:
        if value not in SUPPORTED_KLINE_INTERVALS:
            raise ValueError("Unsupported Binance kline interval")
        return value

    @model_validator(mode="after")
    def _validate_range(self) -> "CandleQuery":
        if self.start_time and self.end_time and self.start_time >= self.end_time:
            raise ValueError("start_time must be before end_time")
        return self


class Candle(BaseModel):
    """Normalized candle item."""

    symbol: str
    interval: str
    open_time: datetime
    close_time: datetime
    open: str
    high: str
    low: str
    close: str
    volume: str
    trade_count: int
    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE


class CandleResponse(BaseModel):
    """Historical candle response."""

    symbol: str
    interval: str
    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE
    retrieved_at: datetime
    limit: int
    candles: list[Candle]


@dataclass(frozen=True)
class SandboxCredential:
    """Internal-only decrypted sandbox credential view."""

    user_id: UUID
    exchange_name: str
    api_key: str = field(repr=False)
    secret_key: str = field(repr=False)


class BalanceItem(BaseModel):
    """One virtual Binance Testnet asset balance."""

    asset: str
    free: str
    locked: str
    total: str
    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE
    updated_at: datetime


class BalanceResponse(BaseModel):
    """Sandbox account balance response."""

    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE
    account_mode: Literal["sandbox"] = SANDBOX_ACCOUNT_MODE
    updated_at: datetime
    balances: list[BalanceItem]


class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class SandboxOrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"


class TimeInForce(str, Enum):
    GTC = "GTC"
    IOC = "IOC"
    FOK = "FOK"


class SandboxOrderRequest(BaseModel):
    """Strict request model for sandbox Spot Market and Limit orders."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "examples": [
                {
                    "symbol": "BTCUSDT",
                    "side": "BUY",
                    "type": "MARKET",
                    "quote_order_qty": "25.00",
                    "client_order_id": "demo-market-001",
                },
                {
                    "symbol": "BTCUSDT",
                    "side": "BUY",
                    "type": "LIMIT",
                    "quantity": "0.001",
                    "price": "50000.00",
                    "time_in_force": "GTC",
                    "client_order_id": "demo-limit-001",
                },
            ]
        },
    )

    symbol: str
    side: OrderSide
    type: SandboxOrderType
    quantity: str | None = None
    quote_order_qty: str | None = None
    price: str | None = None
    time_in_force: TimeInForce | None = None
    client_order_id: str | None = Field(default=None, max_length=36)
    confirmed: bool = Field(
        default=False,
        description=(
            "Set true to override a RiskGuard behavioral alert and place the order "
            "anyway. The override is logged for the Psychology Score."
        ),
    )

    @field_validator("symbol")
    @classmethod
    def _validate_symbol(cls, value: str) -> str:
        return normalize_binance_symbol(value)

    @field_validator("quantity")
    @classmethod
    def _validate_quantity(cls, value: str | None) -> str | None:
        return validate_positive_decimal(value, "quantity")

    @field_validator("quote_order_qty")
    @classmethod
    def _validate_quote_order_qty(cls, value: str | None) -> str | None:
        return validate_positive_decimal(value, "quote_order_qty")

    @field_validator("price")
    @classmethod
    def _validate_price(cls, value: str | None) -> str | None:
        return validate_positive_decimal(value, "price")

    @field_validator("client_order_id")
    @classmethod
    def _validate_client_order_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        if not normalized:
            raise ValueError("client_order_id must not be blank")
        return normalized

    @model_validator(mode="after")
    def _validate_order_shape(self) -> "SandboxOrderRequest":
        if self.type is SandboxOrderType.MARKET:
            if bool(self.quantity) == bool(self.quote_order_qty):
                raise ValueError(
                    "Market orders require exactly one of quantity or quote_order_qty"
                )
            if self.price is not None or self.time_in_force is not None:
                raise ValueError(
                    "Market orders must not include price or time_in_force"
                )
        if self.type is SandboxOrderType.LIMIT:
            if not self.quantity or not self.price or self.time_in_force is None:
                raise ValueError(
                    "Limit orders require quantity, price, and time_in_force"
                )
            if self.quote_order_qty is not None:
                raise ValueError("Limit orders must not include quote_order_qty")
        return self


class OrderFill(BaseModel):
    """One normalized fill from Binance Testnet."""

    price: str
    qty: str
    commission: str
    commission_asset: str
    trade_id: str | None = None
    filled_at: datetime | None = None


class SandboxOrder(BaseModel):
    """Normalized sandbox order response."""

    order_id: str
    client_order_id: str
    symbol: str
    side: OrderSide
    type: SandboxOrderType
    status: str
    price: str
    orig_qty: str
    executed_qty: str
    cumulative_quote_qty: str
    fills: list[OrderFill]
    virtual_balance_impact: dict[str, Any]
    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE
    created_at: datetime


class OrderStatusEventType(str, Enum):
    submitted = "submitted"
    accepted = "accepted"
    filled = "filled"
    partially_filled = "partially_filled"
    rejected = "rejected"
    cancelled = "cancelled"
    failed = "failed"


class OrderFillRecord(BaseModel):
    """Persisted fill row safe for frontend display."""

    id: UUID
    order_id: UUID
    exchange_trade_id: str | None = None
    price: str
    quantity: str
    commission: str
    commission_asset: str | None = None
    filled_at: datetime


class OrderStatusEventRecord(BaseModel):
    """Persisted sanitized order status event."""

    id: UUID
    order_id: UUID
    event_type: OrderStatusEventType
    status: str | None = None
    error_code: str | None = None
    message: str | None = None
    created_at: datetime


class SandboxOrderRecord(BaseModel):
    """Persisted sandbox order summary."""

    id: UUID
    exchange_order_id: str | None = None
    client_order_id: str
    symbol: str
    side: OrderSide
    type: SandboxOrderType
    status: str
    source: Literal["binance_testnet"] = BINANCE_TESTNET_SOURCE
    account_mode: Literal["sandbox"] = SANDBOX_ACCOUNT_MODE
    price: str
    orig_qty: str
    executed_qty: str
    cumulative_quote_qty: str
    fills_count: int = 0
    created_at: datetime


class SandboxOrderDetail(SandboxOrderRecord):
    """Persisted sandbox order with fills and lifecycle events."""

    fills: list[OrderFillRecord] = Field(default_factory=list)
    events: list[OrderStatusEventRecord] = Field(default_factory=list)


class OrderHistoryResponse(BaseModel):
    """Paginated current-user sandbox order history."""

    orders: list[SandboxOrderRecord]
    next_cursor: str | None = None
    limit: int

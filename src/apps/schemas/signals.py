"""Contracts for AI trading signals and explanations."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


KRONOS_TOKENIZER_BASE = "Kronos-Tokenizer-base"


class SignalDirection(StrEnum):
    BUY = "BUY"
    SELL = "SELL"


class SignalStatus(StrEnum):
    ACTIVE = "ACTIVE"
    STALE = "STALE"
    RETRACTED = "RETRACTED"


class OrderType(StrEnum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"


class SHAPFactor(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    feature_name: str = Field(min_length=1)
    feature_value: str | None = None
    shap_value: Decimal
    rank: int = Field(ge=1)


class TradingSignal(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID | None = None
    asset_symbol: str = Field(min_length=1)
    timeframe: str = Field(default="1h", min_length=1)
    direction: SignalDirection
    confidence_score: Decimal = Field(ge=0, le=1)
    kronos_variant: str = KRONOS_TOKENIZER_BASE
    forecasted_at: datetime
    expires_at: datetime | None = None
    status: SignalStatus = SignalStatus.ACTIVE
    created_at: datetime
    updated_at: datetime
    factors: list[SHAPFactor] = Field(default_factory=list)

    @field_validator("asset_symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return value.strip().upper()


class SignalListResponse(BaseModel):
    items: list[TradingSignal]
    total: int


class ForecastPoint(BaseModel):
    timestamp: datetime | None = None
    current_price: Decimal = Field(gt=0)
    forecast_price: Decimal = Field(gt=0)
    confidence_score: Decimal = Field(ge=0, le=1)
    features: dict[str, Decimal | int | float | str] = Field(default_factory=dict)


class SignalExplanationResponse(BaseModel):
    signal_id: UUID
    language: str = "vi"
    explanation: str
    factors: list[SHAPFactor]
    fallback_used: bool = False


class OrderPreviewRequest(BaseModel):
    quantity: Decimal = Field(gt=0)
    order_type: OrderType = OrderType.MARKET


class OrderPreviewResponse(BaseModel):
    signal_id: UUID
    mode: str = "sandbox"
    asset_symbol: str
    direction: SignalDirection
    quantity: Decimal
    order_type: OrderType
    warning: str = "LIVE_TRADING_ENABLED=false enforced; preview is sandbox-only."
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ApiError(BaseModel):
    code: str
    message: str
    details: dict | None = None

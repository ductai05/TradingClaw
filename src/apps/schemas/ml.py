"""Frontend-safe ML gateway DTOs for Phase F0."""

from __future__ import annotations

import math
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from src.apps.schemas.binance_sandbox import (
    SUPPORTED_KLINE_INTERVALS,
    normalize_binance_symbol,
)


MLAvailabilityState = Literal["available", "degraded", "unavailable", "timeout"]
MLErrorCode = Literal[
    "unavailable",
    "timeout",
    "invalid_request",
    "model_error",
    "upstream_error",
    "ml_service_not_configured",
]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _decimal_string(value: str | int | float | Decimal, field_name: str) -> str:
    try:
        parsed = Decimal(str(value).strip())
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"{field_name} must be a decimal value") from exc
    if not parsed.is_finite():
        raise ValueError(f"{field_name} must be finite")
    return format(parsed, "f")


def _positive_decimal_string(value: str | int | float | Decimal, field_name: str) -> str:
    parsed = _decimal_string(value, field_name)
    if Decimal(parsed) <= 0:
        raise ValueError(f"{field_name} must be positive")
    return parsed


def _non_negative_decimal_string(
    value: str | int | float | Decimal,
    field_name: str,
) -> str:
    parsed = _decimal_string(value, field_name)
    if Decimal(parsed) < 0:
        raise ValueError(f"{field_name} must be non-negative")
    return parsed


class MLModelAvailability(BaseModel):
    """Sanitized availability summary for one upstream model family."""

    state: MLAvailabilityState
    model_name: str | None = None
    model_version: str | None = None
    reason: MLErrorCode | None = None
    message: str | None = None


class MLStatusResponse(BaseModel):
    """Main-backend ML gateway and upstream model status."""

    state: MLAvailabilityState
    gateway_status: MLAvailabilityState
    kronos: MLModelAvailability
    finbert: MLModelAvailability
    isolation_forest: MLModelAvailability
    checked_at: datetime = Field(default_factory=_utc_now)
    unavailable_reason: MLErrorCode | None = None
    message: str | None = None


class KronosCandle(BaseModel):
    """Validated OHLCV candle accepted by the Kronos gateway."""

    timestamp: datetime
    open: str
    high: str
    low: str
    close: str
    volume: str

    @field_validator("open", "high", "low", "close")
    @classmethod
    def _validate_price(cls, value: str | int | float | Decimal, info) -> str:
        return _positive_decimal_string(value, info.field_name)

    @field_validator("volume")
    @classmethod
    def _validate_volume(cls, value: str | int | float | Decimal) -> str:
        return _non_negative_decimal_string(value, "volume")


class KronosForecastRequest(BaseModel):
    """Safe request body for backend-mediated Kronos forecasts."""

    symbol: str
    interval: str
    horizon: int = Field(ge=1, le=96)
    candles: list[KronosCandle] = Field(min_length=1, max_length=1000)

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


class KronosForecastPoint(BaseModel):
    """One sanitized forecast candle returned to frontend clients."""

    timestamp: datetime
    open: str | None = None
    high: str | None = None
    low: str | None = None
    close: str | None = None
    volume: str | None = None


class KronosForecastResponse(BaseModel):
    """Frontend-safe Kronos forecast response."""

    state: MLAvailabilityState
    symbol: str
    interval: str
    horizon: int
    points: list[KronosForecastPoint] = Field(default_factory=list)
    confidence: str | None = None
    model_name: str | None = None
    model_version: str | None = None
    generated_at: datetime = Field(default_factory=_utc_now)
    unavailable_reason: MLErrorCode | None = None
    message: str | None = None
    advisory: Literal["not_trading_advice"] = "not_trading_advice"


class FinBertSentimentRequest(BaseModel):
    """Safe text-only request body for backend-mediated FinBERT scoring."""

    text: str = Field(min_length=1, max_length=5000)
    source_ref: str | None = Field(default=None, max_length=200)

    @field_validator("text")
    @classmethod
    def _strip_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("text must not be empty")
        return stripped


class FinBertSentimentResponse(BaseModel):
    """Frontend-safe FinBERT sentiment response without raw text echo."""

    state: MLAvailabilityState
    label: Literal["positive", "negative", "neutral", "unknown"] | None = None
    score: str | None = None
    confidence: str | None = None
    probabilities: dict[str, str] = Field(default_factory=dict)
    model_name: str | None = None
    model_version: str | None = None
    generated_at: datetime = Field(default_factory=_utc_now)
    unavailable_reason: MLErrorCode | None = None
    message: str | None = None


class IsolationForestAnomalyRequest(BaseModel):
    """Safe feature-vector request for Isolation Forest anomaly checks."""

    features: list[float] = Field(min_length=1, max_length=200)
    symbol: str | None = None
    interval: str | None = None

    @field_validator("features")
    @classmethod
    def _validate_features(cls, values: list[float]) -> list[float]:
        if not all(math.isfinite(value) for value in values):
            raise ValueError("features must be finite")
        return values

    @field_validator("symbol")
    @classmethod
    def _validate_optional_symbol(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_binance_symbol(value)

    @field_validator("interval")
    @classmethod
    def _validate_optional_interval(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if value not in SUPPORTED_KLINE_INTERVALS:
            raise ValueError("Unsupported Binance kline interval")
        return value


class IsolationForestAnomalyResponse(BaseModel):
    """Frontend-safe Isolation Forest anomaly response."""

    state: MLAvailabilityState
    symbol: str | None = None
    interval: str | None = None
    is_anomaly: bool | None = None
    anomaly_score: str | None = None
    threshold: str | None = None
    severity: Literal["low", "medium", "high", "unknown"] | None = None
    model_name: str | None = None
    model_version: str | None = None
    generated_at: datetime = Field(default_factory=_utc_now)
    unavailable_reason: MLErrorCode | None = None
    message: str | None = None

    @model_validator(mode="after")
    def _normalize_unknown_severity(self) -> "IsolationForestAnomalyResponse":
        if self.state != "available" and self.severity is None:
            self.severity = None
        return self

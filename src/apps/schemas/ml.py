"""Frontend-safe ML gateway DTOs for Phase F0."""

from __future__ import annotations

import math
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Literal
from uuid import UUID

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
MLHistoryState = Literal["available", "empty", "unavailable"]
MLVisibility = Literal["public_market", "user_private"]
MLHistoryModelFamily = Literal["kronos", "finbert", "isolation_forest"]
MLHistoryStatus = Literal[
    "success",
    "unavailable",
    "timeout",
    "invalid_request",
    "model_error",
    "upstream_error",
    "degraded",
]
MLHistoryTimeframe = Literal[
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
]
MLSentimentSourceType = Literal[
    "news_article",
    "market_update",
    "operator_seed",
    "user_private_note",
    "external_reference",
]
MLSentimentLabel = Literal["positive", "negative", "neutral", "unknown"]
MLAnomalySeverity = Literal["low", "medium", "high", "unknown"]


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


RiskFlag = Literal["fomo", "revenge", "behavioral"]


class RiskGuardEvaluateRequest(BaseModel):
    """Behavioral feature-vector-in request for the RiskGuard verdict endpoint.

    Deterministic and UI-independent so it is directly testable (Katalon/Bruno).
    The vector must follow ``src.ml.features.FEATURE_ORDER`` (9 features).
    """

    features: list[float] = Field(min_length=1, max_length=200)

    @field_validator("features")
    @classmethod
    def _validate_features(cls, values: list[float]) -> list[float]:
        if not all(math.isfinite(value) for value in values):
            raise ValueError("features must be finite")
        return values


class RiskGuardEvaluateResponse(BaseModel):
    """RiskGuard verdict for a candidate order."""

    is_anomaly: bool
    score: str | None = None
    severity: Literal["low", "medium", "high", "unknown"] = "unknown"
    flag: RiskFlag | None = None
    reasons: list[str] = Field(default_factory=list)
    degraded: bool = False


class MLHistoryBaseResponse(BaseModel):
    """Shared persisted ML history list metadata."""

    state: MLHistoryState
    source: Literal["ml_result_persistence"] = "ml_result_persistence"
    count: int = 0
    limit: int
    next_cursor: str | None = None
    unavailable_reason: Literal["persistence_unavailable"] | None = None
    message: str | None = None


class MLModelRunHistoryRecord(BaseModel):
    """Frontend-safe persisted ML model run metadata."""

    id: UUID
    visibility: MLVisibility
    model_family: MLHistoryModelFamily
    model_name: str | None = None
    model_version: str | None = None
    status: MLHistoryStatus
    latency_ms: int | None = None
    request_hash: str
    input_summary: dict[str, Any] = Field(default_factory=dict)
    output_summary: dict[str, Any] = Field(default_factory=dict)
    error_code: str | None = None
    error_message: str | None = None
    generated_at: datetime
    expires_at: datetime | None = None
    retention_policy: str | None = None
    retention_expires_at: datetime | None = None
    is_stale: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class MLModelRunHistoryResponse(MLHistoryBaseResponse):
    """Persisted ML model run history response."""

    runs: list[MLModelRunHistoryRecord] = Field(default_factory=list)


class MLForecastHistoryRecord(BaseModel):
    """Frontend-safe persisted Kronos forecast history record."""

    id: UUID
    model_run_id: UUID
    visibility: MLVisibility
    symbol: str
    timeframe: MLHistoryTimeframe
    horizon: int
    forecast_points: list[Any] = Field(default_factory=list)
    confidence_bands: Any | None = None
    source_candle_window: dict[str, Any] = Field(default_factory=dict)
    advisory: Literal["not_trading_advice"] = "not_trading_advice"
    generated_at: datetime
    expires_at: datetime
    retention_policy: str | None = None
    retention_expires_at: datetime | None = None
    is_stale: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class MLForecastHistoryResponse(MLHistoryBaseResponse):
    """Persisted Kronos forecast history response."""

    forecasts: list[MLForecastHistoryRecord] = Field(default_factory=list)


class MLSentimentHistoryRecord(BaseModel):
    """Frontend-safe persisted FinBERT sentiment history record."""

    id: UUID
    model_run_id: UUID
    visibility: MLVisibility
    symbol: str | None = None
    source_type: MLSentimentSourceType
    source_reference: str
    source_provider: str | None = None
    source_published_at: datetime | None = None
    source_url_hash: str | None = None
    sanitized_title: str | None = None
    sanitized_snippet: str | None = None
    text_hash: str
    label: MLSentimentLabel
    score: str | None = None
    confidence: str | None = None
    probabilities: dict[str, str] = Field(default_factory=dict)
    generated_at: datetime
    expires_at: datetime | None = None
    retention_policy: str | None = None
    retention_expires_at: datetime | None = None
    is_stale: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class MLSentimentHistoryResponse(MLHistoryBaseResponse):
    """Persisted FinBERT sentiment history response without raw text."""

    sentiment: list[MLSentimentHistoryRecord] = Field(default_factory=list)


class MLAnomalyHistoryRecord(BaseModel):
    """Frontend-safe persisted Isolation Forest anomaly history record."""

    id: UUID
    model_run_id: UUID
    visibility: MLVisibility
    symbol: str
    timeframe: MLHistoryTimeframe
    anomaly_score: str | None = None
    threshold: str | None = None
    is_anomaly: bool
    severity: MLAnomalySeverity
    source_feature_window: dict[str, Any] = Field(default_factory=dict)
    generated_at: datetime
    expires_at: datetime | None = None
    retention_policy: str | None = None
    retention_expires_at: datetime | None = None
    is_stale: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class MLAnomalyHistoryResponse(MLHistoryBaseResponse):
    """Persisted Isolation Forest anomaly history response."""

    anomalies: list[MLAnomalyHistoryRecord] = Field(default_factory=list)


class MLCompositeSignalRequest(BaseModel):
    symbol: str
    weight_kronos: float = Field(default=0.4, ge=0.0, le=1.0)
    weight_isolation: float = Field(default=0.3, ge=0.0, le=1.0)
    weight_finbert: float = Field(default=0.3, ge=0.0, le=1.0)
    use_llm: bool = False

    @field_validator("symbol")
    @classmethod
    def _validate_symbol(cls, value: str) -> str:
        return normalize_binance_symbol(value)


class MLCompositeSignalResponse(BaseModel):
    symbol: str
    signal: Literal["Bullish", "Bearish", "Neutral"]
    confidence: int
    kronos_output: dict[str, Any] | None = None
    isolation_forest_output: dict[str, Any] | None = None
    finbert_output: dict[str, Any] | None = None
    summary: str | None = None

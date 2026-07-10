"""Pydantic schemas for Phase 3A bot simulation APIs."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from enum import Enum
from typing import Any
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.apps.schemas.binance_sandbox import OrderSide, SandboxOrderType, TimeInForce


class SimulationType(str, Enum):
    """Supported in-memory simulation types."""

    TRAILING_STOP = "trailing_stop"
    OCO = "oco"


class SimulationStatus(str, Enum):
    """Simulation lifecycle states."""

    RUNNING = "RUNNING"
    TRIGGERED = "TRIGGERED"
    STOPPED = "STOPPED"


class OrderExecutionStatus(str, Enum):
    """Sandbox order submission lifecycle."""

    SUBMITTED = "SUBMITTED"
    FAILED = "FAILED"
    BLOCKED = "BLOCKED"


class AlertType(str, Enum):
    """Simulation alert event types."""

    TRAILING_STOP_TRIGGERED = "trailing_stop_triggered"
    TAKE_PROFIT_TRIGGERED = "take_profit_triggered"
    STOP_LOSS_TRIGGERED = "stop_loss_triggered"


class BotEvaluatorHealth(BaseModel):
    """Runtime health for the background tick evaluator."""

    running: bool
    queue_size: int
    queue_capacity: int
    active_symbols: list[str]
    processed_ticks: int
    dropped_ticks: int
    invalid_ticks: int


def _parse_decimal(value: str) -> Decimal:
    try:
        decimal_value = Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        raise ValueError("must be a decimal string") from exc
    if not decimal_value.is_finite():
        raise ValueError("must be finite")
    return decimal_value


def _validate_positive_price(value: str) -> str:
    if _parse_decimal(value) <= 0:
        raise ValueError("must be greater than 0")
    return value


class TrailingStopConfig(BaseModel):
    """Configuration for a long-position trailing stop simulation."""

    model_config = ConfigDict(extra="forbid")

    entry_price: str
    trailing_distance: str

    @field_validator("entry_price", "trailing_distance")
    @classmethod
    def _positive_decimal(cls, value: str) -> str:
        return _validate_positive_price(value)

    @model_validator(mode="after")
    def _distance_not_larger_than_entry(self) -> "TrailingStopConfig":
        if _parse_decimal(self.trailing_distance) > _parse_decimal(self.entry_price):
            raise ValueError("trailing_distance must be less than or equal to entry_price")
        return self


class OCOConfig(BaseModel):
    """Configuration for a one-cancels-other alert simulation."""

    model_config = ConfigDict(extra="forbid")

    entry_price: str
    take_profit_price: str
    stop_loss_price: str

    @field_validator("entry_price", "take_profit_price", "stop_loss_price")
    @classmethod
    def _positive_decimal(cls, value: str) -> str:
        return _validate_positive_price(value)

    @model_validator(mode="after")
    def _take_profit_above_stop_loss(self) -> "OCOConfig":
        if _parse_decimal(self.take_profit_price) <= _parse_decimal(self.stop_loss_price):
            raise ValueError("take_profit_price must be greater than stop_loss_price")
        if _parse_decimal(self.stop_loss_price) >= _parse_decimal(self.entry_price):
            raise ValueError("stop_loss_price must be less than entry_price")
        return self


class TickInput(BaseModel):
    """Single manually injected tick for Phase 3A simulation."""

    model_config = ConfigDict(extra="forbid")

    symbol: str
    price: str
    timestamp: datetime

    @field_validator("symbol")
    @classmethod
    def _symbol_not_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("symbol is required")
        return stripped

    @field_validator("price")
    @classmethod
    def _price_positive(cls, value: str) -> str:
        return _validate_positive_price(value)


class Alert(BaseModel):
    """A simulation alert emitted by the in-memory bot engine."""

    alert_id: UUID = Field(default_factory=uuid4)
    simulation_id: UUID
    alert_type: AlertType
    trigger_price: str
    tick: TickInput
    metadata: dict[str, Any] = Field(default_factory=dict)
    mode: str = "simulation"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TrailingStopState(BaseModel):
    """Runtime state for a trailing stop simulation."""

    peak_price: str
    triggered: bool = False


class OCOState(BaseModel):
    """Runtime state for an OCO simulation."""

    triggered_side: str | None = None


class SandboxExecutionIntent(BaseModel):
    """Optional sandbox order intent attached to a simulation."""

    model_config = ConfigDict(extra="forbid")

    enabled: bool = False
    side: OrderSide | None = None
    type: SandboxOrderType | None = None
    quantity: str | None = None
    quote_order_qty: str | None = None
    price: str | None = None
    time_in_force: TimeInForce | None = None

    @field_validator("quantity", "quote_order_qty", "price")
    @classmethod
    def _positive_decimal(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_positive_price(value)

    @model_validator(mode="after")
    def _valid_order_shape(self) -> "SandboxExecutionIntent":
        if not self.enabled:
            return self
        if self.side is None or self.type is None:
            raise ValueError("enabled execution requires side and type")
        if self.type is SandboxOrderType.MARKET:
            if bool(self.quantity) == bool(self.quote_order_qty):
                raise ValueError(
                    "market execution requires exactly one of quantity or quote_order_qty"
                )
            if self.price is not None or self.time_in_force is not None:
                raise ValueError("market execution must not include price or time_in_force")
        if self.type is SandboxOrderType.LIMIT:
            if not self.quantity or not self.price or self.time_in_force is None:
                raise ValueError(
                    "limit execution requires quantity, price, and time_in_force"
                )
            if self.quote_order_qty is not None:
                raise ValueError("limit execution must not include quote_order_qty")
        return self


class OrderExecution(BaseModel):
    """Sandbox order result associated with a triggered simulation."""

    status: OrderExecutionStatus
    idempotency_key: str
    sandbox_order_id: str | None = None
    client_order_id: str
    failure_code: str | None = None
    failure_message: str | None = None
    triggered_leg: str
    updated_at: datetime


RuntimeState = TrailingStopState | OCOState
SimulationConfig = TrailingStopConfig | OCOConfig


class SimulationCreate(BaseModel):
    """Create request for a bot simulation."""

    model_config = ConfigDict(extra="forbid")

    simulation_type: SimulationType
    symbol: str
    config: SimulationConfig
    execution_intent: SandboxExecutionIntent = Field(
        default_factory=SandboxExecutionIntent
    )

    @field_validator("symbol")
    @classmethod
    def _symbol_not_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("symbol is required")
        return stripped

    @model_validator(mode="before")
    @classmethod
    def _coerce_config_for_type(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        sim_type = data.get("simulation_type")
        config = data.get("config")
        if sim_type == SimulationType.TRAILING_STOP or sim_type == SimulationType.TRAILING_STOP.value:
            data["config"] = TrailingStopConfig.model_validate(config)
        elif sim_type == SimulationType.OCO or sim_type == SimulationType.OCO.value:
            data["config"] = OCOConfig.model_validate(config)
        return data


class SimulationResponse(BaseModel):
    """Full simulation response and internal store record."""

    simulation_id: UUID
    user_id: UUID
    simulation_type: SimulationType
    symbol: str
    config: SimulationConfig
    status: SimulationStatus
    runtime_state: RuntimeState
    execution_intent: SandboxExecutionIntent = Field(
        default_factory=SandboxExecutionIntent
    )
    order_execution: OrderExecution | None = None
    alerts: list[Alert] = Field(default_factory=list)
    last_tick_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class TickResponse(BaseModel):
    """Response after processing or ignoring a tick."""

    simulation_id: UUID
    status: SimulationStatus
    runtime_state: RuntimeState
    alert: Alert | None = None
    tick_processed: bool
    order_execution: OrderExecution | None = None


class StopResponse(BaseModel):
    """Response after stopping a simulation."""

    simulation_id: UUID
    status: SimulationStatus
    message: str


class MonitorStatusResponse(BaseModel):
    """Aggregated Phase 3A monitor status."""

    total_simulations: int
    by_status: dict[str, int]
    components: dict[str, str]
    timestamp: datetime


class AlertListResponse(BaseModel):
    """Recent simulation alerts for the current user."""

    alerts: list[Alert]
    total: int
    limit: int


class TutorRequest(BaseModel):
    """Request for a deterministic tutor explanation."""

    model_config = ConfigDict(extra="forbid")

    topic: str
    alert_id: UUID | None = None

    @field_validator("topic")
    @classmethod
    def _topic_not_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("topic is required")
        return stripped

    @model_validator(mode="after")
    def _alert_topic_requires_alert_id(self) -> "TutorRequest":
        if self.topic == "alert" and self.alert_id is None:
            raise ValueError("alert_id is required when topic is alert")
        return self


class TutorExplanation(BaseModel):
    """Deterministic explanation response."""

    topic: str
    explanation: str
    parameters: dict[str, Any] | None = None

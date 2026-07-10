"""Pure Phase 3A bot simulation evaluation functions."""

from __future__ import annotations

from decimal import Decimal
from uuid import UUID, uuid4

from src.apps.schemas.bot_engine import (
    Alert,
    AlertType,
    OCOConfig,
    OCOState,
    TickInput,
    TrailingStopConfig,
    TrailingStopState,
)


def _decimal(value: str) -> Decimal:
    return Decimal(str(value))


def _decimal_text(value: Decimal) -> str:
    return format(value, "f")


def evaluate_trailing_stop(
    config: TrailingStopConfig,
    state: TrailingStopState,
    tick: TickInput,
    simulation_id: UUID | None = None,
) -> tuple[TrailingStopState, Alert | None]:
    """Evaluate one tick against trailing stop state."""
    if state.triggered:
        return state, None

    current_peak = _decimal(state.peak_price)
    tick_price = _decimal(tick.price)
    peak_price = max(current_peak, tick_price)
    trailing_distance = _decimal(config.trailing_distance)
    threshold = peak_price - trailing_distance

    updated_state = TrailingStopState(
        peak_price=_decimal_text(peak_price),
        triggered=False,
    )

    if tick_price > threshold:
        return updated_state, None

    updated_state.triggered = True
    alert = Alert(
        simulation_id=simulation_id or uuid4(),
        alert_type=AlertType.TRAILING_STOP_TRIGGERED,
        trigger_price=tick.price,
        tick=tick,
        metadata={
            "entry_price": config.entry_price,
            "peak_price": _decimal_text(peak_price),
            "trailing_distance": config.trailing_distance,
            "trigger_threshold": _decimal_text(threshold),
        },
        created_at=tick.timestamp,
    )
    return updated_state, alert


def evaluate_oco(
    config: OCOConfig,
    state: OCOState,
    tick: TickInput,
    simulation_id: UUID | None = None,
) -> tuple[OCOState, Alert | None]:
    """Evaluate one tick against OCO state."""
    if state.triggered_side is not None:
        return state, None

    tick_price = _decimal(tick.price)
    alert_type: AlertType | None = None
    triggered_side: str | None = None

    if tick_price >= _decimal(config.take_profit_price):
        alert_type = AlertType.TAKE_PROFIT_TRIGGERED
        triggered_side = "take_profit"
    elif tick_price <= _decimal(config.stop_loss_price):
        alert_type = AlertType.STOP_LOSS_TRIGGERED
        triggered_side = "stop_loss"

    if alert_type is None or triggered_side is None:
        return state, None

    updated_state = OCOState(triggered_side=triggered_side)
    alert = Alert(
        simulation_id=simulation_id or uuid4(),
        alert_type=alert_type,
        trigger_price=tick.price,
        tick=tick,
        metadata={
            "entry_price": config.entry_price,
            "take_profit_price": config.take_profit_price,
            "stop_loss_price": config.stop_loss_price,
            "triggered_side": triggered_side,
        },
        created_at=tick.timestamp,
    )
    return updated_state, alert

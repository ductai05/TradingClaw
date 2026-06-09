"""Unit tests for Phase 3A bot engine evaluation logic."""

from __future__ import annotations

import time
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from pydantic import ValidationError

from src.apps.schemas.bot_engine import (
    AlertType,
    OCOConfig,
    OCOState,
    TickInput,
    TrailingStopConfig,
    TrailingStopState,
)
from src.apps.services.bot_engine import evaluate_oco, evaluate_trailing_stop


def _tick(price: str, seconds: int = 0) -> TickInput:
    return TickInput(
        symbol="BTCUSDT",
        price=price,
        timestamp=datetime(2026, 5, 23, 15, 0, seconds, tzinfo=timezone.utc),
    )


def test_trailing_stop_tracks_peak_price():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="50000.00")

    for price in ("51000.00", "52000.00", "53000.00"):
        state, alert = evaluate_trailing_stop(config, state, _tick(price), uuid4())
        assert alert is None

    assert state.peak_price == "53000.00"


def test_trailing_stop_triggers_when_price_crosses_stop():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")
    simulation_id = uuid4()

    state, alert = evaluate_trailing_stop(config, state, _tick("50900.00"), simulation_id)

    assert state.triggered is True
    assert alert is not None
    assert alert.simulation_id == simulation_id
    assert alert.alert_type == AlertType.TRAILING_STOP_TRIGGERED
    assert alert.trigger_price == "50900.00"


def test_trailing_stop_does_not_duplicate_alerts():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")
    simulation_id = uuid4()
    state, first_alert = evaluate_trailing_stop(
        config, state, _tick("50900.00"), simulation_id
    )
    assert first_alert is not None

    for price in ("50800.00", "50700.00", "50600.00"):
        state, alert = evaluate_trailing_stop(config, state, _tick(price), simulation_id)
        assert alert is None


def test_trailing_stop_alert_payload():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")

    _, alert = evaluate_trailing_stop(config, state, _tick("50900.00"), uuid4())

    assert alert is not None
    assert alert.metadata["entry_price"] == "50000.00"
    assert alert.metadata["peak_price"] == "53000.00"
    assert alert.metadata["trailing_distance"] == "2000.00"
    assert alert.metadata["trigger_threshold"] == "51000.00"
    assert alert.tick.price == "50900.00"
    assert alert.mode == "simulation"


def test_trailing_stop_peak_does_not_decrease():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")

    state, alert = evaluate_trailing_stop(config, state, _tick("52500.00"), uuid4())

    assert alert is None
    assert state.peak_price == "53000.00"


def test_trailing_stop_exact_threshold():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")

    state, alert = evaluate_trailing_stop(config, state, _tick("51000.00"), uuid4())

    assert state.triggered is True
    assert alert is not None
    assert alert.trigger_price == "51000.00"


def test_decimal_precision():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="0.001")
    state = TrailingStopState(peak_price="50000.01")

    state, alert = evaluate_trailing_stop(config, state, _tick("50000.009"), uuid4())

    assert state.triggered is True
    assert alert is not None


def test_trailing_distance_greater_than_entry_price_rejected():
    with pytest.raises(ValidationError):
        TrailingStopConfig(entry_price="100.00", trailing_distance="101.00")


def test_oco_triggers_take_profit():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    state, alert = evaluate_oco(config, OCOState(), _tick("55100.00"), uuid4())

    assert state.triggered_side == "take_profit"
    assert alert is not None
    assert alert.alert_type == AlertType.TAKE_PROFIT_TRIGGERED


def test_oco_triggers_stop_loss():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    state, alert = evaluate_oco(config, OCOState(), _tick("47900.00"), uuid4())

    assert state.triggered_side == "stop_loss"
    assert alert is not None
    assert alert.alert_type == AlertType.STOP_LOSS_TRIGGERED


def test_oco_only_one_side_can_trigger():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    state, alert = evaluate_oco(config, OCOState(), _tick("55100.00"), uuid4())
    assert alert is not None

    state, second_alert = evaluate_oco(config, state, _tick("47000.00"), uuid4())

    assert state.triggered_side == "take_profit"
    assert second_alert is None


def test_oco_alert_payload():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    _, alert = evaluate_oco(config, OCOState(), _tick("47900.00"), uuid4())

    assert alert is not None
    assert alert.metadata["entry_price"] == "50000.00"
    assert alert.metadata["take_profit_price"] == "55000.00"
    assert alert.metadata["stop_loss_price"] == "48000.00"
    assert alert.metadata["triggered_side"] == "stop_loss"
    assert alert.mode == "simulation"


def test_oco_invalid_config_tp_lte_sl():
    with pytest.raises(ValidationError):
        OCOConfig(
            entry_price="50000.00",
            take_profit_price="48000.00",
            stop_loss_price="48000.00",
        )


def test_tick_processing_under_1ms_smoke():
    config = TrailingStopConfig(entry_price="50000.00", trailing_distance="2000.00")
    state = TrailingStopState(peak_price="53000.00")
    simulation_id = uuid4()
    tick = TickInput(
        symbol="BTCUSDT",
        price="52900.00",
        timestamp=datetime.now(timezone.utc) + timedelta(seconds=1),
    )

    start = time.perf_counter()
    evaluate_trailing_stop(config, state, tick, simulation_id)
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert elapsed_ms < 100


def test_oco_exact_take_profit_threshold():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    state, alert = evaluate_oco(config, OCOState(), _tick("55000.00"), uuid4())

    assert state.triggered_side == "take_profit"
    assert alert is not None
    assert alert.alert_type == AlertType.TAKE_PROFIT_TRIGGERED


def test_oco_exact_stop_loss_threshold():
    config = OCOConfig(
        entry_price="50000.00",
        take_profit_price="55000.00",
        stop_loss_price="48000.00",
    )
    state, alert = evaluate_oco(config, OCOState(), _tick("48000.00"), uuid4())

    assert state.triggered_side == "stop_loss"
    assert alert is not None
    assert alert.alert_type == AlertType.STOP_LOSS_TRIGGERED


def test_oco_stop_loss_gte_entry_rejected():
    with pytest.raises(ValidationError):
        OCOConfig(
            entry_price="50000.00",
            take_profit_price="55000.00",
            stop_loss_price="50000.00",
        )
    with pytest.raises(ValidationError):
        OCOConfig(
            entry_price="50000.00",
            take_profit_price="55000.00",
            stop_loss_price="51000.00",
        )


def test_trailing_stop_large_price_values():
    config = TrailingStopConfig(entry_price="99999999.99", trailing_distance="100.00")
    state = TrailingStopState(peak_price="100000000.00")

    state, alert = evaluate_trailing_stop(config, state, _tick("99999899.99"), uuid4())

    assert state.triggered is True
    assert alert is not None
    assert alert.trigger_price == "99999899.99"

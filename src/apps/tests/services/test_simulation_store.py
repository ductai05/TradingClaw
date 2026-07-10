"""Unit tests for the Phase 3A in-memory simulation store."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from src.apps.schemas.bot_engine import (
    SimulationCreate,
    SimulationStatus,
    SimulationType,
    TickInput,
)
from src.apps.services.simulation_store import TerminalStateError, SimulationStore
from src.apps.tests.conftest import USER_A_ID, USER_B_ID


def _trailing_create(symbol: str = "BTCUSDT") -> SimulationCreate:
    return SimulationCreate(
        simulation_type=SimulationType.TRAILING_STOP,
        symbol=symbol,
        config={"entry_price": "50000.00", "trailing_distance": "2000.00"},
    )


def _oco_create(symbol: str = "BTCUSDT") -> SimulationCreate:
    return SimulationCreate(
        simulation_type=SimulationType.OCO,
        symbol=symbol,
        config={
            "entry_price": "50000.00",
            "take_profit_price": "55000.00",
            "stop_loss_price": "48000.00",
        },
    )


def _tick(price: str, seconds: int = 0, symbol: str = "BTCUSDT") -> TickInput:
    return TickInput(
        symbol=symbol,
        price=price,
        timestamp=datetime(2026, 5, 23, 15, 0, seconds, tzinfo=timezone.utc),
    )


def test_bot_runtime_create_status_stop():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())

    assert sim.status == SimulationStatus.RUNNING

    stopped = store.stop(USER_A_ID, sim.simulation_id)

    assert stopped.status == SimulationStatus.STOPPED
    assert store.get(USER_A_ID, sim.simulation_id).status == SimulationStatus.STOPPED


def test_get_simulation_by_user():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())

    assert store.get(USER_A_ID, sim.simulation_id) == sim
    assert store.get(USER_B_ID, sim.simulation_id) is None


def test_bot_runtime_process_mock_tick():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())

    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00"))

    assert result.tick_processed is True
    assert result.alert is None
    assert result.runtime_state.peak_price == "53000.00"


def test_cross_user_isolation():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())

    assert store.get(USER_B_ID, sim.simulation_id) is None
    assert store.list_by_user(USER_B_ID) == []


def test_list_by_user_returns_only_owned_simulations():
    store = SimulationStore()
    first = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    second = store.create(USER_A_ID, _oco_create("ETHUSDT"))
    store.create(USER_B_ID, _trailing_create("SOLUSDT"))

    simulations = store.list_by_user(USER_A_ID)

    assert [simulation.simulation_id for simulation in simulations] == [
        first.simulation_id,
        second.simulation_id,
    ]
    assert all(simulation.user_id == USER_A_ID for simulation in simulations)


def test_process_tick_terminal_state_ignored():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00"))
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("50900.00", seconds=1))

    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("47000.00", seconds=2))

    assert result.status == SimulationStatus.TRIGGERED
    assert result.tick_processed is False
    assert result.alert is None
    assert len(store.get(USER_A_ID, sim.simulation_id).alerts) == 1


def test_replayed_tick_is_ignored_by_timestamp():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())
    first = store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00", seconds=1))
    replay = store.process_tick(USER_A_ID, sim.simulation_id, _tick("53100.00", seconds=1))

    assert first.tick_processed is True
    assert replay.tick_processed is False
    assert store.get(USER_A_ID, sim.simulation_id).runtime_state.peak_price == "53000.00"


@pytest.mark.asyncio
async def test_symbol_tick_processing_preserves_user_isolation():
    store = SimulationStore()
    user_a = store.create(USER_A_ID, _trailing_create())
    user_b = store.create(USER_B_ID, _trailing_create())

    results = await store.process_symbol_tick_with_execution(
        "BTCUSDT",
        _tick("53000.00", seconds=1),
    )

    assert len(results) == 2
    assert store.get(USER_A_ID, user_a.simulation_id).runtime_state.peak_price == "53000.00"
    assert store.get(USER_B_ID, user_b.simulation_id).runtime_state.peak_price == "53000.00"
    assert store.get(USER_B_ID, user_a.simulation_id) is None


def test_stop_already_terminal():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00"))
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("50900.00", seconds=1))

    with pytest.raises(TerminalStateError):
        store.stop(USER_A_ID, sim.simulation_id)

    assert store.get(USER_A_ID, sim.simulation_id).status == SimulationStatus.TRIGGERED


def test_get_all_alerts_limit_and_order():
    store = SimulationStore()
    first = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    second = store.create(USER_A_ID, _oco_create("ETHUSDT"))
    other = store.create(USER_B_ID, _trailing_create("SOLUSDT"))

    store.process_tick(USER_A_ID, first.simulation_id, _tick("53000.00", seconds=1))
    store.process_tick(USER_A_ID, first.simulation_id, _tick("50900.00", seconds=2))
    store.process_tick(
        USER_A_ID,
        second.simulation_id,
        _tick("55100.00", seconds=3, symbol="ETHUSDT"),
    )
    store.process_tick(USER_B_ID, other.simulation_id, _tick("53000.00", seconds=4))
    store.process_tick(USER_B_ID, other.simulation_id, _tick("50900.00", seconds=5))

    alerts = store.get_all_alerts(USER_A_ID, limit=1)

    assert len(alerts) == 1
    assert alerts[0].simulation_id == second.simulation_id
    assert all(alert.simulation_id != other.simulation_id for alert in alerts)


def test_get_alert_by_id_for_user():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create())
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00"))
    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("50900.00", seconds=1))

    assert result.alert is not None
    found = store.get_alert_by_id_for_user(USER_A_ID, result.alert.alert_id)

    assert found == result.alert


def test_get_alert_by_id_for_user_cross_user_none():
    store = SimulationStore()
    sim = store.create(USER_B_ID, _trailing_create())
    store.process_tick(USER_B_ID, sim.simulation_id, _tick("53000.00"))
    result = store.process_tick(USER_B_ID, sim.simulation_id, _tick("50900.00", seconds=1))

    assert result.alert is not None
    assert store.get_alert_by_id_for_user(USER_A_ID, result.alert.alert_id) is None


def test_get_status_summary():
    store = SimulationStore()
    running = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    triggered = store.create(USER_A_ID, _oco_create("ETHUSDT"))
    stopped = store.create(USER_A_ID, _trailing_create("SOLUSDT"))
    store.process_tick(
        USER_A_ID,
        triggered.simulation_id,
        _tick("55100.00", symbol="ETHUSDT"),
    )
    store.stop(USER_A_ID, stopped.simulation_id)
    store.create(USER_B_ID, _trailing_create("DOGEUSDT"))

    summary = store.get_status_summary(USER_A_ID)

    assert summary["total_simulations"] == 3
    assert summary["by_status"]["running"] == 1
    assert summary["by_status"]["triggered"] == 1
    assert summary["by_status"]["stopped"] == 1
    assert store.get(USER_A_ID, running.simulation_id).status == SimulationStatus.RUNNING


def test_negative_price_rejected():
    with pytest.raises(ValidationError):
        TickInput(
            symbol="BTCUSDT",
            price="-1",
            timestamp=datetime.now(timezone.utc),
        )


def test_zero_price_rejected():
    with pytest.raises(ValidationError):
        TickInput(
            symbol="BTCUSDT",
            price="0",
            timestamp=datetime.now(timezone.utc),
        )


def test_oco_process_tick_terminal_state_ignored():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _oco_create())
    store.process_tick(USER_A_ID, sim.simulation_id, _tick("55100.00"))

    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("47000.00", seconds=1))

    assert result.status == SimulationStatus.TRIGGERED
    assert result.tick_processed is False
    assert result.alert is None
    assert len(store.get(USER_A_ID, sim.simulation_id).alerts) == 1


def test_process_tick_mismatched_symbol_is_ignored():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create("BTCUSDT"))

    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("55000.00", symbol="ETHUSDT"))

    assert result.tick_processed is False
    assert store.get(USER_A_ID, sim.simulation_id).runtime_state.peak_price == "50000.00"


def test_stopped_simulation_ignores_ticks():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    store.stop(USER_A_ID, sim.simulation_id)

    result = store.process_tick(USER_A_ID, sim.simulation_id, _tick("53000.00", seconds=1))

    assert result.status == SimulationStatus.STOPPED
    assert result.tick_processed is False
    assert result.alert is None
    assert store.get(USER_A_ID, sim.simulation_id).runtime_state.peak_price == "50000.00"


def test_start_stopped_simulation():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    store.stop(USER_A_ID, sim.simulation_id)
    assert store.get(USER_A_ID, sim.simulation_id).status == SimulationStatus.STOPPED

    started = store.start(USER_A_ID, sim.simulation_id)
    assert started.status == SimulationStatus.RUNNING
    assert store.get(USER_A_ID, sim.simulation_id).status == SimulationStatus.RUNNING


def test_delete_simulation():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_create("BTCUSDT"))
    assert store.get(USER_A_ID, sim.simulation_id) is not None

    store.delete(USER_A_ID, sim.simulation_id)
    assert store.get(USER_A_ID, sim.simulation_id) is None

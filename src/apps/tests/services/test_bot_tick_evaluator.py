"""Offline tests for background bot tick evaluation."""

from __future__ import annotations

import asyncio

import pytest

from src.apps.schemas.bot_engine import SimulationCreate, SimulationStatus, SimulationType
from src.apps.services.bot_tick_evaluator import BotTickEvaluator
from src.apps.services.simulation_store import SimulationStore
from src.apps.tests.conftest import USER_A_ID


class FakeWebSocketManager:
    def __init__(self) -> None:
        self.registered: set[str] = set()

    def register_backend_symbol(self, symbol: str) -> None:
        self.registered.add(symbol)

    def unregister_backend_symbol(self, symbol: str) -> None:
        self.registered.discard(symbol)


def _trailing_create() -> SimulationCreate:
    return SimulationCreate(
        simulation_type=SimulationType.TRAILING_STOP,
        symbol="BTCUSDT",
        config={"entry_price": "50000.00", "trailing_distance": "2000.00"},
    )


@pytest.mark.asyncio
async def test_background_evaluator_processes_websocket_ticks_without_rest_injection():
    store = SimulationStore()
    simulation = store.create(USER_A_ID, _trailing_create())
    ws_manager = FakeWebSocketManager()
    evaluator = BotTickEvaluator(store=store, ws_manager=ws_manager)

    evaluator.register_symbol("BTCUSDT")
    await evaluator.start()
    try:
        await evaluator.enqueue_tick(
            "BTCUSDT",
            {
                "symbol": "BTCUSDT",
                "price": "53000.00",
                "timestamp": "2026-06-01T00:00:01Z",
            },
        )
        await evaluator.enqueue_tick(
            "BTCUSDT",
            {
                "symbol": "BTCUSDT",
                "price": "50900.00",
                "timestamp": "2026-06-01T00:00:02Z",
            },
        )
        await asyncio.wait_for(evaluator._queue.join(), timeout=1)
    finally:
        await evaluator.stop()

    stored = store.get(USER_A_ID, simulation.simulation_id)
    assert stored.status == SimulationStatus.TRIGGERED
    assert len(stored.alerts) == 1
    assert evaluator.health().processed_ticks == 2


@pytest.mark.asyncio
async def test_background_evaluator_drops_invalid_ticks():
    store = SimulationStore()
    store.create(USER_A_ID, _trailing_create())
    evaluator = BotTickEvaluator(store=store, ws_manager=FakeWebSocketManager())
    evaluator.register_symbol("BTCUSDT")

    await evaluator.enqueue_tick(
        "BTCUSDT",
        {"symbol": "BTCUSDT", "price": "-1", "timestamp": "2026-06-01T00:00:01Z"},
    )

    assert evaluator.health().invalid_ticks == 1
    assert evaluator.health().queue_size == 0

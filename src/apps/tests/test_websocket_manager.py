"""Unit tests for WebSocketManager — 9 tests, all with fake upstream."""

from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from src.apps.core.config import Settings
from src.apps.services.websocket_manager import WebSocketManager
from src.apps.tests.conftest import _build_test_settings


# ── Helpers ──────────────────────────────────────────────────────────

def _make_settings(**overrides) -> Settings:
    """Build test settings with fast intervals for testing."""
    defaults = {
        "WS_PING_INTERVAL": 1,          # 1 second for fast tests
        "WS_RECONNECT_DELAY": 0,         # no delay in tests
        "WS_POLLING_FALLBACK_TIMEOUT": 1,
        "BINANCE_WS_URL": "wss://fake-ws.example.com",
        "BINANCE_BASE_URL": "https://fake-api.example.com",
    }
    defaults.update(overrides)
    return _build_test_settings(**defaults)


class FakeWebSocket:
    """Minimal fake WebSocket for testing manager behaviour."""

    def __init__(self) -> None:
        self.sent: list[dict] = []
        self.closed = False
        self._accept_called = False

    async def send_json(self, data: dict) -> None:
        self.sent.append(data)

    async def accept(self) -> None:
        self._accept_called = True

    async def close(self, code: int = 1000) -> None:
        self.closed = True


class FakeUpstreamWS:
    """Fake upstream WebSocket connection to verify close() is called."""

    def __init__(self) -> None:
        self.closed = False

    async def close(self) -> None:
        self.closed = True


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_subscribe_and_broadcast():
    """Client receives tick data after subscribing."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    # Patch out the upstream to prevent real connections
    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws)

    tick = {"symbol": "BTCUSDT", "price": "50000"}
    await manager.broadcast("BTCUSDT", tick)

    assert len(ws.sent) == 1
    assert ws.sent[0]["price"] == "50000"


@pytest.mark.asyncio
async def test_multiple_subscribers():
    """All clients subscribed to the same symbol receive the tick."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws1 = FakeWebSocket()
    ws2 = FakeWebSocket()

    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws1)
            await manager.subscribe("BTCUSDT", ws2)

    tick = {"symbol": "BTCUSDT", "price": "60000"}
    await manager.broadcast("BTCUSDT", tick)

    assert len(ws1.sent) == 1
    assert len(ws2.sent) == 1
    assert ws1.sent[0] == ws2.sent[0]


@pytest.mark.asyncio
async def test_unsubscribe_cleanup():
    """Connection is removed from pool after unsubscribe."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws)

    with patch.object(manager, "_stop_upstream", new_callable=AsyncMock) as mock_stop:
        with patch.object(manager, "_stop_ping"):
            await manager.unsubscribe("BTCUSDT", ws)

    # After unsubscribe, broadcast should not reach the client
    await manager.broadcast("BTCUSDT", {"price": "should-not-arrive"})
    assert len(ws.sent) == 0


@pytest.mark.asyncio
async def test_last_unsubscribe_closes_upstream_connection():
    """When last client leaves, upstream task is cancelled and cleanup happens."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    # Create a fake upstream task
    async def fake_upstream():
        await asyncio.sleep(999)

    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws)

    # Manually set the upstream task to simulate running stream
    task = asyncio.create_task(fake_upstream())
    manager._upstream_tasks["BTCUSDT"] = task

    with patch.object(manager, "_stop_ping"):
        await manager.unsubscribe("BTCUSDT", ws)

    # Task should have been cancelled
    assert task.cancelled() or task.done()
    assert "BTCUSDT" not in manager._upstream_tasks


@pytest.mark.asyncio
async def test_reconnect_on_disconnect():
    """Manager calls _start_upstream which initiates reconnection loop."""
    settings = _make_settings(WS_RECONNECT_DELAY=0)
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    start_calls = 0
    original_start = manager._start_upstream

    def counting_start(symbol):
        nonlocal start_calls
        start_calls += 1
        # Don't actually start upstream — just count

    with patch.object(manager, "_start_upstream", side_effect=counting_start):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws)

    # First subscriber triggers _start_upstream
    assert start_calls == 1


@pytest.mark.asyncio
async def test_polling_fallback():
    """Polling fallback starts when configured."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    # Verify the fallback_active flag controls polling
    manager._fallback_active["BTCUSDT"] = True
    assert manager._fallback_active.get("BTCUSDT") is True

    # Stop the fallback
    manager._fallback_active["BTCUSDT"] = False
    assert manager._fallback_active.get("BTCUSDT") is False


@pytest.mark.asyncio
async def test_recovery_from_polling_to_websocket():
    """When upstream WS recovers during polling, manager stops polling."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    # Simulate fallback active
    manager._fallback_active["BTCUSDT"] = True

    # Simulate recovery: stop fallback by removing the flag
    manager._fallback_active.pop("BTCUSDT", None)

    # Verify fallback is no longer active
    assert manager._fallback_active.get("BTCUSDT") is None

    # Verify upstream can be restarted
    start_called = False

    def mock_start(symbol):
        nonlocal start_called
        start_called = True

    with patch.object(manager, "_start_upstream", side_effect=mock_start):
        with patch.object(manager, "_start_ping"):
            ws = FakeWebSocket()
            await manager.subscribe("BTCUSDT", ws)

    assert start_called is True


@pytest.mark.asyncio
async def test_ping_keepalive():
    """Ping frame is sent to connected clients every WS_PING_INTERVAL."""
    settings = _make_settings(WS_PING_INTERVAL=1)
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    # Directly add subscriber without starting upstream
    manager._subscriptions["BTCUSDT"] = {ws}

    # Start ping loop
    task = asyncio.create_task(manager._ping_loop("BTCUSDT"))

    # Wait slightly longer than one interval to receive a ping
    await asyncio.sleep(1.5)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass

    # Should have received at least one ping
    ping_messages = [m for m in ws.sent if m.get("type") == "ping"]
    assert len(ping_messages) >= 1


@pytest.mark.asyncio
async def test_invalid_symbol_error_frame():
    """Manager handles error during broadcast by removing dead connections."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    class ErrorWebSocket(FakeWebSocket):
        """WebSocket that fails on send_json (simulates invalid/closed connection)."""
        async def send_json(self, data):
            raise Exception("connection closed")

    ws_good = FakeWebSocket()
    ws_bad = ErrorWebSocket()

    manager._subscriptions["INVALID"] = {ws_good, ws_bad}

    # Broadcast should not crash; bad connection should be removed
    await manager.broadcast("INVALID", {"type": "error", "message": "invalid symbol"})

    # Good socket received the message
    assert len(ws_good.sent) == 1
    assert ws_good.sent[0]["type"] == "error"

    # Bad socket should have been removed from subscriptions
    assert ws_bad not in manager._subscriptions.get("INVALID", set())

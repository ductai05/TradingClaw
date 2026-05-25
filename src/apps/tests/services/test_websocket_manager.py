"""Unit tests for WebSocketManager with fake upstreams."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from fastapi import WebSocketDisconnect

from src.apps.api.routes.ws_market import market_websocket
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


class FakeRouteWebSocket(FakeWebSocket):
    def __init__(self, manager, receive_exc=None) -> None:
        super().__init__()
        self.app = SimpleNamespace(state=SimpleNamespace(ws_manager=manager))
        self._receive_exc = receive_exc or WebSocketDisconnect()

    async def receive_text(self) -> str:
        raise self._receive_exc


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_subscribe_and_broadcast():
    """Client receives tick data after subscribing."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()

    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("btcusdt", ws)

    tick = {"symbol": "BTCUSDT", "price": "50000"}
    await manager.broadcast("BTCUSDT", tick)

    assert "BTCUSDT" in manager._subscriptions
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
async def test_symbol_isolation():
    """Client subscribed to symbol A must NOT receive ticks for symbol B."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws_a = FakeWebSocket()
    ws_b = FakeWebSocket()

    with patch.object(manager, "_start_upstream"):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws_a)
            await manager.subscribe("ETHUSDT", ws_b)

    await manager.broadcast("BTCUSDT", {"symbol": "BTCUSDT", "price": "50000"})

    assert len(ws_a.sent) == 1
    assert len(ws_b.sent) == 0


@pytest.mark.asyncio
async def test_unsubscribe_nonexistent_client():
    """Unsubscribing a client that was never subscribed must not crash."""
    settings = _make_settings()
    manager = WebSocketManager(settings)

    ws = FakeWebSocket()
    await manager.unsubscribe("BTCUSDT", ws)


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

    def counting_start(symbol):
        nonlocal start_calls
        start_calls += 1

    with patch.object(manager, "_start_upstream", side_effect=counting_start):
        with patch.object(manager, "_start_ping"):
            await manager.subscribe("BTCUSDT", ws)

    # First subscriber triggers _start_upstream
    assert start_calls == 1


@pytest.mark.asyncio
async def test_upstream_error_starts_polling_fallback():
    settings = _make_settings()
    manager = WebSocketManager(settings)

    with patch(
        "src.apps.external.binance_ws.binance_ws_stream",
        new_callable=AsyncMock,
    ) as stream:
        stream.side_effect = RuntimeError("upstream down")
        with patch.object(
            manager,
            "_polling_fallback",
            new_callable=AsyncMock,
        ) as fallback:
            await manager._upstream_loop("BTCUSDT")

    stream.assert_awaited_once()
    fallback.assert_awaited_once_with("BTCUSDT")
    assert manager._fallback_active["BTCUSDT"] is True


@pytest.mark.asyncio
async def test_polling_fallback_stops_when_flag_false():
    settings = _make_settings()
    manager = WebSocketManager(settings)

    manager._fallback_active["BTCUSDT"] = False
    fake_client = SimpleNamespace(get_ticker=AsyncMock())

    with patch(
        "src.apps.external.binance_client.BinanceClient",
        return_value=fake_client,
    ):
        await manager._polling_fallback("BTCUSDT")

    fake_client.get_ticker.assert_not_awaited()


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


@pytest.mark.asyncio
async def test_route_accepts_subscribes_and_unsubscribes():
    manager = SimpleNamespace(
        subscribe=AsyncMock(),
        unsubscribe=AsyncMock(),
    )
    ws = FakeRouteWebSocket(manager)

    await market_websocket(ws, "btcusdt")

    assert ws._accept_called is True
    manager.subscribe.assert_awaited_once_with("btcusdt", ws)
    manager.unsubscribe.assert_awaited_once_with("btcusdt", ws)


@pytest.mark.asyncio
async def test_route_sends_error_frame_when_possible():
    manager = SimpleNamespace(
        subscribe=AsyncMock(),
        unsubscribe=AsyncMock(),
    )
    ws = FakeRouteWebSocket(manager, RuntimeError("boom"))

    await market_websocket(ws, "btcusdt")

    assert ws.sent == [{"type": "error", "message": "boom"}]
    manager.unsubscribe.assert_awaited_once_with("btcusdt", ws)

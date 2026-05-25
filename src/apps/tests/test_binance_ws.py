"""Unit tests for Binance WebSocket client."""

from __future__ import annotations

import asyncio
import json
from unittest.mock import patch

import pytest
import websockets

from src.apps.external.binance_ws import binance_ws_stream, _normalize


# ── Tests for _normalize ─────────────────────────────────────────────

def test_normalize():
    data = {
        "e": "24hrTicker",
        "E": 1716422400000,
        "s": "BTCUSDT",
        "c": "67890.12",
        "v": "12345.67",
        "P": "2.45",
        "h": "68000.00",
        "l": "66000.00",
    }
    tick = _normalize(data, "BTCUSDT")
    assert tick.symbol == "BTCUSDT"
    assert tick.price == "67890.12"
    assert tick.volume_24h == "12345.67"
    assert tick.change_24h_pct == "2.45"
    assert tick.high_24h == "68000.00"
    assert tick.low_24h == "66000.00"
    assert tick.provider == "binance"
    assert tick.timestamp.timestamp() == 1716422400.0


def test_normalize_defaults():
    """Missing fields should fallback to string defaults."""
    tick = _normalize({}, "BTCUSDT")
    assert tick.symbol == "BTCUSDT"
    assert tick.price == "0"
    assert tick.volume_24h == "0"
    assert tick.change_24h_pct == "0"


# ── Tests for binance_ws_stream ──────────────────────────────────────

class MockWebSocket:
    def __init__(self, messages):
        self.messages = messages

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        pass

    async def __aiter__(self):
        for msg in self.messages:
            if isinstance(msg, BaseException):
                raise msg
            yield msg


@pytest.mark.asyncio
async def test_binance_ws_stream_success():
    """Stream connects, receives messages, invokes callback, and handles cancellation."""
    messages = [
        json.dumps({"s": "BTCUSDT", "c": "50000"}),
        json.dumps({"s": "BTCUSDT", "c": "50001"}),
        asyncio.CancelledError(),
    ]
    
    ticks_received = []
    
    async def on_tick(tick):
        ticks_received.append(tick)

    with patch("websockets.connect", return_value=MockWebSocket(messages)) as mock_conn:
        try:
            await binance_ws_stream(
                "BTCUSDT",
                "wss://fake",
                on_tick=on_tick,
                reconnect_delay=0
            )
        except asyncio.CancelledError:
            pass

    mock_conn.assert_called_once_with("wss://fake/ws/btcusdt@ticker")
    assert len(ticks_received) == 2
    assert ticks_received[0].price == "50000"
    assert ticks_received[1].price == "50001"


@pytest.mark.asyncio
async def test_binance_ws_stream_reconnects_on_disconnect():
    """Stream reconnects when a connection exception occurs."""
    conn1 = MockWebSocket([ConnectionError("dropped")])
    conn2 = MockWebSocket([json.dumps({"c": "60000"}), asyncio.CancelledError()])

    side_effects = [conn1, conn2]

    def mock_connect(*args, **kwargs):
        return side_effects.pop(0)

    ticks_received = []
    async def on_tick(tick):
        ticks_received.append(tick)

    with patch("websockets.connect", side_effect=mock_connect):
        try:
            await binance_ws_stream(
                "BTCUSDT",
                "wss://fake",
                on_tick=on_tick,
                reconnect_delay=0
            )
        except asyncio.CancelledError:
            pass
            
    assert len(ticks_received) == 1
    assert ticks_received[0].price == "60000"

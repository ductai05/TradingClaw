"""Tests for websocket market routes."""

import pytest
from fastapi.testclient import TestClient

from src.apps.tests.conftest import FakeWebSocketManager


class SpyWebSocketManager(FakeWebSocketManager):
    def __init__(self):
        self.subscribed = []
        self.unsubscribed = []
        
    async def subscribe(self, symbols, websocket):
        self.subscribed.append(symbols)
        
    async def unsubscribe(self, symbols, websocket):
        self.unsubscribed.append(symbols)


def test_market_websocket(test_app):
    spy_manager = SpyWebSocketManager()
    test_app.state.ws_manager = spy_manager
    client = TestClient(test_app)
    
    with client.websocket_connect("/ws/market/BTCUSDT") as websocket:
        websocket.send_text("ping")
        
    assert "BTCUSDT" in spy_manager.subscribed
    assert "BTCUSDT" in spy_manager.unsubscribed

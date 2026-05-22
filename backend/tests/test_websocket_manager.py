from __future__ import annotations

import asyncio

from app.api.routes.websocket import MarketWebSocketManager


class FakeWebSocket:
    def __init__(self) -> None:
        self.accepted = False

    async def accept(self) -> None:
        self.accepted = True


def test_websocket_manager_connects_and_disconnects_cleanly() -> None:
    async def scenario() -> tuple[bool, dict]:
        manager = MarketWebSocketManager()
        websocket = FakeWebSocket()
        await manager.connect("BTCUSDT", websocket)
        await manager.disconnect("BTCUSDT", websocket)
        return websocket.accepted, manager._connections

    accepted, connections = asyncio.run(scenario())

    assert accepted is True
    assert connections == {}

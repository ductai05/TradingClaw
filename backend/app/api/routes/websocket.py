from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.config import get_settings
from app.services.market_data import MarketDataService
from app.schemas.market_data import MarketDataProvider


router = APIRouter(tags=["websocket"])


class MarketWebSocketManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = {}
        self._locks: dict[str, asyncio.Lock] = {}

    async def connect(self, symbol: str, websocket: WebSocket) -> None:
        await websocket.accept()
        lock = self._locks.setdefault(symbol, asyncio.Lock())
        async with lock:
            self._connections.setdefault(symbol, set()).add(websocket)

    async def disconnect(self, symbol: str, websocket: WebSocket) -> None:
        lock = self._locks.setdefault(symbol, asyncio.Lock())
        async with lock:
            self._connections.get(symbol, set()).discard(websocket)
            if not self._connections.get(symbol):
                self._connections.pop(symbol, None)


manager = MarketWebSocketManager()


@router.websocket("/ws/market/{symbol}")
async def market_websocket(websocket: WebSocket, symbol: str) -> None:
    normalized = symbol.strip().upper()
    service = MarketDataService(settings=get_settings())
    await manager.connect(normalized, websocket)
    try:
        reconnect_attempts = 0
        while True:
            try:
                ticker = await service.get_ticker(MarketDataProvider.binance, normalized)
                klines = await service.get_ohlcv(MarketDataProvider.binance, normalized, "1m", 2)
                reconnect_attempts = 0
            except Exception:
                reconnect_attempts += 1
                await asyncio.sleep(5)
                ticker = await service.get_ticker(MarketDataProvider.binance, normalized)
                klines = {"provider": "binance", "symbol": normalized, "klines": [], "fallback": True}
            await websocket.send_json(
                {
                    "type": "market_tick",
                    "symbol": normalized,
                    "ticker": ticker.model_dump(mode="json"),
                    "kline": klines,
                    "reconnect_attempts": reconnect_attempts,
                    "fallback": ticker.metadata.get("fallback") or klines.get("fallback", False),
                    "sent_at": datetime.now(timezone.utc).isoformat(),
                }
            )
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        await manager.disconnect(normalized, websocket)
    except Exception:
        await manager.disconnect(normalized, websocket)
        raise

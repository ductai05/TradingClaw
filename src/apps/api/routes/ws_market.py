"""WebSocket market data route (Phase 2).

Exposes ``WS /ws/market/{symbol}`` — a public endpoint that streams
normalized tick payloads to connected clients.
"""

from __future__ import annotations

import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from src.apps.services.websocket_manager import WebSocketManager

logger = logging.getLogger(__name__)

router = APIRouter()


@router.websocket("/ws/market/{symbol}")
async def market_websocket(websocket: WebSocket, symbol: str) -> None:
    """Accept a WebSocket connection and stream ticks for *symbol*."""
    manager: WebSocketManager = websocket.app.state.ws_manager

    await websocket.accept()

    try:
        await manager.subscribe(symbol, websocket)
        # Keep connection alive — wait for client messages or disconnect
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.warning("WS error for %s: %s", symbol, exc)
        try:
            await websocket.send_json({"type": "error", "message": str(exc)})
        except Exception:
            pass
    finally:
        await manager.unsubscribe(symbol, websocket)

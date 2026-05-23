"""In-memory WebSocket connection manager (Phase 2).

Manages client subscriptions per symbol, upstream Binance WS streams,
keepalive pings, automatic reconnection, and polling fallback.
"""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect
from starlette.websockets import WebSocketState

from src.apps.core.config import Settings
from src.apps.schemas.market_data import Ticker

logger = logging.getLogger(__name__)


class WebSocketManager:
    """Singleton managing client WebSocket connections and upstream data streams."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._subscriptions: dict[str, set[WebSocket]] = {}
        self._upstream_tasks: dict[str, asyncio.Task] = {}
        self._fallback_active: dict[str, bool] = {}
        self._ping_tasks: dict[str, asyncio.Task] = {}

    # ── Public API ───────────────────────────────────────────────────

    async def subscribe(self, symbol: str, ws: WebSocket) -> None:
        """Register *ws* for *symbol* and start upstream if first subscriber."""
        key = symbol.upper()
        if key not in self._subscriptions:
            self._subscriptions[key] = set()

        self._subscriptions[key].add(ws)
        logger.info("WS subscribe: %s (total=%d)", key, len(self._subscriptions[key]))

        # Start upstream on first subscriber
        if len(self._subscriptions[key]) == 1:
            self._start_upstream(key)
            self._start_ping(key)

    async def unsubscribe(self, symbol: str, ws: WebSocket) -> None:
        """Remove *ws* from *symbol* and stop upstream if last subscriber."""
        key = symbol.upper()
        subs = self._subscriptions.get(key)
        if subs:
            subs.discard(ws)
            if not subs:
                logger.info("WS unsubscribe: last client for %s, stopping upstream", key)
                del self._subscriptions[key]
                await self._stop_upstream(key)
                self._stop_ping(key)

    async def broadcast(self, symbol: str, data: dict[str, Any]) -> None:
        """Send *data* to all WebSocket clients subscribed to *symbol*."""
        key = symbol.upper()
        subs = self._subscriptions.get(key, set()).copy()
        dead: list[WebSocket] = []
        for ws in subs:
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        # Clean up dead connections
        for ws in dead:
            self._subscriptions.get(key, set()).discard(ws)

    # ── Upstream management ──────────────────────────────────────────

    def _start_upstream(self, symbol: str) -> None:
        """Launch an asyncio task that streams from Binance WS."""
        if symbol in self._upstream_tasks:
            return
        task = asyncio.create_task(self._upstream_loop(symbol))
        self._upstream_tasks[symbol] = task

    async def _stop_upstream(self, symbol: str) -> None:
        """Cancel the upstream task and clean up."""
        task = self._upstream_tasks.pop(symbol, None)
        if task and not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        self._fallback_active.pop(symbol, None)

    async def _upstream_loop(self, symbol: str) -> None:
        """Run the upstream Binance WS stream with reconnection + fallback."""
        from src.apps.external.binance_ws import binance_ws_stream

        ws_url = self._settings.BINANCE_WS_URL
        reconnect_delay = self._settings.WS_RECONNECT_DELAY
        fallback_timeout = self._settings.WS_POLLING_FALLBACK_TIMEOUT

        try:
            # Try WebSocket streaming with fallback
            await asyncio.wait_for(
                binance_ws_stream(
                    symbol,
                    ws_url,
                    on_tick=lambda tick: self.broadcast(symbol, tick.model_dump(mode="json")),
                    reconnect_delay=reconnect_delay,
                ),
                timeout=None,  # runs forever until cancelled
            )
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.error("Upstream loop error for %s: %s, starting fallback", symbol, exc)
            self._fallback_active[symbol] = True
            await self._polling_fallback(symbol)

    async def _polling_fallback(self, symbol: str) -> None:
        """Poll the REST ticker endpoint as a degraded fallback."""
        logger.info("WS fallback: polling REST ticker for %s", symbol)
        from src.apps.external.binance_client import BinanceClient
        import httpx

        async with httpx.AsyncClient() as http:
            client = BinanceClient(http, self._settings.BINANCE_BASE_URL)
            while self._fallback_active.get(symbol, False):
                try:
                    ticker = await client.get_ticker(symbol)
                    await self.broadcast(symbol, ticker.model_dump(mode="json"))
                except Exception as exc:
                    logger.warning("Polling fallback error for %s: %s", symbol, exc)
                await asyncio.sleep(self._settings.WS_RECONNECT_DELAY)

    # ── Ping keepalive ───────────────────────────────────────────────

    def _start_ping(self, symbol: str) -> None:
        """Start periodic ping for subscribers of *symbol*."""
        if symbol in self._ping_tasks:
            return
        task = asyncio.create_task(self._ping_loop(symbol))
        self._ping_tasks[symbol] = task

    def _stop_ping(self, symbol: str) -> None:
        """Stop periodic ping for *symbol*."""
        task = self._ping_tasks.pop(symbol, None)
        if task and not task.done():
            task.cancel()

    async def _ping_loop(self, symbol: str) -> None:
        """Send ping frames to all subscribers every WS_PING_INTERVAL seconds."""
        interval = self._settings.WS_PING_INTERVAL
        try:
            while True:
                await asyncio.sleep(interval)
                subs = self._subscriptions.get(symbol, set()).copy()
                for ws in subs:
                    try:
                        await ws.send_json({"type": "ping"})
                    except Exception:
                        pass
        except asyncio.CancelledError:
            pass

"""In-memory WebSocket connection manager."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import WebSocket

from src.apps.core.config import Settings

logger = logging.getLogger(__name__)

TickListener = Callable[[str, dict[str, object]], Awaitable[None]]


class WebSocketManager:
    """Manage client streams, upstream symbol streams, and backend listeners."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._subscriptions: dict[str, set[WebSocket]] = {}
        self._backend_symbols: set[str] = set()
        self._upstream_tasks: dict[str, asyncio.Task] = {}
        self._fallback_active: dict[str, bool] = {}
        self._ping_tasks: dict[str, asyncio.Task] = {}
        self._tick_listeners: set[TickListener] = set()

    async def subscribe(self, symbol: str, ws: WebSocket) -> None:
        """Register *ws* for *symbol* and start upstream if needed."""
        key = symbol.upper()
        self._subscriptions.setdefault(key, set()).add(ws)
        logger.info("WS subscribe: %s (total=%d)", key, len(self._subscriptions[key]))
        self._start_upstream(key)
        self._start_ping(key)

    async def unsubscribe(self, symbol: str, ws: WebSocket) -> None:
        """Remove *ws* from *symbol* and stop upstream if no consumer remains."""
        key = symbol.upper()
        subs = self._subscriptions.get(key)
        if subs:
            subs.discard(ws)
            if not subs:
                logger.info("WS unsubscribe: last client for %s", key)
                del self._subscriptions[key]
                self._stop_ping(key)
        await self._stop_upstream_if_unused(key)

    def add_tick_listener(self, listener: TickListener) -> None:
        """Register a backend listener for normalized ticks."""
        self._tick_listeners.add(listener)

    def remove_tick_listener(self, listener: TickListener) -> None:
        """Unregister a backend tick listener."""
        self._tick_listeners.discard(listener)

    def register_backend_symbol(self, symbol: str) -> None:
        """Keep an upstream stream active for a backend consumer."""
        key = symbol.upper()
        self._backend_symbols.add(key)
        self._start_upstream(key)

    def unregister_backend_symbol(self, symbol: str) -> None:
        """Remove a backend symbol consumer."""
        key = symbol.upper()
        self._backend_symbols.discard(key)
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            return
        loop.create_task(self._stop_upstream_if_unused(key))

    async def broadcast(self, symbol: str, data: dict[str, Any]) -> None:
        """Send *data* to clients and notify backend listeners."""
        key = symbol.upper()
        subs = self._subscriptions.get(key, set()).copy()
        dead: list[WebSocket] = []
        for ws in subs:
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self._subscriptions.get(key, set()).discard(ws)
        await self._notify_tick_listeners(key, data)

    async def _notify_tick_listeners(self, symbol: str, data: dict[str, Any]) -> None:
        for listener in list(self._tick_listeners):
            try:
                await listener(symbol, data)
            except Exception:
                logger.exception("Tick listener failed for symbol=%s", symbol)

    def _ensure_upstream(self, symbol: str) -> None:
        if symbol in self._upstream_tasks:
            return
        self._upstream_tasks[symbol] = asyncio.create_task(self._upstream_loop(symbol))

    def _start_upstream(self, symbol: str) -> None:
        """Compatibility wrapper used by existing tests."""
        self._ensure_upstream(symbol.upper())

    async def _stop_upstream_if_unused(self, symbol: str) -> None:
        key = symbol.upper()
        if self._subscriptions.get(key) or key in self._backend_symbols:
            return
        await self._stop_upstream(key)

    async def _stop_upstream(self, symbol: str) -> None:
        """Cancel the upstream task and clean up."""
        key = symbol.upper()
        task = self._upstream_tasks.pop(key, None)
        if task and not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        self._fallback_active.pop(key, None)

    async def _upstream_loop(self, symbol: str) -> None:
        """Run the upstream Binance stream with reconnection and fallback."""
        from src.apps.external.binance_ws import binance_ws_stream

        ws_url = self._settings.BINANCE_WS_URL
        reconnect_delay = self._settings.WS_RECONNECT_DELAY

        try:
            await asyncio.wait_for(
                binance_ws_stream(
                    symbol,
                    ws_url,
                    on_tick=lambda tick: self.broadcast(
                        symbol,
                        tick.model_dump(mode="json"),
                    ),
                    reconnect_delay=reconnect_delay,
                ),
                timeout=None,
            )
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.error("Upstream loop error for %s: %s", symbol, exc)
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

    def _start_ping(self, symbol: str) -> None:
        """Start periodic ping for subscribers of *symbol*."""
        key = symbol.upper()
        if key in self._ping_tasks:
            return
        self._ping_tasks[key] = asyncio.create_task(self._ping_loop(key))

    def _stop_ping(self, symbol: str) -> None:
        """Stop periodic ping for *symbol*."""
        key = symbol.upper()
        task = self._ping_tasks.pop(key, None)
        if task and not task.done():
            task.cancel()

    async def _ping_loop(self, symbol: str) -> None:
        """Send ping frames to all subscribers every configured interval."""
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

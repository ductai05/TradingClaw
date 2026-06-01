"""Background tick queue for bot simulations."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
from typing import Any

from pydantic import ValidationError

from src.apps.schemas.bot_engine import BotEvaluatorHealth, TickInput
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.websocket_manager import WebSocketManager

logger = logging.getLogger(__name__)

TickListener = Callable[[str, dict[str, object]], Awaitable[None]]


class BotTickEvaluator:
    """Lifespan-managed worker that evaluates queued market ticks."""

    def __init__(
        self,
        *,
        store: SimulationStore,
        ws_manager: WebSocketManager,
        sandbox_service: Any | None = None,
        queue_capacity: int = 1000,
    ) -> None:
        self._store = store
        self._ws_manager = ws_manager
        self._sandbox_service = sandbox_service
        self._queue: asyncio.Queue[TickInput] = asyncio.Queue(maxsize=queue_capacity)
        self._task: asyncio.Task | None = None
        self._symbols: set[str] = set()
        self._processed_ticks = 0
        self._dropped_ticks = 0
        self._invalid_ticks = 0

    async def start(self) -> None:
        if self._task is not None and not self._task.done():
            return
        self._task = asyncio.create_task(self._worker())

    async def stop(self) -> None:
        task = self._task
        self._task = None
        if task is None or task.done():
            return
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass

    async def enqueue_tick(self, symbol: str, payload: dict[str, object]) -> None:
        try:
            tick = self._normalize_tick(symbol, payload)
        except ValidationError:
            self._invalid_ticks += 1
            logger.debug("Dropped invalid bot tick for symbol=%s", symbol)
            return
        except (TypeError, ValueError):
            self._invalid_ticks += 1
            logger.debug("Dropped malformed bot tick for symbol=%s", symbol)
            return

        if tick.symbol.upper() not in self._symbols:
            return

        try:
            self._queue.put_nowait(tick)
        except asyncio.QueueFull:
            self._dropped_ticks += 1
            logger.warning("Bot tick queue full; dropping tick for symbol=%s", tick.symbol)

    def register_symbol(self, symbol: str) -> None:
        normalized = symbol.upper()
        self._symbols.add(normalized)
        self._ws_manager.register_backend_symbol(normalized)

    def unregister_symbol(self, symbol: str) -> None:
        normalized = symbol.upper()
        if self._store.has_running_symbol(normalized):
            return
        self._symbols.discard(normalized)
        self._ws_manager.unregister_backend_symbol(normalized)

    def health(self) -> BotEvaluatorHealth:
        return BotEvaluatorHealth(
            running=self._task is not None and not self._task.done(),
            queue_size=self._queue.qsize(),
            queue_capacity=self._queue.maxsize,
            active_symbols=sorted(self._symbols),
            processed_ticks=self._processed_ticks,
            dropped_ticks=self._dropped_ticks,
            invalid_ticks=self._invalid_ticks,
        )

    def _normalize_tick(self, symbol: str, payload: dict[str, object]) -> TickInput:
        normalized_symbol = str(payload.get("symbol") or symbol).upper()
        price = payload.get("price")
        if price is None and "last_price" in payload:
            price = payload["last_price"]
        timestamp = payload.get("timestamp") or datetime.now(timezone.utc)
        return TickInput(
            symbol=normalized_symbol,
            price=str(price),
            timestamp=timestamp,
        )

    async def _worker(self) -> None:
        try:
            while True:
                tick = await self._queue.get()
                try:
                    await self._store.process_symbol_tick_with_execution(
                        tick.symbol,
                        tick,
                        self._sandbox_service,
                    )
                    self._processed_ticks += 1
                    if not self._store.has_running_symbol(tick.symbol):
                        self.unregister_symbol(tick.symbol)
                except Exception:
                    logger.exception("Bot tick evaluation failed for symbol=%s", tick.symbol)
                finally:
                    self._queue.task_done()
        except asyncio.CancelledError:
            raise

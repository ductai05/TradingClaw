"""Binance WebSocket upstream client (Phase 2).

Connects to ``{settings.BINANCE_WS_URL}/ws/{symbol_lower}@ticker``
and yields normalized ``Ticker`` payloads.  Handles reconnection internally.
The stream URL is composed from the environment variable, never hardcoded.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import AsyncIterator, Callable, Awaitable

import websockets
import websockets.exceptions

from src.apps.schemas.market_data import Ticker

logger = logging.getLogger(__name__)


async def binance_ws_stream(
    symbol: str,
    ws_base_url: str,
    *,
    on_tick: Callable[[Ticker], Awaitable[None]],
    reconnect_delay: int = 5,
) -> None:
    """Connect to the Binance WebSocket stream for *symbol* and invoke
    *on_tick* for each normalized ticker payload.

    Parameters
    ----------
    symbol:
        Trading pair (e.g. ``BTCUSDT``). Converted to lowercase automatically.
    ws_base_url:
        ``settings.BINANCE_WS_URL`` — **never** hardcoded.
    on_tick:
        Async callback for each normalized tick.
    reconnect_delay:
        Seconds to wait before reconnecting after a disconnect.
    """
    stream_url = f"{ws_base_url}/ws/{symbol.lower()}@ticker"
    logger.info("Binance WS: connecting to %s", stream_url)

    while True:
        try:
            async with websockets.connect(stream_url) as ws:
                logger.info("Binance WS: connected for %s", symbol)
                async for raw_msg in ws:
                    data = json.loads(raw_msg)
                    tick = _normalize(data, symbol)
                    await on_tick(tick)
        except (
            websockets.exceptions.ConnectionClosedError,
            websockets.exceptions.ConnectionClosedOK,
            ConnectionError,
            OSError,
        ) as exc:
            logger.warning(
                "Binance WS: disconnected for %s (%s), retrying in %ss",
                symbol, exc, reconnect_delay,
            )
            await asyncio.sleep(reconnect_delay)
        except asyncio.CancelledError:
            logger.info("Binance WS: stream for %s cancelled", symbol)
            raise


def _normalize(data: dict, symbol: str) -> Ticker:
    """Convert a raw Binance ``@ticker`` payload to a normalised ``Ticker``."""
    return Ticker(
        symbol=data.get("s", symbol),
        provider="binance",
        price=str(data.get("c", "0")),
        volume_24h=str(data.get("v", "0")),
        change_24h_pct=str(data.get("P", "0")),
        high_24h=str(data.get("h", "0")),
        low_24h=str(data.get("l", "0")),
        timestamp=datetime.fromtimestamp(
            data.get("E", 0) / 1000, tz=timezone.utc
        ),
    )

"""Exchange client protocol interface (Phase 2 subset).

This defines the structural-subtyping contract that every exchange
connector must satisfy.  Phase 2 covers ``get_assets``, ``get_ticker``,
and ``get_ohlcv``.  The full interface (``get_balance``, ``verify_permissions``)
is deferred because credential decryption is out of scope.
"""

from __future__ import annotations

from typing import Protocol, runtime_checkable

from src.apps.schemas.market_data import Asset, OHLCV, Ticker


@runtime_checkable
class IExchangeClient(Protocol):
    """Structural interface for exchange data connectors."""

    async def get_assets(self) -> list[Asset]: ...

    async def get_ticker(self, symbol: str) -> Ticker: ...

    async def get_ohlcv(
        self, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]: ...

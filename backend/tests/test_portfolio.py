from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from uuid import UUID, uuid4

from app.repositories.portfolio import PortfolioRepository
from app.schemas.market_data import MarketDataProvider, MarketTicker
from app.services.portfolio import PortfolioSyncService


class FakeExchangeClient:
    async def get_account_info(self) -> dict:
        return {"balances": [{"asset": "BTC", "free": "1.5", "locked": "0"}, {"asset": "ETH", "free": "0", "locked": "0"}]}


class InMemoryPortfolioRepository(PortfolioRepository):
    def __init__(self) -> None:
        self.balances: list[dict] = []
        self.snapshots: list[dict] = []
        self.market: list[dict] = []

    def save_balance(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.balances.append(row)
        return row

    def save_snapshot(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.snapshots.append(row)
        return row

    def save_market_snapshot(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.market.append(row)
        return row

    def latest_market_snapshot(self, provider: str, symbol: str) -> dict | None:
        rows = [row for row in self.market if row["provider"] == provider and row["asset_symbol"] == symbol]
        return rows[-1] if rows else None


def test_portfolio_sync_saves_balances_snapshots_and_cached_market_data() -> None:
    repository = InMemoryPortfolioRepository()
    service = PortfolioSyncService(repository, FakeExchangeClient())

    synced = asyncio.run(service.sync_balances(UUID("11111111-1111-1111-1111-111111111111"), "binance"))
    service.save_market_ticker(MarketTicker(provider=MarketDataProvider.binance, symbol="BTCUSDT", price=100, fetched_at=datetime.now(timezone.utc)))
    cached = service.cached_ticker(MarketDataProvider.binance, "btcusdt")

    assert len(synced["balances"]) == 1
    assert synced["snapshot"]["payload"]["balances"]
    assert cached is not None
    assert cached.metadata["cached"] is True

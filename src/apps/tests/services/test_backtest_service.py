"""Tests for BacktestService orchestration with fake market + repository."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from src.apps.schemas.backtest import BacktestRequest
from src.apps.schemas.market_data import OHLCV
from src.apps.services.backtest_service import (
    BacktestDataUnavailable,
    BacktestResultNotFound,
    BacktestService,
)


class FakeMarket:
    def __init__(self, closes: list[float] | None = None, error: Exception | None = None):
        self._closes = closes or []
        self._error = error

    async def get_ohlcv(self, provider, symbol, *, interval, limit):
        if self._error is not None:
            raise self._error
        base = datetime(2025, 1, 1, tzinfo=timezone.utc)
        return [
            OHLCV(
                symbol=symbol,
                provider=provider,
                timestamp=base + timedelta(hours=i),
                open=str(c),
                high=str(c),
                low=str(c),
                close=str(c),
                volume="1",
            )
            for i, c in enumerate(self._closes)
        ]


class FakeRepo:
    def __init__(self):
        self.rows: dict[str, dict] = {}

    async def create(self, data: dict) -> dict:
        row = dict(data)
        row["id"] = str(uuid4())
        row["created_at"] = "2025-01-01T00:00:00+00:00"
        self.rows[row["id"]] = row
        return row

    async def get_by_id(self, user_id, result_id):
        row = self.rows.get(str(result_id))
        if row and row["user_id"] == str(user_id):
            return row
        return None

    async def list_by_user_id(self, user_id, *, limit=50, offset=0):
        return [r for r in self.rows.values() if r["user_id"] == str(user_id)]


def _request(**overrides) -> BacktestRequest:
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10, "stop_loss_pct": 20},
    }
    payload.update(overrides)
    return BacktestRequest(**payload)


@pytest.mark.asyncio
async def test_run_persists_and_returns_result():
    market = FakeMarket(closes=[100, 105, 110, 120])
    repo = FakeRepo()
    service = BacktestService(market, repo)
    user_id = uuid4()

    result = await service.run(user_id, _request())

    assert result.symbol == "BTCUSDT"
    assert result.strategy_type.value == "oco"
    assert result.candles_evaluated == 4
    assert len(result.trades) == 1
    assert str(result.id) in repo.rows


@pytest.mark.asyncio
async def test_run_raises_when_market_fails():
    market = FakeMarket(error=RuntimeError("connector down"))
    service = BacktestService(market, FakeRepo())
    with pytest.raises(BacktestDataUnavailable):
        await service.run(uuid4(), _request())


@pytest.mark.asyncio
async def test_run_raises_on_insufficient_data():
    market = FakeMarket(closes=[100])
    service = BacktestService(market, FakeRepo())
    with pytest.raises(BacktestDataUnavailable):
        await service.run(uuid4(), _request())


@pytest.mark.asyncio
async def test_get_result_not_found():
    service = BacktestService(FakeMarket(closes=[100, 110]), FakeRepo())
    with pytest.raises(BacktestResultNotFound):
        await service.get_result(uuid4(), uuid4())


@pytest.mark.asyncio
async def test_list_results_scoped_to_user():
    market = FakeMarket(closes=[100, 105, 110, 120])
    repo = FakeRepo()
    service = BacktestService(market, repo)
    user_id = uuid4()
    await service.run(user_id, _request())
    await service.run(uuid4(), _request())  # other user

    summaries = await service.list_results(user_id)
    assert len(summaries) == 1
    assert summaries[0].symbol == "BTCUSDT"

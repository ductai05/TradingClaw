"""Deterministic unit tests for the pure BacktestAgent engine."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from src.apps.agents.backtest_agent import BacktestAgent, Candle
from src.apps.schemas.backtest import BacktestRequest


def _candles(closes: list[float]) -> list[Candle]:
    base = datetime(2025, 1, 1, tzinfo=timezone.utc)
    out: list[Candle] = []
    for i, close in enumerate(closes):
        price = Decimal(str(close))
        out.append(
            Candle(
                timestamp=base + timedelta(hours=i),
                open=price,
                high=price,
                low=price,
                close=price,
                volume=Decimal("1"),
            )
        )
    return out


def _request(config: dict, **kwargs) -> BacktestRequest:
    return BacktestRequest(symbol="BTCUSDT", interval="1h", config=config, **kwargs)


def test_requires_two_candles():
    agent = BacktestAgent()
    with pytest.raises(ValueError):
        agent.run(_candles([100.0]), _request({"strategy": "oco", "take_profit_pct": 5, "stop_loss_pct": 5}))


def test_oco_take_profit_exit():
    agent = BacktestAgent()
    # Entry at 100; +10% take-profit hit at 110.
    candles = _candles([100, 105, 110, 120])
    result = agent.run(candles, _request({"strategy": "oco", "take_profit_pct": 10, "stop_loss_pct": 20}))

    assert result.candles_evaluated == 4
    assert len(result.trades) == 1
    trade = result.trades[0]
    assert trade.exit_reason == "take_profit"
    assert trade.exit_price == "110"
    assert trade.pnl_pct == pytest.approx(10.0)
    assert result.metrics.num_trades == 1
    assert result.metrics.win_rate_pct == 100.0


def test_oco_stop_loss_exit():
    agent = BacktestAgent()
    candles = _candles([100, 95, 88, 80])  # -12% stop at 88
    result = agent.run(candles, _request({"strategy": "oco", "take_profit_pct": 50, "stop_loss_pct": 10}))

    assert len(result.trades) == 1
    assert result.trades[0].exit_reason == "stop_loss"
    assert Decimal(result.trades[0].pnl) < 0
    assert result.metrics.win_rate_pct == 0.0
    assert result.metrics.max_drawdown_pct > 0


def test_trailing_stop_triggers_on_pullback():
    agent = BacktestAgent()
    # Rise to 120 (peak), then a 10% trailing distance (=10 off entry 100) trips at <=110.
    candles = _candles([100, 110, 120, 108])
    result = agent.run(
        candles, _request({"strategy": "trailing_stop", "trailing_distance_pct": 10})
    )

    assert len(result.trades) == 1
    assert result.trades[0].exit_reason == "trailing_stop"
    assert result.trades[0].entry_price == "100"


def test_trailing_stop_end_of_data_when_never_triggered():
    agent = BacktestAgent()
    candles = _candles([100, 101, 102, 103])  # monotonic rise, never pulls back
    result = agent.run(
        candles, _request({"strategy": "trailing_stop", "trailing_distance_pct": 10})
    )

    assert len(result.trades) == 1
    assert result.trades[0].exit_reason == "end_of_data"
    assert result.trades[0].exit_price == "103"
    assert result.metrics.total_return_pct == pytest.approx(3.0)


def test_sma_crossover_round_trip():
    agent = BacktestAgent()
    # Dip past warmup (fast below slow), then golden cross, then death cross => a
    # completed round-trip. Fast must start below slow *after* warmup to detect the cross.
    closes = [20, 18, 16, 14, 12, 20, 28, 30, 26, 14, 8]
    result = agent.run(
        _candles(closes),
        _request({"strategy": "sma_crossover", "fast_period": 2, "slow_period": 4}),
    )

    assert result.metrics.num_trades >= 1
    assert all(t.side == "long" for t in result.trades)
    assert len(result.equity_curve) == len(closes)


def test_determinism():
    agent = BacktestAgent()
    candles = _candles([100, 105, 110, 108, 112, 90])
    req = _request({"strategy": "oco", "take_profit_pct": 8, "stop_loss_pct": 8})
    first = agent.run(candles, req)
    second = agent.run(candles, req)
    assert first.metrics.model_dump() == second.metrics.model_dump()

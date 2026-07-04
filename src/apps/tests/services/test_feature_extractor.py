"""Unit tests for FeatureExtractor helpers and end-to-end vector build."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from src.apps.schemas.market_data import OHLCV
from src.apps.services.feature_extractor import FeatureExtractor, OrderAttempt
from src.ml.features import FEATURE_ORDER

NOW = datetime(2026, 7, 4, 21, 0, tzinfo=timezone.utc)


class FakeOrderRepo:
    def __init__(self, rows):
        self._rows = rows

    async def list_orders(self, user_id, *, limit=30):
        return self._rows[:limit], None


class FakePsychRepo:
    def __init__(self, emotion=None):
        self._emotion = emotion

    async def latest_emotion(self, user_id):
        return self._emotion


class FakeMarket:
    def __init__(self, candles):
        self._candles = candles

    async def get_ohlcv(self, provider, symbol, interval="1m", limit=60):
        return self._candles


def _candles(open_price, close_price, volume="10"):
    return [
        OHLCV(symbol="BTCUSDT", provider="binance",
              timestamp=NOW - timedelta(minutes=60), open=str(open_price),
              high=str(open_price), low=str(open_price), close=str(open_price), volume=volume),
        OHLCV(symbol="BTCUSDT", provider="binance", timestamp=NOW,
              open=str(close_price), high=str(close_price), low=str(close_price),
              close=str(close_price), volume=volume),
    ]


def _order(minutes_ago, side="buy", notional="100", pnl=None):
    row = {
        "created_at": (NOW - timedelta(minutes=minutes_ago)).isoformat(),
        "side": side,
        "quote_order_qty": notional,
    }
    if pnl is not None:
        row["realized_pnl_pct"] = pnl
    return row


@pytest.mark.asyncio
async def test_freq_and_since_last_from_timestamps():
    rows = [_order(5), _order(30), _order(90)]  # two within the last hour
    ext = FeatureExtractor(FakeOrderRepo(rows), FakePsychRepo(), FakeMarket(_candles(100, 100)))
    attempt = OrderAttempt("BTCUSDT", "buy", Decimal("1"), Decimal("100"), NOW)
    vec = await ext.build("u", attempt)
    f = dict(zip(FEATURE_ORDER, vec))
    assert f["trade_frequency_1h"] == 2.0
    assert f["time_since_last_trade_sec"] == pytest.approx(5 * 60)


@pytest.mark.asyncio
async def test_loss_streak_and_recent_loss_from_pnl_history():
    rows = [_order(50, pnl=1.0), _order(30, pnl=-2.0), _order(10, pnl=-4.0)]
    ext = FeatureExtractor(FakeOrderRepo(rows), FakePsychRepo(), FakeMarket(_candles(100, 100)))
    attempt = OrderAttempt("BTCUSDT", "buy", Decimal("1"), Decimal("100"), NOW)
    f = dict(zip(FEATURE_ORDER, await ext.build("u", attempt)))
    assert f["loss_streak_count"] == 2.0
    assert f["recent_loss_pct"] == pytest.approx((1.0 - 2.0 - 4.0) / 3)


@pytest.mark.asyncio
async def test_fomo_market_context_sets_pump_and_deviation():
    # price ran 100 -> 108 in the last hour (>3% pump); buy above vwap
    ext = FeatureExtractor(FakeOrderRepo([]), FakePsychRepo("greedy"), FakeMarket(_candles(100, 108)))
    attempt = OrderAttempt("BTCUSDT", "buy", Decimal("1"), Decimal("108"), NOW)
    f = dict(zip(FEATURE_ORDER, await ext.build("u", attempt)))
    assert f["is_buy_after_pump"] == 1.0
    assert f["price_deviation_pct"] > 0
    assert f["recent_emotion_score"] == 0.90
    assert f["hour_of_day"] == 21.0


@pytest.mark.asyncio
async def test_size_ratio_against_history_average():
    rows = [_order(40, notional="100"), _order(20, notional="100")]
    ext = FeatureExtractor(FakeOrderRepo(rows), FakePsychRepo(), FakeMarket(_candles(100, 100)))
    attempt = OrderAttempt("BTCUSDT", "buy", Decimal("3"), Decimal("100"), NOW)  # notional 300
    f = dict(zip(FEATURE_ORDER, await ext.build("u", attempt)))
    assert f["position_size_ratio"] == pytest.approx(3.0)


@pytest.mark.asyncio
async def test_build_is_resilient_to_missing_context():
    class Boom:
        async def list_orders(self, *a, **k):
            raise RuntimeError("db down")

    class BoomMarket:
        async def get_ohlcv(self, *a, **k):
            raise RuntimeError("market down")

    ext = FeatureExtractor(Boom(), FakePsychRepo(), BoomMarket())
    attempt = OrderAttempt("BTCUSDT", "buy", Decimal("1"), Decimal("100"), NOW)
    vec = await ext.build("u", attempt)
    assert len(vec) == 9  # cold-start defaults, no crash

"""Transforms raw order history + emotion logs into the RiskGuard feature vector.

The feature *math* lives in :mod:`src.ml.features` (the frozen, numpy-free
contract shared with the training generator and the evaluation notebook). This
service only does the I/O — pull history / market context / emotion — then
delegates every scalar computation to that module so live inference rows sit on
the same manifold as the training data.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation

from src.ml import features as F

logger = logging.getLogger(__name__)

DEFAULT_PROVIDER = "binance"
HISTORY_LIMIT = 30


@dataclass(frozen=True)
class OrderAttempt:
    """A candidate order being evaluated before execution."""

    symbol: str
    side: str  # "buy" | "sell"
    quantity: Decimal
    price: Decimal  # intended fill / limit / current mark price
    now: datetime

    @property
    def notional(self) -> float:
        return float(self.quantity) * float(self.price)


@dataclass(frozen=True)
class TradeRecord:
    """Normalized view of a prior order used for feature math."""

    created_at: datetime
    side: str
    notional: float
    pnl_pct: float | None  # realized PnL%, when known


class FeatureExtractor:
    def __init__(self, order_repo, psychology_repo, market_data_service, *, provider: str = DEFAULT_PROVIDER):
        self._orders = order_repo
        self._psych = psychology_repo
        self._market = market_data_service
        self._provider = provider

    async def build(self, user_id, attempt: OrderAttempt) -> list[float]:
        history = await self._recent_trades(user_id)
        vwap_1h, pump_pct_1h = await self._market_context(attempt.symbol)
        emotion = await self._latest_emotion(user_id)

        times = [t.created_at for t in history]
        pnls = [t.pnl_pct for t in history if t.pnl_pct is not None]
        notionals = [t.notional for t in history if t.notional > 0]
        avg_notional = sum(notionals) / len(notionals) if notionals else 0.0

        values = {
            "trade_frequency_1h": self._freq_1h(times, attempt.now),
            "time_since_last_trade_sec": self._since_last(times, attempt.now),
            "loss_streak_count": F.loss_streak(pnls),
            "recent_loss_pct": F.recent_loss_pct(pnls, F.RECENT_N),
            "position_size_ratio": F.size_ratio(attempt.notional, avg_notional),
            "price_deviation_pct": F.price_deviation_pct(float(attempt.price), vwap_1h),
            "recent_emotion_score": F.emotion_score(emotion),
            "is_buy_after_pump": F.is_buy_after_pump(attempt.side, pump_pct_1h),
            "hour_of_day": F.hour_of_day(attempt.now.astimezone(timezone.utc).hour),
        }
        return F.assemble(values)

    # --- pure helpers (deterministic; unit-tested independently) ---

    @staticmethod
    def _freq_1h(times: list[datetime], now: datetime) -> float:
        return float(sum(1 for t in times if 0 <= (now - t).total_seconds() < 3600))

    @staticmethod
    def _since_last(times: list[datetime], now: datetime) -> float:
        if not times:
            return 3600.0  # no prior order -> treat as an hour (cold start)
        last = max(times)
        return max(0.0, float((now - last).total_seconds()))

    # --- I/O ---

    async def _recent_trades(self, user_id) -> list[TradeRecord]:
        try:
            rows, _ = await self._orders.list_orders(user_id, limit=HISTORY_LIMIT)
        except Exception:
            logger.warning("FeatureExtractor: order history unavailable", exc_info=True)
            return []
        records = [self._to_record(row) for row in rows or []]
        records = [r for r in records if r is not None]
        records.sort(key=lambda r: r.created_at)  # oldest -> newest
        return records

    @staticmethod
    def _to_record(row: dict) -> TradeRecord | None:
        created = _parse_dt(row.get("created_at") or row.get("transact_time"))
        if created is None:
            return None
        notional = _row_notional(row)
        pnl = _to_float(row.get("realized_pnl_pct") or row.get("pnl_pct"))
        return TradeRecord(
            created_at=created,
            side=str(row.get("side", "")).lower(),
            notional=notional,
            pnl_pct=pnl,
        )

    async def _market_context(self, symbol: str) -> tuple[float, float]:
        """Return ``(vwap_1h, pump_pct_1h)`` from the last 60 one-minute candles."""
        try:
            candles = await self._market.get_ohlcv(self._provider, symbol, interval="1m", limit=60)
        except Exception:
            logger.warning("FeatureExtractor: market context unavailable for %s", symbol, exc_info=True)
            return 0.0, 0.0
        if not candles:
            return 0.0, 0.0
        num = 0.0
        vol = 0.0
        for c in candles:
            close = float(c.close)
            v = float(c.volume)
            num += close * v
            vol += v
        vwap = num / vol if vol > 0 else float(candles[-1].close)
        first_open = float(candles[0].open)
        last_close = float(candles[-1].close)
        pump = (last_close - first_open) / first_open * 100.0 if first_open > 0 else 0.0
        return vwap, pump

    async def _latest_emotion(self, user_id) -> str | None:
        try:
            return await self._psych.latest_emotion(user_id)
        except Exception:
            logger.warning("FeatureExtractor: emotion unavailable", exc_info=True)
            return None


def _row_notional(row: dict) -> float:
    """Best-effort notional from an order row (quote qty, or price*qty, or fills)."""
    quote = _to_float(row.get("cumulative_quote_qty") or row.get("quote_order_qty"))
    if quote and quote > 0:
        return quote
    price = _to_float(row.get("price"))
    qty = _to_float(row.get("executed_qty") or row.get("quantity"))
    if price and qty:
        return price * qty
    total = 0.0
    for fill in row.get("fills") or []:
        fp = _to_float(fill.get("price"))
        fq = _to_float(fill.get("quantity") or fill.get("qty"))
        if fp and fq:
            total += fp * fq
    return total


def _to_float(value) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError, InvalidOperation):
        return None


def _parse_dt(value) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    try:
        text = str(value).replace("Z", "+00:00")
        dt = datetime.fromisoformat(text)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None

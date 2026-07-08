"""BacktestAgent — deterministic strategy simulation over historical candles (§5.4).

Pure, side-effect-free engine. Given a list of OHLCV candles and a validated
:class:`BacktestRequest`, it replays the chosen strategy and returns metrics, the
full trade log, and a mark-to-market equity curve. It holds no I/O and no shared
state with live/bot simulation (§5.1 backtest isolation), so the same inputs always
produce the same result.

The trailing-stop and OCO strategies reuse the Phase 3A bot primitives
(:mod:`src.apps.services.bot_engine`) by feeding each candle close in as a tick —
so the backtest exercises the exact logic the live Monitor would.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Sequence

from src.apps.schemas.backtest import (
    BacktestMetrics,
    BacktestRequest,
    BacktestTrade,
    EquityPoint,
    OcoBacktestConfig,
    SmaCrossoverConfig,
    TrailingStopBacktestConfig,
)
from src.apps.schemas.bot_engine import (
    OCOConfig,
    OCOState,
    TickInput,
    TrailingStopConfig,
    TrailingStopState,
)
from src.apps.services.bot_engine import evaluate_oco, evaluate_trailing_stop


@dataclass(frozen=True)
class Candle:
    """Minimal OHLCV row the engine consumes (decoupled from any transport schema)."""

    timestamp: datetime
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: Decimal


@dataclass(frozen=True)
class BacktestOutcome:
    """Everything the service needs to persist and return."""

    metrics: BacktestMetrics
    trades: list[BacktestTrade]
    equity_curve: list[EquityPoint]
    candles_evaluated: int


def _dtext(value: Decimal) -> str:
    return format(value, "f")


class BacktestAgent:
    """Replays a strategy over historical candles and scores the result."""

    def run(self, candles: Sequence[Candle], request: BacktestRequest) -> BacktestOutcome:
        if len(candles) < 2:
            raise ValueError("backtest requires at least 2 candles")

        capital = Decimal(str(request.initial_capital))
        config = request.config

        if isinstance(config, SmaCrossoverConfig):
            trades, equity = self._run_sma_crossover(candles, config, capital)
        elif isinstance(config, TrailingStopBacktestConfig):
            trades, equity = self._run_trailing_stop(candles, config, capital)
        elif isinstance(config, OcoBacktestConfig):
            trades, equity = self._run_oco(candles, config, capital)
        else:  # pragma: no cover - guarded by the discriminated union
            raise ValueError(f"unsupported strategy: {config}")

        metrics = self._score(capital, trades, equity)
        return BacktestOutcome(
            metrics=metrics,
            trades=trades,
            equity_curve=equity,
            candles_evaluated=len(candles),
        )

    # ------------------------------------------------------------------ strategies

    def _run_sma_crossover(
        self,
        candles: Sequence[Candle],
        config: SmaCrossoverConfig,
        capital: Decimal,
    ) -> tuple[list[BacktestTrade], list[EquityPoint]]:
        closes = [c.close for c in candles]
        fast = _sma_series(closes, config.fast_period)
        slow = _sma_series(closes, config.slow_period)

        trades: list[BacktestTrade] = []
        equity: list[EquityPoint] = []
        cash = capital
        qty = Decimal(0)
        entry_price = Decimal(0)
        entry_time: datetime | None = None

        for i, candle in enumerate(candles):
            price = candle.close
            f_now, s_now = fast[i], slow[i]
            f_prev, s_prev = (fast[i - 1], slow[i - 1]) if i > 0 else (None, None)

            crossed_up = (
                f_prev is not None
                and s_prev is not None
                and f_now is not None
                and s_now is not None
                and f_prev <= s_prev
                and f_now > s_now
            )
            crossed_down = (
                f_prev is not None
                and s_prev is not None
                and f_now is not None
                and s_now is not None
                and f_prev >= s_prev
                and f_now < s_now
            )

            if qty == 0 and crossed_up and price > 0:
                qty = cash / price
                entry_price = price
                entry_time = candle.timestamp
                cash = Decimal(0)
            elif qty > 0 and crossed_down:
                cash = qty * price
                trades.append(
                    _make_trade(entry_time, entry_price, candle.timestamp, price, qty, "signal_exit")
                )
                qty = Decimal(0)

            mark = cash + qty * price
            equity.append(EquityPoint(timestamp=candle.timestamp, equity=_dtext(mark)))

        # Force-close any open position at the last candle for a realized P/L.
        if qty > 0:
            last = candles[-1]
            trades.append(
                _make_trade(entry_time, entry_price, last.timestamp, last.close, qty, "end_of_data")
            )

        return trades, equity

    def _run_trailing_stop(
        self,
        candles: Sequence[Candle],
        config: TrailingStopBacktestConfig,
        capital: Decimal,
    ) -> tuple[list[BacktestTrade], list[EquityPoint]]:
        entry = candles[0]
        entry_price = entry.close
        qty = capital / entry_price if entry_price > 0 else Decimal(0)
        distance = (entry_price * Decimal(str(config.trailing_distance_pct)) / Decimal(100))

        ts_config = TrailingStopConfig(
            entry_price=_dtext(entry_price),
            trailing_distance=_dtext(distance),
        )
        state = TrailingStopState(peak_price=_dtext(entry_price), triggered=False)

        trades: list[BacktestTrade] = []
        equity: list[EquityPoint] = [
            EquityPoint(timestamp=entry.timestamp, equity=_dtext(qty * entry_price))
        ]

        for candle in candles[1:]:
            price = candle.close
            if not state.triggered:
                tick = TickInput(
                    symbol="BACKTEST",
                    price=_dtext(price),
                    timestamp=candle.timestamp,
                )
                state, alert = evaluate_trailing_stop(ts_config, state, tick)
                if alert is not None:
                    trades.append(
                        _make_trade(entry.timestamp, entry_price, candle.timestamp, price, qty, "trailing_stop")
                    )
            if state.triggered:
                # Position closed — equity is flat cash from here on.
                exit_cash = qty * Decimal(trades[-1].exit_price)
                equity.append(EquityPoint(timestamp=candle.timestamp, equity=_dtext(exit_cash)))
            else:
                equity.append(EquityPoint(timestamp=candle.timestamp, equity=_dtext(qty * price)))

        if not state.triggered:
            last = candles[-1]
            trades.append(
                _make_trade(entry.timestamp, entry_price, last.timestamp, last.close, qty, "end_of_data")
            )

        return trades, equity

    def _run_oco(
        self,
        candles: Sequence[Candle],
        config: OcoBacktestConfig,
        capital: Decimal,
    ) -> tuple[list[BacktestTrade], list[EquityPoint]]:
        entry = candles[0]
        entry_price = entry.close
        qty = capital / entry_price if entry_price > 0 else Decimal(0)
        take_profit = entry_price * (Decimal(1) + Decimal(str(config.take_profit_pct)) / Decimal(100))
        stop_loss = entry_price * (Decimal(1) - Decimal(str(config.stop_loss_pct)) / Decimal(100))

        oco_config = OCOConfig(
            entry_price=_dtext(entry_price),
            take_profit_price=_dtext(take_profit),
            stop_loss_price=_dtext(stop_loss),
        )
        state = OCOState(triggered_side=None)

        trades: list[BacktestTrade] = []
        equity: list[EquityPoint] = [
            EquityPoint(timestamp=entry.timestamp, equity=_dtext(qty * entry_price))
        ]
        closed_equity: Decimal | None = None

        for candle in candles[1:]:
            price = candle.close
            if state.triggered_side is None:
                tick = TickInput(
                    symbol="BACKTEST",
                    price=_dtext(price),
                    timestamp=candle.timestamp,
                )
                state, alert = evaluate_oco(oco_config, state, tick)
                if alert is not None:
                    reason = "take_profit" if state.triggered_side == "take_profit" else "stop_loss"
                    trades.append(
                        _make_trade(entry.timestamp, entry_price, candle.timestamp, price, qty, reason)
                    )
                    closed_equity = qty * price

            if closed_equity is not None:
                equity.append(EquityPoint(timestamp=candle.timestamp, equity=_dtext(closed_equity)))
            else:
                equity.append(EquityPoint(timestamp=candle.timestamp, equity=_dtext(qty * price)))

        if state.triggered_side is None:
            last = candles[-1]
            trades.append(
                _make_trade(entry.timestamp, entry_price, last.timestamp, last.close, qty, "end_of_data")
            )

        return trades, equity

    # --------------------------------------------------------------------- scoring

    def _score(
        self,
        initial: Decimal,
        trades: list[BacktestTrade],
        equity: list[EquityPoint],
    ) -> BacktestMetrics:
        final = Decimal(equity[-1].equity) if equity else initial
        total_return = (
            float((final - initial) / initial * 100) if initial > 0 else 0.0
        )
        wins = sum(1 for t in trades if Decimal(t.pnl) > 0)
        num = len(trades)
        win_rate = (wins / num * 100) if num else 0.0
        pcts = [t.pnl_pct for t in trades]

        return BacktestMetrics(
            initial_capital=_dtext(initial),
            final_equity=_dtext(final),
            total_return_pct=round(total_return, 4),
            num_trades=num,
            win_rate_pct=round(win_rate, 2),
            max_drawdown_pct=round(_max_drawdown_pct(equity), 4),
            best_trade_pct=round(max(pcts), 4) if pcts else None,
            worst_trade_pct=round(min(pcts), 4) if pcts else None,
        )


def _make_trade(
    entry_time: datetime | None,
    entry_price: Decimal,
    exit_time: datetime,
    exit_price: Decimal,
    qty: Decimal,
    reason: str,
) -> BacktestTrade:
    pnl = qty * (exit_price - entry_price)
    pnl_pct = (
        float((exit_price - entry_price) / entry_price * 100) if entry_price > 0 else 0.0
    )
    return BacktestTrade(
        entry_time=entry_time or exit_time,
        entry_price=_dtext(entry_price),
        exit_time=exit_time,
        exit_price=_dtext(exit_price),
        quantity=_dtext(qty),
        pnl=_dtext(pnl),
        pnl_pct=round(pnl_pct, 4),
        exit_reason=reason,
    )


def _sma_series(values: Sequence[Decimal], period: int) -> list[Decimal | None]:
    """Trailing simple moving average; ``None`` until ``period`` values are available."""
    out: list[Decimal | None] = []
    running = Decimal(0)
    window: list[Decimal] = []
    for value in values:
        window.append(value)
        running += value
        if len(window) > period:
            running -= window.pop(0)
        out.append(running / period if len(window) == period else None)
    return out


def _max_drawdown_pct(equity: list[EquityPoint]) -> float:
    peak: Decimal | None = None
    max_dd = Decimal(0)
    for point in equity:
        value = Decimal(point.equity)
        if peak is None or value > peak:
            peak = value
        if peak and peak > 0:
            dd = (peak - value) / peak * 100
            if dd > max_dd:
                max_dd = dd
    return float(max_dd)

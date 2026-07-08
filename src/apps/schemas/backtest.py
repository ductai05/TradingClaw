"""Pydantic schemas for the TradingClaw-Backtest engine (arch doc §3.2, §5.4).

Backtest runs are fully isolated from live/simulation trading (§5.1): the request
carries a strategy + config, the engine replays it over historical candles, and the
result (metrics + full trade log + equity curve) is persisted to ``BACKTEST_RESULTS``
(§5.6). No shared state with the bot simulation store.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Annotated, Any, Literal, Union
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.apps.schemas.binance_sandbox import (
    SUPPORTED_KLINE_INTERVALS,
    normalize_binance_symbol,
)

# A backtest may span at most this many candles (guards the §5.2 5-minute budget and
# keeps the deterministic engine well within request timeouts).
MAX_BACKTEST_CANDLES = 1000
MIN_BACKTEST_CANDLES = 10


class BacktestStrategyType(str, Enum):
    """Strategies the engine can replay over history."""

    SMA_CROSSOVER = "sma_crossover"
    TRAILING_STOP = "trailing_stop"
    OCO = "oco"


class SmaCrossoverConfig(BaseModel):
    """Fast/slow simple-moving-average crossover (long-only)."""

    model_config = ConfigDict(extra="forbid")

    strategy: Literal[BacktestStrategyType.SMA_CROSSOVER] = (
        BacktestStrategyType.SMA_CROSSOVER
    )
    fast_period: int = Field(ge=1, le=500)
    slow_period: int = Field(ge=2, le=500)

    @model_validator(mode="after")
    def _fast_below_slow(self) -> "SmaCrossoverConfig":
        if self.fast_period >= self.slow_period:
            raise ValueError("fast_period must be less than slow_period")
        return self


class TrailingStopBacktestConfig(BaseModel):
    """Enter long on the first candle, exit on a trailing-stop pullback."""

    model_config = ConfigDict(extra="forbid")

    strategy: Literal[BacktestStrategyType.TRAILING_STOP] = (
        BacktestStrategyType.TRAILING_STOP
    )
    trailing_distance_pct: float = Field(gt=0, le=100)


class OcoBacktestConfig(BaseModel):
    """Enter long on the first candle, exit at take-profit or stop-loss (OCO)."""

    model_config = ConfigDict(extra="forbid")

    strategy: Literal[BacktestStrategyType.OCO] = BacktestStrategyType.OCO
    take_profit_pct: float = Field(gt=0, le=1000)
    stop_loss_pct: float = Field(gt=0, lt=100)


BacktestConfig = Annotated[
    Union[SmaCrossoverConfig, TrailingStopBacktestConfig, OcoBacktestConfig],
    Field(discriminator="strategy"),
]


class BacktestRequest(BaseModel):
    """Run request — a strategy config replayed over ``limit`` historical candles."""

    model_config = ConfigDict(extra="forbid")

    symbol: str
    interval: str = "1h"
    limit: int = Field(default=500, ge=MIN_BACKTEST_CANDLES, le=MAX_BACKTEST_CANDLES)
    initial_capital: float = Field(default=10_000.0, gt=0)
    config: BacktestConfig

    @field_validator("symbol")
    @classmethod
    def _validate_symbol(cls, value: str) -> str:
        return normalize_binance_symbol(value)

    @field_validator("interval")
    @classmethod
    def _validate_interval(cls, value: str) -> str:
        if value not in SUPPORTED_KLINE_INTERVALS:
            raise ValueError(
                f"interval must be one of {sorted(SUPPORTED_KLINE_INTERVALS)}"
            )
        return value


class BacktestTrade(BaseModel):
    """One realized round-trip position produced by the engine."""

    side: Literal["long"] = "long"
    entry_time: datetime
    entry_price: str
    exit_time: datetime
    exit_price: str
    quantity: str
    pnl: str
    pnl_pct: float
    exit_reason: str


class EquityPoint(BaseModel):
    """Mark-to-market account equity at a candle boundary."""

    timestamp: datetime
    equity: str


class BacktestMetrics(BaseModel):
    """Aggregate performance metrics over the run."""

    initial_capital: str
    final_equity: str
    total_return_pct: float
    num_trades: int
    win_rate_pct: float
    max_drawdown_pct: float
    best_trade_pct: float | None = None
    worst_trade_pct: float | None = None


class BacktestResultResponse(BaseModel):
    """Full persisted backtest result."""

    id: UUID
    user_id: UUID
    symbol: str
    interval: str
    strategy_type: BacktestStrategyType
    config: dict[str, Any]
    metrics: BacktestMetrics
    trades: list[BacktestTrade]
    equity_curve: list[EquityPoint]
    candles_evaluated: int
    created_at: datetime


class BacktestResultSummary(BaseModel):
    """Lightweight row for the run-history list (no trade log / equity curve)."""

    id: UUID
    symbol: str
    interval: str
    strategy_type: BacktestStrategyType
    metrics: BacktestMetrics
    candles_evaluated: int
    created_at: datetime

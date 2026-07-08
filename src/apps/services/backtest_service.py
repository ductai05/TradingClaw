"""Backtest orchestration — fetch history, run the agent, persist the result.

Isolated from live/simulation trading (§5.1): the only shared dependency is the
read-only market-data service used to pull historical candles. Results are written
to ``backtest_results`` and never touch the order/simulation path.
"""

from __future__ import annotations

import logging
from decimal import Decimal, InvalidOperation
from uuid import UUID

from src.apps.agents.backtest_agent import BacktestAgent, Candle
from src.apps.schemas.backtest import (
    BacktestRequest,
    BacktestResultResponse,
    BacktestResultSummary,
)

logger = logging.getLogger(__name__)


class BacktestDataUnavailable(RuntimeError):
    """Raised when historical candles cannot be sourced for the request."""


class BacktestResultNotFound(LookupError):
    """Raised when a result id does not belong to the user (or does not exist)."""


class BacktestService:
    def __init__(self, market_data_service, repository, *, agent: BacktestAgent | None = None):
        self._market = market_data_service
        self._repo = repository
        self._agent = agent or BacktestAgent()

    async def run(self, user_id: UUID, request: BacktestRequest) -> BacktestResultResponse:
        candles = await self._load_candles(request)
        if len(candles) < 2:
            raise BacktestDataUnavailable(
                f"insufficient historical data for {request.symbol} ({request.interval})"
            )

        outcome = self._agent.run(candles, request)

        row = await self._repo.create(
            {
                "user_id": str(user_id),
                "symbol": request.symbol,
                "interval": request.interval,
                "strategy_type": request.config.strategy.value,
                "config": request.config.model_dump(mode="json"),
                "metrics": outcome.metrics.model_dump(mode="json"),
                "trades": [t.model_dump(mode="json") for t in outcome.trades],
                "equity_curve": [e.model_dump(mode="json") for e in outcome.equity_curve],
                "candles_evaluated": outcome.candles_evaluated,
            }
        )
        return BacktestResultResponse(**row)

    async def get_result(self, user_id: UUID, result_id: UUID) -> BacktestResultResponse:
        row = await self._repo.get_by_id(user_id, result_id)
        if row is None:
            raise BacktestResultNotFound(str(result_id))
        return BacktestResultResponse(**row)

    async def list_results(
        self, user_id: UUID, *, limit: int = 50, offset: int = 0
    ) -> list[BacktestResultSummary]:
        rows = await self._repo.list_by_user_id(user_id, limit=limit, offset=offset)
        return [BacktestResultSummary(**r) for r in rows]

    async def _load_candles(self, request: BacktestRequest) -> list[Candle]:
        try:
            ohlcv = await self._market.get_ohlcv(
                "binance",
                request.symbol,
                interval=request.interval,
                limit=request.limit,
            )
        except Exception as exc:  # market/connector failure — surface as unavailable
            logger.warning("Backtest candle load failed for %s: %s", request.symbol, exc)
            raise BacktestDataUnavailable(str(exc)) from exc

        candles: list[Candle] = []
        for row in ohlcv:
            try:
                candles.append(
                    Candle(
                        timestamp=row.timestamp,
                        open=Decimal(str(row.open)),
                        high=Decimal(str(row.high)),
                        low=Decimal(str(row.low)),
                        close=Decimal(str(row.close)),
                        volume=Decimal(str(row.volume)),
                    )
                )
            except (InvalidOperation, ValueError):
                continue
        candles.sort(key=lambda c: c.timestamp)
        return candles

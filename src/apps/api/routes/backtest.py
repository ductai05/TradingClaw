"""TradingClaw-Backtest endpoints — run a strategy over history + retrieve results."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.backtest import (
    BacktestRequest,
    BacktestResultResponse,
    BacktestResultSummary,
)
from src.apps.services.backtest_service import (
    BacktestDataUnavailable,
    BacktestResultNotFound,
    BacktestService,
)

router = APIRouter(prefix="/backtest", tags=["Backtest Agent"])


def _get_service(request: Request) -> BacktestService:
    from src.apps.dependencies.supabase import get_supabase_client
    from src.apps.repositories.backtest_repository import BacktestRepository

    return BacktestService(
        request.app.state.market_data_service,
        BacktestRepository(get_supabase_client()),
    )


@router.post("/run", response_model=BacktestResultResponse, status_code=status.HTTP_201_CREATED)
async def run_backtest(
    body: BacktestRequest,
    user_id: UUID = Depends(get_current_user),
    service: BacktestService = Depends(_get_service),
) -> BacktestResultResponse:
    """Replay a strategy over historical candles and persist the result."""
    try:
        return await service.run(user_id, body)
    except BacktestDataUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Historical data unavailable: {exc}",
        ) from exc


@router.get("/results", response_model=list[BacktestResultSummary])
async def list_backtest_results(
    user_id: UUID = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    service: BacktestService = Depends(_get_service),
) -> list[BacktestResultSummary]:
    """List the authenticated user's backtest runs (most recent first)."""
    return await service.list_results(user_id, limit=limit, offset=offset)


@router.get("/results/{result_id}", response_model=BacktestResultResponse)
async def get_backtest_result(
    result_id: UUID,
    user_id: UUID = Depends(get_current_user),
    service: BacktestService = Depends(_get_service),
) -> BacktestResultResponse:
    """Retrieve a single backtest run (full trade log + equity curve)."""
    try:
        return await service.get_result(user_id, result_id)
    except BacktestResultNotFound as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Backtest result not found",
        ) from exc

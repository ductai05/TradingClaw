"""Phase E0 dashboard backend/data preparation endpoints."""

from __future__ import annotations

import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request

from src.apps.core.config import get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.dependencies.supabase import get_supabase_client
from src.apps.repositories.portfolio_repository import PortfolioRepository
from src.apps.repositories.news_repository import NewsRepository
from src.apps.services.news_service import NewsService
from src.apps.schemas.news import DashboardNewsResponse
from src.apps.schemas.dashboard import (
    DashboardAlertsResponse,
    DashboardBackendStatusResponse,
    DashboardBotStatusResponse,
    DashboardMarketTrendResponse,
    DashboardPortfolioHistoryResponse,
    DashboardPortfolioResponse,
    DashboardRecentActivityResponse,
)
from src.apps.services.dashboard_service import DashboardService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _get_portfolio_repository(request: Request) -> PortfolioRepository | None:
    repository = getattr(request.app.state, "portfolio_repository", None)
    if repository is not None:
        return repository
    try:
        repository = PortfolioRepository(get_supabase_client())
    except Exception:
        return None
    request.app.state.portfolio_repository = repository
    return repository


def _get_service(
    request: Request,
    portfolio_repository: PortfolioRepository | None = Depends(_get_portfolio_repository),
) -> DashboardService:
    return DashboardService(
        portfolio_repository=portfolio_repository,
        market_data_service=getattr(request.app.state, "market_data_service", None),
        sandbox_service=getattr(request.app.state, "binance_sandbox_service", None),
        simulation_store=getattr(request.app.state, "simulation_store", None),
        app_state=request.app.state,
    )


@router.get(
    "/portfolio",
    response_model=DashboardPortfolioResponse,
    summary="Get dashboard portfolio summary",
)
async def get_portfolio(
    user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardPortfolioResponse:
    """Return current-user portfolio summary or an explicit unavailable state."""
    return await service.get_portfolio(user_id)


@router.get(
    "/portfolio/history",
    response_model=DashboardPortfolioHistoryResponse,
    summary="Get dashboard portfolio history",
)
async def get_portfolio_history(
    limit: Annotated[int, Query(ge=1, le=365)] = 30,
    user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardPortfolioHistoryResponse:
    """Return current-user portfolio history points when snapshots exist."""
    return await service.get_portfolio_history(user_id, limit=limit)


@router.get(
    "/market-trend/{symbol}",
    response_model=DashboardMarketTrendResponse,
    summary="Get dashboard market trend",
)
async def get_market_trend(
    symbol: str,
    interval: Annotated[str, Query(description="Kline interval")] = "1h",
    limit: Annotated[int, Query(ge=1, le=200)] = 48,
    _user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardMarketTrendResponse:
    """Return real ticker/OHLCV trend data and unsupported ML/news states."""
    return await service.get_market_trend(
        symbol=symbol,
        interval=interval,
        limit=limit,
    )


@router.get(
    "/bot-status",
    response_model=DashboardBotStatusResponse,
    summary="Get dashboard bot simulation status",
)
async def get_bot_status(
    user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardBotStatusResponse:
    """Return current-user in-memory simulation status for dashboard widgets."""
    return service.get_bot_status(user_id)


@router.get(
    "/alerts",
    response_model=DashboardAlertsResponse,
    summary="Get dashboard simulation/system alerts",
)
async def get_alerts(
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardAlertsResponse:
    """Return current-user simulation/system alerts only."""
    return service.get_alerts(user_id, limit=limit)


@router.get(
    "/recent-activity",
    response_model=DashboardRecentActivityResponse,
    summary="Get dashboard sandbox order activity",
)
async def get_recent_activity(
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
    user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardRecentActivityResponse:
    """Return current-user Binance Spot Testnet sandbox order activity."""
    return await service.get_recent_activity(user_id, limit=limit)


@router.get(
    "/status",
    response_model=DashboardBackendStatusResponse,
    summary="Get dashboard backend/component status",
)
async def get_status(
    _user_id: UUID = Depends(get_current_user),
    service: DashboardService = Depends(_get_service),
) -> DashboardBackendStatusResponse:
    """Return backend component status and explicit unsupported fields."""
    return service.get_backend_status()


def _get_news_service(request: Request) -> NewsService:
    service = getattr(request.app.state, "news_service", None)
    if service is not None:
        return service
    client = get_supabase_client()
    repository = NewsRepository(client)
    ml_client = getattr(request.app.state, "ml_client", None)
    settings = get_settings()
    service = NewsService(repository, ml_client=ml_client, settings=settings)
    request.app.state.news_service = service
    return service


@router.get(
    "/news",
    response_model=DashboardNewsResponse,
    summary="Get dashboard financial news feed",
)
async def get_news(
    limit: Annotated[int, Query(ge=1, le=50)] = 15,
    _user_id: UUID = Depends(get_current_user),
    news_service: NewsService = Depends(_get_news_service),
) -> DashboardNewsResponse:
    """Return latest financial news articles processed and scored on the backend."""
    try:
        articles = await news_service.get_latest_news(limit=limit)
        state = "available" if articles else "empty"
        return DashboardNewsResponse(state=state, articles=articles)
    except Exception as exc:
        logger.exception("Failed to load dashboard news: %s", exc)
        return DashboardNewsResponse(
            state="unavailable",
            articles=[],
            message=f"Failed to fetch news from backend: {str(exc)}"
        )

"""Phase F0 backend-mediated ML gateway routes."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.apps.core.config import Settings, get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.repositories.ml_history_repository import MLHistoryRepository
from src.apps.schemas.binance_sandbox import normalize_binance_symbol
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosForecastRequest,
    KronosForecastResponse,
    MLAnomalyHistoryResponse,
    MLAnomalySeverity,
    MLForecastHistoryResponse,
    MLHistoryModelFamily,
    MLHistoryStatus,
    MLHistoryTimeframe,
    MLStatusResponse,
    MLSentimentHistoryResponse,
    MLSentimentSourceType,
    MLModelRunHistoryResponse,
    MLVisibility,
)
from src.apps.services.ml_client import MLClient
from src.apps.services.ml_history_service import MLHistoryService

router = APIRouter(prefix="/ml", tags=["ML Gateway"])


def _get_client(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> MLClient:
    client = getattr(request.app.state, "ml_client", None)
    if client is not None:
        return client
    client = MLClient(settings=settings)
    request.app.state.ml_client = client
    return client


def _get_history_service(request: Request) -> MLHistoryService:
    service = getattr(request.app.state, "ml_history_service", None)
    if service is not None:
        return service
    repository = MLHistoryRepository()
    service = MLHistoryService(repository)
    request.app.state.ml_history_service = service
    return service


def _symbol_filter(symbol: str | None) -> str | None:
    if symbol is None:
        return None
    try:
        return normalize_binance_symbol(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get(
    "/status",
    response_model=MLStatusResponse,
    summary="Get backend-mediated ML service status",
)
async def get_ml_status(
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> MLStatusResponse:
    """Return sanitized ML gateway and model availability state."""
    return await client.get_status()


@router.post(
    "/kronos/forecast",
    response_model=KronosForecastResponse,
    summary="Run a backend-mediated Kronos forecast",
)
async def forecast_kronos(
    payload: KronosForecastRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> KronosForecastResponse:
    """Return sanitized Kronos forecast points without trading advice."""
    return await client.forecast_kronos(payload)


@router.post(
    "/finbert/sentiment",
    response_model=FinBertSentimentResponse,
    summary="Run backend-mediated FinBERT sentiment scoring",
)
async def score_finbert_sentiment(
    payload: FinBertSentimentRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> FinBertSentimentResponse:
    """Return sanitized FinBERT label and scores without echoing raw text."""
    return await client.analyze_finbert(payload)


@router.post(
    "/isolation-forest/anomaly",
    response_model=IsolationForestAnomalyResponse,
    summary="Run backend-mediated Isolation Forest anomaly detection",
)
async def detect_isolation_forest_anomaly(
    payload: IsolationForestAnomalyRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> IsolationForestAnomalyResponse:
    """Return sanitized anomaly state for a validated feature vector."""
    return await client.detect_isolation_forest(payload)


@router.get(
    "/history/runs",
    response_model=MLModelRunHistoryResponse,
    summary="List persisted ML model run history",
)
async def list_ml_model_runs(
    model_family: MLHistoryModelFamily | None = None,
    status: MLHistoryStatus | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLModelRunHistoryResponse:
    """Return public-market and current-user private ML model runs only."""
    return await service.list_model_runs(
        user_id,
        model_family=model_family,
        status=status,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/kronos/forecasts",
    response_model=MLForecastHistoryResponse,
    summary="List persisted Kronos forecast history",
)
async def list_kronos_forecasts(
    symbol: str | None = None,
    timeframe: MLHistoryTimeframe | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLForecastHistoryResponse:
    """Return safe Kronos forecast records with stale and advisory metadata."""
    return await service.list_forecasts(
        user_id,
        symbol=_symbol_filter(symbol),
        timeframe=timeframe,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/finbert/sentiment",
    response_model=MLSentimentHistoryResponse,
    summary="List persisted FinBERT sentiment history",
)
async def list_finbert_sentiment(
    symbol: str | None = None,
    source_type: MLSentimentSourceType | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLSentimentHistoryResponse:
    """Return sanitized sentiment labels and source references without raw text."""
    return await service.list_sentiment(
        user_id,
        symbol=_symbol_filter(symbol),
        source_type=source_type,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/isolation-forest/anomalies",
    response_model=MLAnomalyHistoryResponse,
    summary="List persisted Isolation Forest anomaly history",
)
async def list_isolation_forest_anomalies(
    symbol: str | None = None,
    timeframe: MLHistoryTimeframe | None = None,
    severity: MLAnomalySeverity | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLAnomalyHistoryResponse:
    """Return safe anomaly records scoped to public market and owner-private rows."""
    return await service.list_anomalies(
        user_id,
        symbol=_symbol_filter(symbol),
        timeframe=timeframe,
        severity=severity,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )

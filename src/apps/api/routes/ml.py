"""Phase F0 backend-mediated ML gateway routes."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Request

from src.apps.core.config import Settings, get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosForecastRequest,
    KronosForecastResponse,
    MLStatusResponse,
)
from src.apps.services.ml_client import MLClient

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

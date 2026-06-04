"""AI signal endpoints."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.apps.core.config import Settings, get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.signals import (
    ApiError,
    OrderPreviewRequest,
    OrderPreviewResponse,
    SignalExplanationResponse,
    SignalListResponse,
)
from src.apps.services.kronos_signal_service import KronosSignalService, SignalNotFoundError
from src.apps.services.signal_explainer_service import SignalExplainerService
from src.apps.services.signal_order_service import SignalOrderService

router = APIRouter(prefix="/signals", tags=["signals"])


def _get_signal_service(request: Request) -> KronosSignalService:
    return request.app.state.kronos_signal_service


def _get_explainer_service(request: Request) -> SignalExplainerService:
    return request.app.state.signal_explainer_service


def _get_order_service(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> SignalOrderService:
    existing = getattr(request.app.state, "signal_order_service", None)
    if existing is not None:
        return existing
    return SignalOrderService(request.app.state.kronos_signal_service, settings)


@router.get(
    "",
    response_model=SignalListResponse,
    responses={401: {"model": ApiError, "description": "Missing or invalid JWT"}},
)
async def list_signals(
    asset_symbol: Annotated[str, Query(min_length=1)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    user_id: UUID = Depends(get_current_user),
    service: KronosSignalService = Depends(_get_signal_service),
) -> SignalListResponse:
    items = service.list_latest(asset_symbol=asset_symbol, limit=limit, user_id=user_id)
    return SignalListResponse(items=items, total=len(items))


@router.get(
    "/{signal_id}/explanation",
    response_model=SignalExplanationResponse,
    responses={
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Signal not found"},
    },
)
async def get_signal_explanation(
    signal_id: UUID,
    user_id: UUID = Depends(get_current_user),
    signal_service: KronosSignalService = Depends(_get_signal_service),
    explainer_service: SignalExplainerService = Depends(_get_explainer_service),
) -> SignalExplanationResponse:
    try:
        signal = signal_service.get(signal_id, user_id=user_id)
    except SignalNotFoundError:
        raise HTTPException(status_code=404, detail="Signal not found")
    return explainer_service.get_or_create(signal)


@router.post(
    "/{signal_id}/order-preview",
    response_model=OrderPreviewResponse,
    responses={
        400: {"model": ApiError, "description": "Invalid preview request"},
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Signal not found"},
    },
)
async def create_signal_order_preview(
    signal_id: UUID,
    body: OrderPreviewRequest,
    user_id: UUID = Depends(get_current_user),
    service: SignalOrderService = Depends(_get_order_service),
) -> OrderPreviewResponse:
    try:
        return service.preview_order(signal_id=signal_id, user_id=user_id, request=body)
    except SignalNotFoundError:
        raise HTTPException(status_code=404, detail="Signal not found")

"""Phase 3A monitor status and alert endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.bot_engine import AlertListResponse, MonitorStatusResponse
from src.apps.services.monitor_service import MonitorService
from src.apps.services.simulation_store import SimulationStore

router = APIRouter(prefix="/monitor", tags=["Monitor Agent"])


def _get_store(request: Request) -> SimulationStore:
    return request.app.state.simulation_store


def _get_service(
    request: Request,
    store: SimulationStore = Depends(_get_store),
) -> MonitorService:
    return MonitorService(store, request.app.state)


@router.get("/status", response_model=MonitorStatusResponse)
async def get_status(
    user_id: UUID = Depends(get_current_user),
    service: MonitorService = Depends(_get_service),
) -> MonitorStatusResponse:
    return service.get_status(user_id)


@router.get("/alerts", response_model=AlertListResponse)
async def get_alerts(
    limit: int = Query(default=50, ge=1, le=200),
    user_id: UUID = Depends(get_current_user),
    service: MonitorService = Depends(_get_service),
) -> AlertListResponse:
    return service.get_alerts(user_id, limit=limit)

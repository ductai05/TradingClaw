"""GET /health — public health-check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from src.apps.core.config import Settings, get_settings
from src.apps.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return backend status and current environment."""
    return HealthResponse(status="healthy", environment=settings.ENVIRONMENT)

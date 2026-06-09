"""GET /health — public health-check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from src.apps.core.config import Settings, get_settings
from src.apps.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    """Return backend status, environment, and ML gateway connectivity."""
    ml_client = getattr(request.app.state, "ml_client", None)
    if ml_client is None:
        from src.apps.services.ml_client import MLClient
        ml_client = MLClient(settings=settings)
        request.app.state.ml_client = ml_client

    ml_status = "unavailable"
    ml_message = "ML client not initialized."

    import asyncio
    try:
        status_res = await asyncio.wait_for(ml_client.get_status(), timeout=1.5)
        ml_status = status_res.state
        if status_res.state in ("available", "degraded"):
            active_models = []
            if status_res.kronos.state == "available":
                active_models.append("Kronos")
            if status_res.finbert.state == "available":
                active_models.append("FinBERT")
            if status_res.isolation_forest.state == "available":
                active_models.append("Isolation Forest")
            ml_message = ", ".join(active_models) if active_models else "None"
        else:
            ml_message = status_res.message or "One or more ML models are unavailable."
    except asyncio.TimeoutError:
        ml_status = "timeout"
        ml_message = "ML status check timed out."
    except Exception as exc:
        ml_message = f"Error checking ML status: {str(exc)}"

    return HealthResponse(
        status="healthy",
        environment=settings.ENVIRONMENT,
        ml_status=ml_status,
        ml_message=ml_message,
    )

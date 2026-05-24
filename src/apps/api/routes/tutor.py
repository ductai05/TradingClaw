"""Phase 3A rule-based tutor endpoint."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.bot_engine import TutorExplanation, TutorRequest
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.tutor_service import (
    AlertNotFoundError,
    TutorService,
    UnknownTopicError,
)

router = APIRouter(prefix="/tutor", tags=["Tutor Agent"])


def _get_store(request: Request) -> SimulationStore:
    return request.app.state.simulation_store


def _get_service(store: SimulationStore = Depends(_get_store)) -> TutorService:
    return TutorService(store)


@router.post("/explain", response_model=TutorExplanation)
async def explain(
    body: TutorRequest,
    user_id: UUID = Depends(get_current_user),
    service: TutorService = Depends(_get_service),
) -> TutorExplanation:
    try:
        return service.explain(user_id, body.topic, body.alert_id)
    except UnknownTopicError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except AlertNotFoundError:
        raise HTTPException(status_code=404, detail="Alert not found")

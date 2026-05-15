from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_agent_result_service
from app.schemas.agent_results import AgentResultCreate, AgentResultResponse
from app.services.agent_results import AgentResultService
from app.services.exceptions import ResourceNotFoundError


router = APIRouter(prefix="/agent-outputs", tags=["agent-outputs"])
AGENT_TYPES = {"insight", "monitor", "tutor", "backtest", "riskguard"}


def _agent_name(agent_type: str) -> str:
    normalized = agent_type.lower()
    if normalized not in AGENT_TYPES:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent output type not found.")
    return normalized


@router.post("/{agent_type}", response_model=AgentResultResponse, status_code=status.HTTP_201_CREATED)
def create_agent_output(
    agent_type: str,
    payload: AgentResultCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> dict:
    data = payload.model_copy(update={"agent_name": _agent_name(agent_type)})
    return service.create_for_user(current_user.user_id, data)


@router.get("/{agent_type}", response_model=list[AgentResultResponse])
def list_agent_outputs(
    agent_type: str,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
    asset_symbol: str | None = Query(default=None, max_length=32),
    limit: int = Query(default=50, ge=1, le=100),
) -> list[dict]:
    return service.list_for_user(current_user.user_id, asset_symbol, limit, _agent_name(agent_type))


@router.get("/{agent_type}/{result_id}", response_model=AgentResultResponse)
def read_agent_output(
    agent_type: str,
    result_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> dict:
    try:
        row = service.get_for_user(current_user.user_id, result_id)
    except ResourceNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    if row["agent_name"] != _agent_name(agent_type):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent result not found.")
    return row

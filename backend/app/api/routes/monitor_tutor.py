from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_agent_result_service
from app.schemas.agent_results import AgentResultCreate, AgentResultResponse
from app.services.agent_results import AgentResultService


router = APIRouter(tags=["monitor-tutor"])


@router.post("/monitor/trigger", response_model=AgentResultResponse, status_code=status.HTTP_201_CREATED)
def trigger_monitor(
    payload: AgentResultCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> dict:
    data = payload.model_copy(update={"agent_name": "monitor"})
    return service.create_for_user(current_user.user_id, data)


@router.get("/monitor", response_model=list[AgentResultResponse])
def list_monitor(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> list[dict]:
    return [row for row in service.list_for_user(current_user.user_id) if row["agent_name"] == "monitor"]


@router.post("/tutor/trigger", response_model=AgentResultResponse, status_code=status.HTTP_201_CREATED)
def trigger_tutor(
    payload: AgentResultCreate,
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> dict:
    data = payload.model_copy(update={"agent_name": "tutor"})
    return service.create_for_user(current_user.user_id, data)


@router.get("/tutor", response_model=list[AgentResultResponse])
def list_tutor(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> list[dict]:
    return [row for row in service.list_for_user(current_user.user_id) if row["agent_name"] == "tutor"]

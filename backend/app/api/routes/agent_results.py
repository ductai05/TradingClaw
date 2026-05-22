from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_agent_result_service, verify_agent_ingest_api_key
from app.schemas.agent_results import AgentResultCreate, AgentResultResponse
from app.services.agent_results import AgentResultService


router = APIRouter(prefix="/agent-results", tags=["agent-results"])


@router.post(
    "",
    response_model=AgentResultResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_agent_ingest_api_key)],
)
def submit_agent_result(
    payload: AgentResultCreate,
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
) -> dict:
    return service.submit_result(payload)


@router.get("/me", response_model=list[AgentResultResponse])
def list_my_agent_results(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    service: Annotated[AgentResultService, Depends(get_agent_result_service)],
    asset_symbol: str | None = Query(default=None, max_length=32),
    limit: int = Query(default=50, ge=1, le=100),
) -> list[dict]:
    return service.list_for_user(current_user.user_id, asset_symbol, limit)

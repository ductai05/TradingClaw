"""Agent-result endpoints — ingestion + user retrieval."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from src.apps.dependencies.agent_auth import verify_agent_api_key
from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.agent_results import AgentResultCreate, AgentResultResponse
from src.apps.services.agent_result_service import AgentResultService

router = APIRouter(prefix="/agent-results", tags=["agent-results"])


def _get_service() -> AgentResultService:
    from src.apps.dependencies.supabase import get_supabase_client
    from src.apps.repositories.agent_result_repository import AgentResultRepository

    return AgentResultService(AgentResultRepository(get_supabase_client()))


@router.post(
    "",
    response_model=AgentResultResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_agent_api_key)],
)
async def ingest_agent_result(
    body: AgentResultCreate,
    service: AgentResultService = Depends(_get_service),
) -> AgentResultResponse:
    """Receive an analysis result from a LangGraph agent."""
    return await service.ingest_result(body)


@router.get("/me", response_model=list[AgentResultResponse])
async def get_my_agent_results(
    user_id: UUID = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    service: AgentResultService = Depends(_get_service),
) -> list[AgentResultResponse]:
    """Retrieve agent results scoped to the authenticated user."""
    return await service.list_results(user_id, limit=limit, offset=offset)

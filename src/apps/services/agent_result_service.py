"""Agent-result ingestion and retrieval logic."""

from __future__ import annotations

from uuid import UUID

from src.apps.schemas.agent_results import AgentResultCreate, AgentResultResponse


class AgentResultService:
    """Store and retrieve AI analysis results from LangGraph agents."""

    def __init__(self, repository) -> None:
        self._repo = repository

    async def ingest_result(self, data: AgentResultCreate) -> AgentResultResponse:
        payload = data.model_dump()
        payload["user_id"] = str(payload["user_id"])
        row = await self._repo.create(payload)
        return AgentResultResponse(**row)

    async def list_results(
        self, user_id: UUID, *, limit: int = 50, offset: int = 0
    ) -> list[AgentResultResponse]:
        rows = await self._repo.list_by_user_id(user_id, limit=limit, offset=offset)
        return [AgentResultResponse(**r) for r in rows]

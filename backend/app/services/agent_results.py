from __future__ import annotations

from uuid import UUID

from app.repositories.agent_results import AgentResultRepository
from app.schemas.agent_results import AgentResultCreate


class AgentResultService:
    def __init__(self, repository: AgentResultRepository) -> None:
        self._repository = repository

    def submit_result(self, payload: AgentResultCreate) -> dict:
        return self._repository.create(payload.model_dump(mode="json"))

    def list_for_user(
        self,
        user_id: UUID,
        asset_symbol: str | None = None,
        limit: int = 50,
    ) -> list[dict]:
        normalized_symbol = asset_symbol.strip().upper() if asset_symbol else None
        safe_limit = min(max(limit, 1), 100)
        return self._repository.list_by_user_id(str(user_id), normalized_symbol, safe_limit)

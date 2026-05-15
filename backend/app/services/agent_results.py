from __future__ import annotations

from uuid import UUID

from app.repositories.agent_results import AgentResultRepository
from app.schemas.agent_results import AgentResultCreate
from app.services.exceptions import ResourceNotFoundError


class AgentResultService:
    def __init__(self, repository: AgentResultRepository) -> None:
        self._repository = repository

    def submit_result(self, payload: AgentResultCreate) -> dict:
        return self._repository.create(payload.model_dump(mode="json"))

    def create_for_user(self, user_id: UUID, payload: AgentResultCreate) -> dict:
        data = payload.model_dump(mode="json")
        data["user_id"] = str(user_id)
        return self._repository.create(data)

    def get_for_user(self, user_id: UUID, result_id: UUID) -> dict:
        row = self._repository.get_by_id_for_user(str(user_id), str(result_id))
        if not row:
            raise ResourceNotFoundError("Agent result not found.")
        return row

    def list_for_user(
        self,
        user_id: UUID,
        asset_symbol: str | None = None,
        limit: int = 50,
        agent_name: str | None = None,
    ) -> list[dict]:
        normalized_symbol = asset_symbol.strip().upper() if asset_symbol else None
        safe_limit = min(max(limit, 1), 100)
        return self._repository.list_by_user_id(str(user_id), normalized_symbol, agent_name, safe_limit)

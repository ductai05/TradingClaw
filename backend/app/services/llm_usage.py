from __future__ import annotations

from uuid import UUID

from app.core.config import Settings
from app.repositories.llm_usage import LLMUsageRepository
from app.schemas.llm_usage import LLMUsageCreate
from app.services.quota import QuotaService


class LLMUsageService:
    def __init__(self, repository: LLMUsageRepository, settings: Settings) -> None:
        self._repository = repository
        self._settings = settings
        self._quota = QuotaService(settings.monthly_llm_budget_usd)

    def log_usage(self, user_id: UUID, payload: LLMUsageCreate) -> dict:
        data = payload.model_dump(mode="json")
        data["user_id"] = str(user_id)
        data["total_tokens"] = payload.prompt_tokens + payload.completion_tokens
        return self._repository.create(data)

    def summary(self, user_id: UUID | None = None) -> dict:
        rows = self._repository.list_by_user(str(user_id)) if user_id else self._repository.list_all()
        cost = sum(float(row.get("estimated_cost") or 0) for row in rows)
        tokens = sum(int(row.get("total_tokens") or 0) for row in rows)
        budget = self._settings.monthly_llm_budget_usd
        decision = self._quota.evaluate(cost)
        return {
            "total_tokens": tokens,
            "estimated_cost": cost,
            "monthly_budget": budget,
            "quota_status": decision.status,
            "quota_action": decision.action,
            "quota_warning": decision.warning,
        }

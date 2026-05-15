from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

from app.core.config import Settings
from app.repositories.llm_usage import LLMUsageRepository
from app.schemas.llm_usage import LLMUsageCreate
from app.services.llm_usage import LLMUsageService


class InMemoryLLMUsageRepository(LLMUsageRepository):
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def create(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.rows.append(row)
        return row

    def list_by_user(self, user_id: str) -> list[dict]:
        return [row for row in self.rows if row["user_id"] == user_id]

    def list_all(self) -> list[dict]:
        return self.rows


def test_llm_usage_logs_tokens_and_warns_at_budget_threshold() -> None:
    repository = InMemoryLLMUsageRepository()
    service = LLMUsageService(repository, Settings(monthly_llm_budget_usd=1.0))
    user_id = UUID("11111111-1111-1111-1111-111111111111")

    row = service.log_usage(
        user_id,
        LLMUsageCreate(
            provider="anthropic",
            model="claude-sonnet-4-6",
            prompt_tokens=100,
            completion_tokens=50,
            estimated_cost=0.8,
            request_id="req-1",
            agent_type="monitor",
        ),
    )
    summary = service.summary(user_id)

    assert row["total_tokens"] == 150
    assert summary["quota_status"] == "warning"
    assert summary["quota_action"] == "downgrade"
    assert summary["quota_warning"] == "Monthly LLM budget is at least 80% used."

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class QuotaDecision:
    status: str
    action: str
    warning: str | None = None


class QuotaService:
    def __init__(self, monthly_budget: float) -> None:
        self._monthly_budget = monthly_budget

    def evaluate(self, estimated_cost: float) -> QuotaDecision:
        if self._monthly_budget <= 0:
            return QuotaDecision(status="blocked", action="block", warning="Monthly LLM budget is not configured.")
        if estimated_cost >= self._monthly_budget:
            return QuotaDecision(status="blocked", action="block", warning="Monthly LLM budget exceeded.")
        if estimated_cost >= self._monthly_budget * 0.8:
            return QuotaDecision(status="warning", action="downgrade", warning="Monthly LLM budget is at least 80% used.")
        return QuotaDecision(status="ok", action="allow")

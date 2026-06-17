"""LLM token cost calculation and persistence."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from src.apps.schemas.llm_usage import LLMTokenLogCreate, LLMUsageRecord


MODEL_PRICING_PER_1M: dict[str, tuple[Decimal, Decimal]] = {
    "llama-3.1-70b-versatile": (Decimal("0.59"), Decimal("0.79")),
    "gpt-4o-mini": (Decimal("0.15"), Decimal("0.60")),
}
DEFAULT_PRICING_PER_1M = (Decimal("0"), Decimal("0"))
_ONE_MILLION = Decimal("1000000")
_COST_QUANT = Decimal("0.0000000001")


class LLMTokenLoggingService:
    """Calculate token costs and write request-scoped usage rows."""

    def __init__(self, repository) -> None:
        self._repository = repository

    def calculate_cost(
        self,
        *,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
    ) -> Decimal:
        input_rate, output_rate = MODEL_PRICING_PER_1M.get(
            model_name,
            DEFAULT_PRICING_PER_1M,
        )
        raw = (
            Decimal(prompt_tokens) * input_rate
            + Decimal(completion_tokens) * output_rate
        ) / _ONE_MILLION
        return raw.quantize(_COST_QUANT, rounding=ROUND_HALF_UP)

    def usage_record_from_response(
        self,
        *,
        model_name: str,
        payload: dict,
    ) -> LLMUsageRecord | None:
        usage = payload.get("usage")
        if not isinstance(usage, dict):
            return None
        prompt_tokens = usage.get("prompt_tokens")
        completion_tokens = usage.get("completion_tokens")
        if prompt_tokens is None or completion_tokens is None:
            return None
        return LLMUsageRecord(
            model_name=str(payload.get("model") or model_name),
            prompt_tokens=int(prompt_tokens),
            completion_tokens=int(completion_tokens),
        )

    async def log_records(
        self,
        *,
        user_id: UUID | None,
        records: list[LLMUsageRecord],
    ) -> list[dict]:
        rows: list[dict] = []
        for record in records:
            total_tokens = record.prompt_tokens + record.completion_tokens
            entry = LLMTokenLogCreate(
                user_id=user_id,
                model_name=record.model_name,
                prompt_tokens=record.prompt_tokens,
                completion_tokens=record.completion_tokens,
                total_tokens=total_tokens,
                cost=self.calculate_cost(
                    model_name=record.model_name,
                    prompt_tokens=record.prompt_tokens,
                    completion_tokens=record.completion_tokens,
                ),
                timestamp=datetime.now(timezone.utc),
            )
            rows.append(await self._repository.create(entry))
        return rows

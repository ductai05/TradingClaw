"""LLM token cost calculation and persistence."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from src.apps.core.config import Settings, get_settings
from src.apps.schemas.llm_usage import LLMTokenLogCreate, LLMUsageRecord


_ONE_MILLION = Decimal("1000000")
_COST_QUANT = Decimal("0.0000000001")


def _decimal_setting(value: str) -> Decimal:
    try:
        return Decimal(str(value))
    except Exception:  # noqa: BLE001
        return Decimal("0")


class LLMTokenLoggingService:
    """Calculate token costs and write request-scoped usage rows."""

    def __init__(self, repository, settings: Settings | None = None) -> None:
        self._repository = repository
        self._settings = settings or get_settings()

    def calculate_cost(
        self,
        *,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
    ) -> Decimal:
        del model_name  # Gemini pricing is deployment-configured, not model-hardcoded.
        input_rate = _decimal_setting(self._settings.LLM_DEFAULT_INPUT_COST_PER_1M)
        output_rate = _decimal_setting(self._settings.LLM_DEFAULT_OUTPUT_COST_PER_1M)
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
        usage = payload.get("usageMetadata")
        if not isinstance(usage, dict):
            return None
        prompt_tokens = usage.get("promptTokenCount")
        completion_tokens = usage.get("candidatesTokenCount")
        if prompt_tokens is None or completion_tokens is None:
            return None
        return LLMUsageRecord(
            model_name=model_name,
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

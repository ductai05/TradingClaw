"""Unit tests for the LLM token logging service."""

from __future__ import annotations

from decimal import Decimal

from src.apps.services.llm_token_logging_service import LLMTokenLoggingService
from src.apps.tests.conftest import _build_test_settings


def test_calculate_cost_uses_configured_default_rates():
    settings = _build_test_settings(
        LLM_DEFAULT_INPUT_COST_PER_1M="2.0",
        LLM_DEFAULT_OUTPUT_COST_PER_1M="6.0",
    )
    service = LLMTokenLoggingService(repository=object(), settings=settings)

    assert service.calculate_cost(
        model_name="gemini-2.5-flash",
        prompt_tokens=1000,
        completion_tokens=500,
    ) == Decimal("0.0050000000")


def test_calculate_cost_does_not_apply_legacy_non_gemini_prices():
    settings = _build_test_settings(
        LLM_DEFAULT_INPUT_COST_PER_1M="0",
        LLM_DEFAULT_OUTPUT_COST_PER_1M="0",
    )
    service = LLMTokenLoggingService(repository=object(), settings=settings)

    assert service.calculate_cost(
        model_name="gpt-4o-mini",
        prompt_tokens=1_000_000,
        completion_tokens=1_000_000,
    ) == Decimal("0E-10")


def test_usage_record_from_response_reads_gemini_usage_metadata():
    service = LLMTokenLoggingService(repository=object())

    record = service.usage_record_from_response(
        model_name="gemini-2.5-flash",
        payload={
            "usageMetadata": {
                "promptTokenCount": 11,
                "candidatesTokenCount": 13,
            },
        },
    )

    assert record is not None
    assert record.model_name == "gemini-2.5-flash"
    assert record.prompt_tokens == 11
    assert record.completion_tokens == 13

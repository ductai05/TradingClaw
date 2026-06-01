"""Tests for request-scoped LLM token usage logging."""

from __future__ import annotations

from decimal import Decimal

import pytest
from fastapi import Depends

from src.apps.dependencies.auth import get_current_user
from src.apps.middleware.llm_usage_logging import record_llm_usage
from src.apps.services.llm_token_logging_service import LLMTokenLoggingService
from src.apps.tests.conftest import USER_A_ID


class FakeLLMTokenLogRepository:
    def __init__(self) -> None:
        self.entries = []

    async def create(self, entry):
        self.entries.append(entry)
        return entry.model_dump(mode="json")


def test_llm_cost_calculation_uses_prompt_and_completion_allocations():
    service = LLMTokenLoggingService(FakeLLMTokenLogRepository())
    cost = service.calculate_cost(
        model_name="llama-3.1-70b-versatile",
        prompt_tokens=100,
        completion_tokens=50,
    )
    assert cost == Decimal("0.0000985000")


def test_llm_usage_parses_openai_style_response_payload():
    service = LLMTokenLoggingService(FakeLLMTokenLogRepository())
    record = service.usage_record_from_response(
        model_name="fallback-model",
        payload={
            "model": "gpt-4o-mini",
            "usage": {"prompt_tokens": 10, "completion_tokens": 5},
        },
    )
    assert record.model_name == "gpt-4o-mini"
    assert record.prompt_tokens == 10
    assert record.completion_tokens == 5


def test_llm_usage_missing_usage_payload_is_noop():
    service = LLMTokenLoggingService(FakeLLMTokenLogRepository())
    assert service.usage_record_from_response(model_name="gpt-4o-mini", payload={}) is None


@pytest.mark.asyncio
async def test_llm_usage_middleware_logs_tokens_for_authenticated_request(
    async_client,
    test_app,
    auth_headers,
):
    repo = FakeLLMTokenLogRepository()
    test_app.state.llm_token_log_service = LLMTokenLoggingService(repo)

    @test_app.get("/test/llm-usage")
    async def fake_llm_route(user_id=Depends(get_current_user)):
        record_llm_usage(
            model_name="llama-3.1-70b-versatile",
            prompt_tokens=100,
            completion_tokens=50,
        )
        return {"user_id": str(user_id)}

    response = await async_client.get("/test/llm-usage", headers=auth_headers)

    assert response.status_code == 200
    assert len(repo.entries) == 1
    entry = repo.entries[0]
    assert entry.user_id == USER_A_ID
    assert entry.model_name == "llama-3.1-70b-versatile"
    assert entry.prompt_tokens == 100
    assert entry.completion_tokens == 50
    assert entry.total_tokens == 150
    assert entry.cost == Decimal("0.0000985000")
    assert "prompt" not in entry.model_dump()
    assert "completion" not in entry.model_dump()


@pytest.mark.asyncio
async def test_llm_usage_persistence_failure_preserves_response(
    async_client,
    test_app,
    auth_headers,
):
    class FailingService:
        async def log_records(self, **kwargs):
            raise RuntimeError("database unavailable")

    test_app.state.llm_token_log_service = FailingService()

    @test_app.get("/test/llm-usage-failure")
    async def fake_failing_llm_route(user_id=Depends(get_current_user)):
        record_llm_usage(
            model_name="llama-3.1-70b-versatile",
            prompt_tokens=1,
            completion_tokens=1,
        )
        return {"user_id": str(user_id)}

    response = await async_client.get("/test/llm-usage-failure", headers=auth_headers)

    assert response.status_code == 200

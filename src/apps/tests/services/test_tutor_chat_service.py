"""Unit tests for the LLM-backed TutorChatService."""

from __future__ import annotations

import httpx
import pytest

from src.apps.schemas.tutor import TutorChatMessage, TutorChatRequest
from src.apps.services.tutor_chat_service import TutorChatService
from src.apps.tests.conftest import _build_test_settings


def _no_llm_settings():
    return _build_test_settings(
        GEMINI_API_KEY="",
        GEMINI_API_KEYS="",
    )


def _llm_settings():
    return _build_test_settings(
        GEMINI_API_KEY="test-key",
        GEMINI_API_KEYS="",
        GEMINI_LLM_MODEL="test-model",
    )


def _request(**overrides) -> TutorChatRequest:
    payload = {
        "messages": [TutorChatMessage(role="user", content="What is a trailing stop?")],
    }
    payload.update(overrides)
    return TutorChatRequest(**payload)


@pytest.mark.asyncio
async def test_fallback_when_llm_not_configured():
    service = TutorChatService(settings=_no_llm_settings())
    try:
        result = await service.generate(_request())
    finally:
        await service.close()

    assert result.generated_via == "fallback"
    assert result.reply
    assert result.model_name is None
    assert result.advisory == "not_trading_advice"


@pytest.mark.asyncio
async def test_uses_llm_when_configured_and_replays_transcript():
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        import json

        body = json.loads(request.content.decode())
        captured["prompt"] = body["contents"][0]["parts"][0]["text"]
        payload = {
            "candidates": [
                {"content": {"parts": [{"text": "A trailing stop follows price by a fixed distance."}]}}
            ],
            "usageMetadata": {"promptTokenCount": 20, "candidatesTokenCount": 12},
        }
        return httpx.Response(200, json=payload)

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorChatService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(
            _request(
                messages=[
                    TutorChatMessage(role="user", content="Explain trailing stops."),
                    TutorChatMessage(role="assistant", content="Sure, ask away."),
                    TutorChatMessage(role="user", content="What is a trailing stop?"),
                ],
                symbol="btcusdt",
            )
        )
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "llm"
    assert result.reply == "A trailing stop follows price by a fixed distance."
    assert result.model_name == "test-model"
    # Full transcript + symbol context is replayed into the prompt.
    prompt = captured["prompt"]
    assert "Explain trailing stops." in prompt
    assert "BTCUSDT" in prompt
    assert prompt.rstrip().endswith("Tutor:")


@pytest.mark.asyncio
async def test_llm_error_falls_back():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, text="upstream boom")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorChatService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(_request())
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "fallback"
    assert result.reply


@pytest.mark.asyncio
async def test_blank_llm_text_falls_back():
    def handler(request: httpx.Request) -> httpx.Response:
        payload = {"candidates": [{"content": {"parts": [{"text": "   "}]}}]}
        return httpx.Response(200, json=payload)

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorChatService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(_request())
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "fallback"

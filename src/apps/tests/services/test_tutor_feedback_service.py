"""Unit tests for the LLM-backed TutorFeedbackService."""

from __future__ import annotations

import json

import httpx
import pytest

from src.apps.schemas.tutor import TutorFeedbackRequest
from src.apps.services.tutor_feedback_service import TutorFeedbackService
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


@pytest.mark.asyncio
async def test_journal_fallback_when_llm_not_configured():
    service = TutorFeedbackService(settings=_no_llm_settings())
    try:
        result = await service.generate(
            TutorFeedbackRequest(
                context="journal_feedback",
                symbol="BTCUSDT",
                emotion="greedy",
                outcome="loss",
                trade_type="long",
                notes="SECRET-NOTE-12345 chased the pump",
            )
        )
    finally:
        await service.close()

    assert result.context == "journal_feedback"
    assert result.generated_via == "fallback"
    assert result.recommendations
    # Raw notes must never be echoed back verbatim.
    assert "SECRET-NOTE-12345" not in result.feedback
    assert all("SECRET-NOTE-12345" not in r for r in result.recommendations)


@pytest.mark.asyncio
async def test_market_fallback_signal_is_neutral():
    service = TutorFeedbackService(settings=_no_llm_settings())
    try:
        result = await service.generate(
            TutorFeedbackRequest(context="market_analysis", symbol="ETHUSDT"),
            current_price=3200.0,
        )
    finally:
        await service.close()

    assert result.context == "market_analysis"
    assert result.signal == "Neutral"
    assert result.generated_via == "fallback"


@pytest.mark.asyncio
async def test_journal_uses_llm_when_configured():
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["auth"] = request.headers.get("Authorization")
        body = json.loads(request.content.decode())
        captured["prompt"] = body["contents"][0]["parts"][0]["text"]
        payload = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    {
                                        "feedback": "You let greed override your exit plan.",
                                        "recommendations": ["Predefine your exit."],
                                    }
                                )
                            }
                        ]
                    }
                }
            ],
            "usageMetadata": {"promptTokenCount": 12, "candidatesTokenCount": 8},
        }
        return httpx.Response(200, json=payload)

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorFeedbackService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(
            TutorFeedbackRequest(
                context="journal_feedback",
                notes="raw private note",
                emotion="greedy",
            )
        )
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "llm"
    assert result.feedback == "You let greed override your exit plan."
    assert result.recommendations == ["Predefine your exit."]
    assert result.model_name == "test-model"
    assert captured["url"] == (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        "test-model:generateContent?key=test-key"
    )
    assert captured["auth"] is None


@pytest.mark.asyncio
async def test_market_llm_signal_is_sanitized():
    def handler(request: httpx.Request) -> httpx.Response:
        payload = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": (
                                    "```json\n"
                                    + json.dumps(
                                        {
                                            "signal": "bullish",
                                            "feedback": "Momentum is positive.",
                                            "recommendations": ["Watch resistance."],
                                        }
                                    )
                                    + "\n```"
                                )
                            }
                        ]
                    }
                }
            ]
        }
        return httpx.Response(200, json=payload)

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorFeedbackService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(
            TutorFeedbackRequest(context="market_analysis", symbol="BTCUSDT"),
            current_price=65000.0,
        )
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "llm"
    assert result.signal == "Bullish"  # normalized capitalization
    assert result.feedback == "Momentum is positive."


@pytest.mark.asyncio
async def test_llm_error_falls_back():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, text="upstream boom")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = TutorFeedbackService(settings=_llm_settings(), http_client=client)
    try:
        result = await service.generate(
            TutorFeedbackRequest(context="journal_feedback", emotion="fearful", outcome="loss")
        )
    finally:
        await service.close()
        await client.aclose()

    assert result.generated_via == "fallback"

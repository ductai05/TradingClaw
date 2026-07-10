"""Unit tests for the server-side Gemini LLM client."""

from __future__ import annotations

import itertools
import json

import httpx
import pytest

from src.apps.middleware.llm_usage_logging import LLMUsageCollector, _collector_var
from src.apps.services.gemini_llm_client import GeminiLLMClient
from src.apps.tests.conftest import _build_test_settings


def _gemini_response(text: str) -> dict:
    return {
        "candidates": [{"content": {"parts": [{"text": text}]}}],
        "usageMetadata": {"promptTokenCount": 5, "candidatesTokenCount": 7},
    }


@pytest.mark.asyncio
async def test_generate_json_posts_to_gemini_and_records_usage():
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["authorization"] = request.headers.get("Authorization")
        captured["body"] = json.loads(request.content.decode())
        return httpx.Response(
            200,
            json=_gemini_response('```json\n{"signal":"Bullish"}\n```'),
        )

    settings = _build_test_settings(
        GEMINI_API_KEY="server-gemini-key",
        GEMINI_API_KEYS="",
        GEMINI_LLM_MODEL="gemini-test-model",
    )
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    client = GeminiLLMClient(settings=settings, http_client=http_client)
    collector = LLMUsageCollector()
    token = _collector_var.set(collector)

    try:
        result = await client.generate_json("Explain BTCUSDT.")
    finally:
        _collector_var.reset(token)
        await client.close()
        await http_client.aclose()

    assert result == ({"signal": "Bullish"}, "gemini-test-model")
    assert captured["url"] == (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        "gemini-test-model:generateContent?key=server-gemini-key"
    )
    assert captured["authorization"] is None
    body = captured["body"]
    assert body["contents"][0]["parts"][0]["text"] == "Explain BTCUSDT."
    assert collector.records[0].model_name == "gemini-test-model"
    assert collector.records[0].prompt_tokens == 5
    assert collector.records[0].completion_tokens == 7


@pytest.mark.asyncio
async def test_generate_text_returns_none_when_not_configured():
    settings = _build_test_settings(GEMINI_API_KEY="", GEMINI_API_KEYS="")
    client = GeminiLLMClient(settings=settings)
    try:
        assert await client.generate_text("hello") is None
    finally:
        await client.close()


@pytest.mark.asyncio
async def test_gemini_llm_client_round_robin_rotation():
    captured_keys = []

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        key = url.split("key=")[-1]
        captured_keys.append(key)
        return httpx.Response(
            200,
            json=_gemini_response('{"signal":"Bullish"}'),
        )

    settings = _build_test_settings(
        GEMINI_API_KEY="key-a, key-b",
        GEMINI_API_KEYS="key-c, key-b",
        GEMINI_LLM_MODEL="gemini-test-model",
    )
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    client = GeminiLLMClient(settings=settings, http_client=http_client)

    try:
        GeminiLLMClient._index_counter = itertools.count(0)
        parsed_keys = client._api_keys()
        assert parsed_keys == ["key-c", "key-b", "key-a"]

        for _ in range(4):
            await client.generate_text("test prompt")
    finally:
        await client.close()
        await http_client.aclose()

    assert len(captured_keys) == 4
    assert captured_keys == ["key-c", "key-b", "key-a", "key-c"]

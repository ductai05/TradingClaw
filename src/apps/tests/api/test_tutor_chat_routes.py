"""API tests for POST /api/v1/tutor/chat (conversational tutor chat)."""

from __future__ import annotations

import pytest

from src.apps.core.config import get_settings
from src.apps.tests.conftest import _build_test_settings


@pytest.fixture()
def no_llm_app(test_app):
    """test_app with Gemini disabled so chat uses the fallback path."""
    settings = _build_test_settings(
        GEMINI_API_KEY="",
        GEMINI_API_KEYS="",
    )
    test_app.dependency_overrides[get_settings] = lambda: settings
    return test_app


@pytest.mark.asyncio
async def test_chat_returns_fallback(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/chat",
        json={
            "symbol": "btcusdt",
            "messages": [
                {"role": "user", "content": "PRIVATE-CTX-42 what is a stop loss?"},
            ],
        },
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["generated_via"] == "fallback"
    assert data["advisory"] == "not_trading_advice"
    assert data["reply"]
    # Raw message content must never be echoed back.
    assert "PRIVATE-CTX-42" not in resp.text


@pytest.mark.asyncio
async def test_chat_requires_auth(async_client, no_llm_app):
    resp = await async_client.post(
        "/api/v1/tutor/chat",
        json={"messages": [{"role": "user", "content": "hi"}]},
    )
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_chat_rejects_empty_messages(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/chat",
        json={"messages": []},
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_chat_rejects_trailing_assistant_message(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/chat",
        json={
            "messages": [
                {"role": "user", "content": "What is a stop loss?"},
                {"role": "assistant", "content": "It caps your downside."},
            ]
        },
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_chat_rejects_blank_content(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/chat",
        json={"messages": [{"role": "user", "content": "   "}]},
        headers=auth_headers,
    )
    assert resp.status_code == 422

"""API tests for POST /api/v1/tutor/feedback (LLM-backed tutor feedback)."""

from __future__ import annotations

import pytest

from src.apps.core.config import get_settings
from src.apps.tests.conftest import _build_test_settings


@pytest.fixture()
def no_llm_app(test_app):
    """test_app with LLM providers disabled so feedback uses the fallback path."""
    settings = _build_test_settings(
        COMPOSITE_LLM_API_KEY="",
        COMPOSITE_LLM_BASE_URL="",
        OPENROUTER_API_KEY="",
        GEMINI_API_KEY="",
    )
    test_app.dependency_overrides[get_settings] = lambda: settings
    return test_app


@pytest.mark.asyncio
async def test_journal_feedback_returns_fallback(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/feedback",
        json={
            "context": "journal_feedback",
            "symbol": "BTCUSDT",
            "emotion": "greedy",
            "outcome": "loss",
            "trade_type": "long",
            "notes": "TOP-SECRET-NOTE chased the pump",
            "pnl": -120.5,
        },
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["context"] == "journal_feedback"
    assert data["generated_via"] == "fallback"
    assert data["advisory"] == "not_trading_advice"
    assert isinstance(data["recommendations"], list) and data["recommendations"]
    # Raw notes must never be echoed back.
    assert "TOP-SECRET-NOTE" not in resp.text


@pytest.mark.asyncio
async def test_market_analysis_returns_signal(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/feedback",
        json={"context": "market_analysis", "symbol": "ethusdt"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["context"] == "market_analysis"
    assert data["signal"] == "Neutral"
    assert data["feedback"]


@pytest.mark.asyncio
async def test_feedback_requires_auth(async_client, no_llm_app):
    resp = await async_client.post(
        "/api/v1/tutor/feedback",
        json={"context": "journal_feedback"},
    )
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_feedback_rejects_unknown_context(async_client, no_llm_app, auth_headers):
    resp = await async_client.post(
        "/api/v1/tutor/feedback",
        json={"context": "not_a_real_context"},
        headers=auth_headers,
    )
    assert resp.status_code == 422

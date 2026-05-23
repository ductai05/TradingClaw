"""Tests for agent-result endpoints."""

import pytest

from src.apps.tests.conftest import (
    TEST_AGENT_API_KEY,
    USER_A_ID,
    USER_B_ID,
    create_test_jwt,
)


def _agent_headers(api_key: str = TEST_AGENT_API_KEY) -> dict:
    return {"X-Agent-Api-Key": api_key}


def _sample_result(user_id=USER_A_ID) -> dict:
    return {
        "user_id": str(user_id),
        "agent_name": "insight",
        "asset_symbol": "BTC",
        "insight_type": "technical",
        "summary": "BTC bullish",
    }


@pytest.mark.asyncio
async def test_ingest_with_valid_key(async_client):
    resp = await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(),
        headers=_agent_headers(),
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["agent_name"] == "insight"
    assert data["summary"] == "BTC bullish"
    assert "id" in data
    assert "created_at" in data


@pytest.mark.asyncio
async def test_ingest_without_key_non_dev(async_client, test_app):
    """In non-dev mode, missing API key → 403."""
    from src.apps.core.config import get_settings
    from src.apps.tests.conftest import _build_test_settings

    non_dev_settings = _build_test_settings(ENVIRONMENT="production")
    test_app.dependency_overrides[get_settings] = lambda: non_dev_settings

    resp = await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(),
        # no X-Agent-Api-Key header
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_ingest_without_key_dev_mode(async_client, test_app):
    """In dev mode, missing API key is allowed."""
    from src.apps.core.config import get_settings
    from src.apps.tests.conftest import _build_test_settings

    dev_settings = _build_test_settings(ENVIRONMENT="development")
    test_app.dependency_overrides[get_settings] = lambda: dev_settings

    resp = await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(),
    )
    assert resp.status_code == 201


@pytest.mark.asyncio
async def test_retrieve_scoped_by_user(async_client, auth_headers, auth_headers_b):
    """User A should only see their own results, not user B's."""
    # Ingest for user A
    await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(USER_A_ID),
        headers=_agent_headers(),
    )
    # Ingest for user B
    await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(USER_B_ID),
        headers=_agent_headers(),
    )

    resp_a = await async_client.get("/api/v1/agent-results/me", headers=auth_headers)
    assert resp_a.status_code == 200
    data_a = resp_a.json()
    assert len(data_a) == 1
    assert data_a[0]["user_id"] == str(USER_A_ID)

    resp_b = await async_client.get("/api/v1/agent-results/me", headers=auth_headers_b)
    assert resp_b.status_code == 200
    data_b = resp_b.json()
    assert len(data_b) == 1
    assert data_b[0]["user_id"] == str(USER_B_ID)


@pytest.mark.asyncio
async def test_retrieve_without_jwt(async_client):
    resp = await async_client.get("/api/v1/agent-results/me")
    assert resp.status_code in (401, 403, 422)


@pytest.mark.asyncio
async def test_response_contains_all_fields(async_client):
    resp = await async_client.post(
        "/api/v1/agent-results",
        json=_sample_result(),
        headers=_agent_headers(),
    )
    data = resp.json()
    for field in [
        "id",
        "user_id",
        "agent_name",
        "asset_symbol",
        "insight_type",
        "summary",
        "recommendation",
        "created_at",
    ]:
        assert field in data, f"Missing field: {field}"

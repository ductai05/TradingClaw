"""Tests for agent_results routes."""

import pytest
from httpx import AsyncClient

from src.apps.tests.conftest import TEST_AGENT_API_KEY, USER_A_ID


@pytest.mark.asyncio
async def test_ingest_agent_result(async_client: AsyncClient, fake_agent_result_repo):
    payload = {
        "user_id": str(USER_A_ID),
        "agent_name": "test_agent",
        "asset_symbol": "BTCUSDT",
        "insight_type": "technical",
        "summary": "Test summary",
        "recommendation": "buy",
        "confidence_score": 0.85,
        "payload": {}
    }
    
    # Missing API key
    response = await async_client.post("/api/v1/agent-results", json=payload)
    assert response.status_code == 403

    # Invalid API key
    response = await async_client.post(
        "/api/v1/agent-results", 
        json=payload,
        headers={"X-Agent-API-Key": "invalid"}
    )
    assert response.status_code == 401

    # Valid API key
    response = await async_client.post(
        "/api/v1/agent-results", 
        json=payload,
        headers={"X-Agent-API-Key": TEST_AGENT_API_KEY}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["agent_name"] == "test_agent"
    assert data["user_id"] == str(USER_A_ID)


@pytest.mark.asyncio
async def test_get_my_agent_results(async_client: AsyncClient, fake_agent_result_repo, auth_headers):
    await fake_agent_result_repo.create({
        "user_id": str(USER_A_ID),
        "agent_name": "test_agent_1",
        "asset_symbol": "BTCUSDT",
        "insight_type": "technical",
        "summary": "Test summary",
        "recommendation": "buy",
        "confidence_score": 0.85,
        "payload": {}
    })
    
    # Unauthenticated
    response = await async_client.get("/api/v1/agent-results/me")
    assert response.status_code == 401

    # Authenticated
    response = await async_client.get("/api/v1/agent-results/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["agent_name"] == "test_agent_1"

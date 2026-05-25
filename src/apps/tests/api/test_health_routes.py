"""Tests for GET /health (public endpoint)."""

import pytest


@pytest.mark.asyncio
async def test_health_returns_200(async_client):
    resp = await async_client.get("/health")
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_health_json_shape(async_client):
    resp = await async_client.get("/health")
    data = resp.json()
    assert "status" in data
    assert "environment" in data
    assert data["status"] == "healthy"


@pytest.mark.asyncio
async def test_health_no_auth_required(async_client):
    """Health endpoint should NOT require authentication."""
    resp = await async_client.get("/health")
    assert resp.status_code == 200

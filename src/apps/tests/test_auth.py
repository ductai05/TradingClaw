"""Tests for JWT authentication."""

import pytest

from src.apps.tests.conftest import USER_A_ID, create_test_jwt


@pytest.mark.asyncio
async def test_valid_jwt_accepted(async_client, auth_headers):
    """A valid JWT should let us hit authenticated endpoints (e.g. profiles)."""
    resp = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    # 404 is expected because there's no profile, but NOT 401
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_expired_jwt_rejected(async_client):
    token = create_test_jwt(USER_A_ID, expired=True)
    resp = await async_client.get(
        "/api/v1/profiles/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_malformed_jwt_rejected(async_client):
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer not-a-real-jwt-token"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_missing_jwt_rejected(async_client):
    resp = await async_client.get("/api/v1/profiles/me")
    assert resp.status_code in (401, 403, 422)  # FastAPI may return 422 for missing header

"""Tests for JWT authentication."""

import datetime as dt

import jwt
import pytest

from src.apps.core.config import get_settings
from src.apps.tests.conftest import (
    TEST_JWT_SECRET,
    TEST_SUPABASE_URL,
    USER_A_ID,
    _build_test_settings,
    create_test_jwt,
)


def _token(payload_overrides: dict, *, secret: str = TEST_JWT_SECRET) -> str:
    now = dt.datetime.now(dt.timezone.utc)
    payload = {
        "sub": str(USER_A_ID),
        "aud": "authenticated",
        "iss": f"{TEST_SUPABASE_URL}/auth/v1",
        "iat": now,
        "exp": now + dt.timedelta(hours=1),
        **payload_overrides,
    }
    if payload.get("sub") is None:
        payload.pop("sub", None)
    return jwt.encode(payload, secret, algorithm="HS256")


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
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_jwt_missing_sub_rejected(async_client):
    token = _token({"sub": None})
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_jwt_wrong_audience_rejected(async_client):
    token = create_test_jwt(USER_A_ID, audience="wrong-audience")
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_jwt_wrong_issuer_rejected(async_client):
    token = create_test_jwt(USER_A_ID, issuer="https://wrong.example/auth/v1")
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_jwt_non_uuid_sub_rejected(async_client):
    token = create_test_jwt("not-a-uuid")
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_hs256_without_secret_rejected(async_client, test_app):
    settings = _build_test_settings(SUPABASE_JWT_SECRET="")
    test_app.dependency_overrides[get_settings] = lambda: settings

    token = create_test_jwt(USER_A_ID)
    resp = await async_client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401

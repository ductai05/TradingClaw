"""Tests for profile CRUD — /api/v1/profiles/me."""

import pytest

from src.apps.tests.conftest import USER_A_ID


@pytest.mark.asyncio
async def test_create_profile(async_client, auth_headers):
    resp = await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "Demo User", "risk_level": "medium"},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["full_name"] == "Demo User"
    assert data["risk_level"] == "medium"
    assert data["user_id"] == str(USER_A_ID)


@pytest.mark.asyncio
@pytest.mark.parametrize("risk_level", ["low", "medium", "high"])
async def test_create_profile_accepts_valid_risk_levels(
    async_client,
    auth_headers,
    risk_level,
):
    resp = await async_client.post(
        "/api/v1/profiles/me",
        json={"risk_level": risk_level},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    assert resp.json()["risk_level"] == risk_level


@pytest.mark.asyncio
async def test_create_profile_rejects_invalid_risk_level(async_client, auth_headers):
    resp = await async_client.post(
        "/api/v1/profiles/me",
        json={"risk_level": "extreme"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_create_profile_allows_empty_body(async_client, auth_headers):
    resp = await async_client.post(
        "/api/v1/profiles/me",
        json={},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    assert resp.json()["user_id"] == str(USER_A_ID)


@pytest.mark.asyncio
async def test_create_duplicate_profile(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "User"},
        headers=auth_headers,
    )
    resp = await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "User Again"},
        headers=auth_headers,
    )
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_get_profile(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "Reader"},
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Reader"


@pytest.mark.asyncio
async def test_get_missing_profile(async_client, auth_headers):
    resp = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_update_profile(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "Before"},
        headers=auth_headers,
    )
    resp = await async_client.patch(
        "/api/v1/profiles/me",
        json={"risk_level": "high"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["risk_level"] == "high"


@pytest.mark.asyncio
async def test_update_onboarding_completed(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "Before"},
        headers=auth_headers,
    )
    resp = await async_client.patch(
        "/api/v1/profiles/me",
        json={"onboarding_completed": True},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["onboarding_completed"] is True


@pytest.mark.asyncio
async def test_update_empty_body_preserves_data(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "Before", "risk_level": "medium"},
        headers=auth_headers,
    )
    resp = await async_client.patch(
        "/api/v1/profiles/me",
        json={},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["full_name"] == "Before"
    assert data["risk_level"] == "medium"


@pytest.mark.asyncio
async def test_update_missing_profile(async_client, auth_headers):
    resp = await async_client.patch(
        "/api/v1/profiles/me",
        json={"full_name": "Ghost"},
        headers=auth_headers,
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_delete_profile(async_client, auth_headers):
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "ToDelete"},
        headers=auth_headers,
    )
    resp = await async_client.delete("/api/v1/profiles/me", headers=auth_headers)
    assert resp.status_code == 204

    resp2 = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert resp2.status_code == 404


@pytest.mark.asyncio
async def test_delete_missing_profile(async_client, auth_headers):
    resp = await async_client.delete("/api/v1/profiles/me", headers=auth_headers)
    assert resp.status_code == 404


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("method", "json"),
    [
        ("get", None),
        ("post", {"full_name": "No Auth"}),
        ("patch", {"risk_level": "low"}),
        ("delete", None),
    ],
)
async def test_profile_crud_without_jwt(async_client, method, json):
    request = getattr(async_client, method)
    kwargs = {"json": json} if json is not None else {}
    resp = await request("/api/v1/profiles/me", **kwargs)
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_cross_user_isolation(async_client, auth_headers, auth_headers_b):
    """User B should not see user A's profile."""
    await async_client.post(
        "/api/v1/profiles/me",
        json={"full_name": "User A"},
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/profiles/me", headers=auth_headers_b)
    assert resp.status_code == 404

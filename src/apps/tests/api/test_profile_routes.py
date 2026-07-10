"""Tests for profile routes."""

import pytest
from httpx import AsyncClient

from src.apps.tests.conftest import USER_A_ID


@pytest.mark.asyncio
async def test_get_my_profile(async_client: AsyncClient, fake_profile_repo, auth_headers):
    response = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert response.status_code == 404

    await fake_profile_repo.create(USER_A_ID, {"full_name": "Test User"})
    response = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["full_name"] == "Test User"


@pytest.mark.asyncio
async def test_create_my_profile(async_client: AsyncClient, auth_headers):
    payload = {"full_name": "New User"}
    response = await async_client.post("/api/v1/profiles/me", json=payload, headers=auth_headers)
    assert response.status_code == 201
    assert response.json()["full_name"] == "New User"


@pytest.mark.asyncio
async def test_update_my_profile(async_client: AsyncClient, fake_profile_repo, auth_headers):
    await fake_profile_repo.create(USER_A_ID, {"full_name": "Old User"})
    
    payload = {"full_name": "Updated User"}
    response = await async_client.patch("/api/v1/profiles/me", json=payload, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated User"


@pytest.mark.asyncio
async def test_delete_my_profile(async_client: AsyncClient, fake_profile_repo, auth_headers):
    await fake_profile_repo.create(USER_A_ID, {"full_name": "User"})
    
    response = await async_client.delete("/api/v1/profiles/me", headers=auth_headers)
    assert response.status_code == 204

    response = await async_client.get("/api/v1/profiles/me", headers=auth_headers)
    assert response.status_code == 404

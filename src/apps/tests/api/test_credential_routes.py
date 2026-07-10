"""Tests for credential routes."""

import pytest
from httpx import AsyncClient

from src.apps.tests.conftest import USER_A_ID


@pytest.mark.asyncio
async def test_list_credentials(async_client: AsyncClient, fake_credential_repo, auth_headers):
    await fake_credential_repo.upsert(
        user_id=USER_A_ID,
        exchange_name="binance",
        encrypted_api_key="enc_api",
        encrypted_secret_key="enc_secret",
        key_label="my binance"
    )

    response = await async_client.get("/api/v1/credentials", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["exchange_name"] == "binance"


@pytest.mark.asyncio
async def test_get_credential(async_client: AsyncClient, fake_credential_repo, auth_headers):
    await fake_credential_repo.upsert(
        user_id=USER_A_ID,
        exchange_name="binance",
        encrypted_api_key="enc_api",
        encrypted_secret_key="enc_secret",
        key_label="my binance"
    )

    # Valid exchange
    response = await async_client.get("/api/v1/credentials/binance", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["exchange_name"] == "binance"

    # Retired exchange
    response = await async_client.get("/api/v1/credentials/vndirect", headers=auth_headers)
    assert response.status_code == 400

    # Invalid exchange
    response = await async_client.get("/api/v1/credentials/invalid", headers=auth_headers)
    assert response.status_code == 422

    # Not found
    response = await async_client.get("/api/v1/credentials/binance_testnet", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_store_or_rotate_credential(async_client: AsyncClient, auth_headers):
    payload = {
        "api_key": "raw_api",
        "secret_key": "raw_secret",
        "key_label": "new binance"
    }

    response = await async_client.put(
        "/api/v1/credentials/binance",
        json=payload,
        headers=auth_headers
    )
    assert response.status_code == 200
    assert response.json()["key_label"] == "new binance"


@pytest.mark.asyncio
async def test_verify_credential(async_client: AsyncClient, auth_headers):
    response = await async_client.post(
        "/api/v1/credentials/binance/verify",
        headers=auth_headers
    )
    assert response.status_code == 204


@pytest.mark.asyncio
async def test_delete_credential(async_client: AsyncClient, fake_credential_repo, auth_headers):
    await fake_credential_repo.upsert(
        user_id=USER_A_ID,
        exchange_name="binance",
        encrypted_api_key="enc_api",
        encrypted_secret_key="enc_secret",
        key_label="my binance"
    )

    response = await async_client.delete(
        "/api/v1/credentials/binance",
        headers=auth_headers
    )
    assert response.status_code == 204

    # Verify deletion
    response = await async_client.get("/api/v1/credentials/binance", headers=auth_headers)
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_verify_credential_nonexistent_exchange(async_client: AsyncClient, auth_headers):
    response = await async_client.post(
        "/api/v1/credentials/invalid_exchange/verify",
        headers=auth_headers
    )
    assert response.status_code == 422

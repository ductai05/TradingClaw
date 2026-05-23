"""Tests for credential management — encrypted storage, masked responses."""

import pytest

from src.apps.tests.conftest import USER_A_ID, USER_B_ID


def _cred_body(api_key="test-api-key", secret_key="test-secret-key"):
    return {"api_key": api_key, "secret_key": secret_key, "key_label": "my binance"}


@pytest.mark.asyncio
async def test_store_credential(async_client, auth_headers, fake_credential_repo):
    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["exchange_name"] == "binance"
    assert data["key_label"] == "my binance"
    # MUST NOT contain raw keys
    assert "api_key" not in data
    assert "secret_key" not in data
    assert "encrypted_api_key" not in data
    assert "encrypted_secret_key" not in data
    # Verify encryption in repository
    stored = await fake_credential_repo.get_by_user_and_exchange(USER_A_ID, "binance")
    assert stored is not None
    assert stored["encrypted_api_key"] != "test-api-key"  # must be encrypted


@pytest.mark.asyncio
async def test_read_credential_masked(async_client, auth_headers):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/credentials/binance", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "api_key" not in data
    assert "secret_key" not in data


@pytest.mark.asyncio
async def test_list_credentials_masked(async_client, auth_headers):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/credentials", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert "api_key" not in data[0]
    assert "secret_key" not in data[0]


@pytest.mark.asyncio
async def test_rotate_credential(async_client, auth_headers, fake_credential_repo):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body("old-key", "old-secret"),
        headers=auth_headers,
    )
    old = await fake_credential_repo.get_by_user_and_exchange(USER_A_ID, "binance")
    old_enc = old["encrypted_api_key"]

    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body("new-key", "new-secret"),
        headers=auth_headers,
    )
    new = await fake_credential_repo.get_by_user_and_exchange(USER_A_ID, "binance")
    assert new["encrypted_api_key"] != old_enc


@pytest.mark.asyncio
async def test_delete_credential(async_client, auth_headers):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.delete("/api/v1/credentials/binance", headers=auth_headers)
    assert resp.status_code == 204


@pytest.mark.asyncio
async def test_delete_missing_credential(async_client, auth_headers):
    resp = await async_client.delete("/api/v1/credentials/binance", headers=auth_headers)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_read_missing_exchange(async_client, auth_headers):
    resp = await async_client.get("/api/v1/credentials/binance", headers=auth_headers)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_without_jwt(async_client):
    resp = await async_client.get("/api/v1/credentials")
    assert resp.status_code in (401, 403, 422)


@pytest.mark.asyncio
async def test_cross_user_isolation(async_client, auth_headers, auth_headers_b):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/credentials", headers=auth_headers_b)
    assert resp.status_code == 200
    assert len(resp.json()) == 0


@pytest.mark.asyncio
async def test_empty_api_key_rejected(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json={"api_key": "  ", "secret_key": "valid"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_empty_secret_key_rejected(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json={"api_key": "valid", "secret_key": ""},
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_invalid_exchange_name(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/coinbase",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 422

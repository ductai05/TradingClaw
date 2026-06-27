"""Tests for credential management — encrypted storage, masked responses."""

import pytest
from fastapi import HTTPException

from src.apps.tests.conftest import USER_A_ID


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
    assert stored["encrypted_secret_key"] != "test-secret-key"


@pytest.mark.asyncio
async def test_rejects_retired_provider_credential(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/vndirect",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 400
    assert resp.json()["detail"]["code"] == "provider_not_supported"


@pytest.mark.asyncio
async def test_store_binance_testnet_credential(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["exchange_name"] == "binance_testnet"


@pytest.mark.asyncio
async def test_internal_decrypt_helper_returns_raw_values_only_to_service(
    fake_credential_repo,
    test_settings,
):
    from src.apps.services.credential_service import CredentialService

    service = CredentialService(fake_credential_repo, test_settings)
    await service.store_credential(
        USER_A_ID,
        "binance_testnet",
        "test-api-key",
        "test-secret-key",
        "binance-testnet",
    )
    credential = await service.get_decrypted_credential_for_service(
        USER_A_ID,
        "binance_testnet",
    )
    assert credential.api_key == "test-api-key"
    assert credential.secret_key == "test-secret-key"
    assert "test-api-key" not in repr(credential)
    masked = await service.get_credential(USER_A_ID, "binance_testnet")
    assert not hasattr(masked, "api_key")
    assert not hasattr(masked, "secret_key")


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
    assert "encrypted_api_key" not in data
    assert "encrypted_secret_key" not in data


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
    assert "encrypted_api_key" not in data[0]
    assert "encrypted_secret_key" not in data[0]


@pytest.mark.asyncio
async def test_rotate_credential(async_client, auth_headers, fake_credential_repo):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body("old-key", "old-secret"),
        headers=auth_headers,
    )
    old = await fake_credential_repo.get_by_user_and_exchange(USER_A_ID, "binance")
    old_enc = old["encrypted_api_key"]
    old_secret_enc = old["encrypted_secret_key"]

    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body("new-key", "new-secret"),
        headers=auth_headers,
    )
    new = await fake_credential_repo.get_by_user_and_exchange(USER_A_ID, "binance")
    assert new["encrypted_api_key"] != old_enc
    assert new["encrypted_secret_key"] != old_secret_enc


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
@pytest.mark.parametrize(
    ("method", "path", "json"),
    [
        ("get", "/api/v1/credentials", None),
        ("get", "/api/v1/credentials/binance", None),
        ("put", "/api/v1/credentials/binance", _cred_body()),
        ("delete", "/api/v1/credentials/binance", None),
    ],
)
async def test_credential_endpoints_without_jwt(async_client, method, path, json):
    request = getattr(async_client, method)
    kwargs = {"json": json} if json is not None else {}
    resp = await request(path, **kwargs)
    assert resp.status_code == 401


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
async def test_cross_user_get_is_404(async_client, auth_headers, auth_headers_b):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.get("/api/v1/credentials/binance", headers=auth_headers_b)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_cross_user_delete_is_404(async_client, auth_headers, auth_headers_b):
    await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    resp = await async_client.delete(
        "/api/v1/credentials/binance",
        headers=auth_headers_b,
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_empty_api_key_rejected(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json={"api_key": "", "secret_key": "valid"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_whitespace_api_key_rejected(async_client, auth_headers):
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
async def test_whitespace_secret_key_rejected(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json={"api_key": "valid", "secret_key": "  "},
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


@pytest.mark.asyncio
async def test_uppercase_exchange_name_rejected(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/Binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_read_invalid_exchange_name(async_client, auth_headers):
    resp = await async_client.get("/api/v1/credentials/coinbase", headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_delete_invalid_exchange_name(async_client, auth_headers):
    resp = await async_client.delete(
        "/api/v1/credentials/coinbase",
        headers=auth_headers,
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_missing_encryption_key_returns_500(
    async_client,
    test_app,
    auth_headers,
    fake_credential_repo,
):
    from src.apps.api.routes.credentials import _get_service
    from src.apps.services.credential_service import CredentialService
    from src.apps.tests.conftest import _build_test_settings

    settings = _build_test_settings(CREDENTIAL_ENCRYPTION_KEY="")
    test_app.dependency_overrides[_get_service] = lambda: CredentialService(
        fake_credential_repo,
        settings,
    )

    resp = await async_client.put(
        "/api/v1/credentials/binance",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert resp.status_code == 500


@pytest.mark.asyncio
async def test_credentials_include_safe_status_defaults(async_client, auth_headers):
    await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )

    resp = await async_client.get("/api/v1/credentials", headers=auth_headers)

    assert resp.status_code == 200
    credential = resp.json()[0]
    assert credential["enabled"] is True
    assert credential["connection_status"] == "unknown"
    assert credential["last_checked_at"] is None
    assert credential["last_error_code"] is None
    assert credential["last_error_message"] is None
    assert credential["capabilities"] == {}
    assert "api_key" not in credential
    assert "secret_key" not in credential
    assert "encrypted_api_key" not in credential
    assert "encrypted_secret_key" not in credential


@pytest.mark.asyncio
async def test_validate_credential_success_requires_balance_check(
    async_client,
    auth_headers,
    test_app,
):
    await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )
    calls = {"balances": 0}

    class BalanceCheckService:
        async def get_balances(self, user_id):
            calls["balances"] += 1
            return object()

    test_app.state.binance_sandbox_service = BalanceCheckService()

    resp = await async_client.post(
        "/api/v1/credentials/binance_testnet/validate",
        json={"capability": "account_balance"},
        headers=auth_headers,
    )

    assert resp.status_code == 200
    data = resp.json()
    assert calls["balances"] == 1
    assert data["status"] == "connected"
    assert data["capabilities"]["account_balance"] is True
    assert "api_key" not in data
    assert "secret_key" not in data


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("exc", "expected_status", "http_status"),
    [
        (HTTPException(status_code=401, detail="bad signature"), "invalid", 401),
        (TimeoutError("provider timed out"), "timeout", 504),
        (PermissionError("account endpoint not allowed"), "insufficient_permission", 403),
        (RuntimeError("provider exploded with raw details"), "error", 503),
    ],
)
async def test_validate_credential_maps_sanitized_failure_states(
    async_client,
    auth_headers,
    test_app,
    exc,
    expected_status,
    http_status,
):
    await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )

    class FailingBalanceService:
        async def get_balances(self, user_id):
            raise exc

    test_app.state.binance_sandbox_service = FailingBalanceService()

    resp = await async_client.post(
        "/api/v1/credentials/binance_testnet/validate",
        json={"capability": "account_balance"},
        headers=auth_headers,
    )

    assert resp.status_code == http_status
    data = resp.json()
    assert data["status"] == expected_status
    assert "bad signature" not in str(data)
    assert "raw details" not in str(data)
    assert "api_key" not in data
    assert "secret_key" not in data


@pytest.mark.asyncio
async def test_disable_credential_blocks_validation_balance_and_orders(
    async_client,
    auth_headers,
    test_app,
    fake_credential_repo,
    test_settings,
):
    await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )

    state_resp = await async_client.patch(
        "/api/v1/credentials/binance_testnet/state",
        json={"enabled": False},
        headers=auth_headers,
    )
    assert state_resp.status_code == 200
    assert state_resp.json()["enabled"] is False
    assert state_resp.json()["connection_status"] == "disabled"

    class ShouldNotCallService:
        async def get_balances(self, user_id):
            raise AssertionError("disabled validation must not call provider")

    test_app.state.binance_sandbox_service = ShouldNotCallService()

    validate_resp = await async_client.post(
        "/api/v1/credentials/binance_testnet/validate",
        json={"capability": "account_balance"},
        headers=auth_headers,
    )
    assert validate_resp.status_code == 409
    assert validate_resp.json()["status"] == "disabled"

    from src.apps.services.binance_sandbox_service import BinanceSandboxService
    from src.apps.services.credential_service import CredentialService
    from src.apps.tests.conftest import FakeBinanceSandboxClient

    test_app.state.binance_sandbox_service = BinanceSandboxService(
        settings=test_settings,
        credential_service=CredentialService(fake_credential_repo, test_settings),
        client_factory=lambda api_key="", secret_key="": FakeBinanceSandboxClient(),
    )

    balances_resp = await async_client.get("/api/v1/balances", headers=auth_headers)
    assert balances_resp.status_code == 409

    order_resp = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
        },
        headers=auth_headers,
    )
    assert order_resp.status_code == 409

"""Route tests for canonical Binance sandbox endpoints."""

from __future__ import annotations

import time

import pytest

from src.apps.schemas.binance_sandbox import BalanceResponse, CandleResponse
from src.apps.services.binance_sandbox_service import (
    SandboxAccountNotConfigured,
    SandboxProviderUnavailable,
)


def _cred_body():
    return {
        "api_key": "testnet-api-key",
        "secret_key": "testnet-secret-key",
        "key_label": "binance-testnet",
    }


async def _store_testnet_credential(async_client, auth_headers):
    response = await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json=_cred_body(),
        headers=auth_headers,
    )
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_get_candles_success(async_client):
    response = await async_client.get(
        "/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20"
    )
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "binance_testnet"
    assert data["candles"][0]["open"] == "50000.00"
    CandleResponse(**data)


@pytest.mark.asyncio
async def test_get_candles_rejects_unsupported_equity_symbol(async_client):
    response = await async_client.get(
        "/api/v1/candles?symbol=VNM&interval=1h&limit=20"
    )
    assert response.status_code == 422
    assert response.json()["code"] == "validation_error"


@pytest.mark.asyncio
async def test_get_candles_rejects_bad_interval(async_client):
    response = await async_client.get(
        "/api/v1/candles?symbol=BTCUSDT&interval=bad&limit=20"
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_get_candles_provider_unavailable(async_client, test_app):
    class UnavailableService:
        async def get_candles(self, **kwargs):
            raise SandboxProviderUnavailable("Binance Testnet is unavailable")

    test_app.state.binance_sandbox_service = UnavailableService()
    response = await async_client.get(
        "/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20"
    )
    assert response.status_code == 503
    assert response.json()["code"] == "provider_unavailable"


@pytest.mark.asyncio
async def test_get_balances_requires_auth(async_client):
    response = await async_client.get("/api/v1/balances")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_balances_success(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    response = await async_client.get("/api/v1/balances", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["account_mode"] == "sandbox"
    assert "api_key" not in data
    assert "secret_key" not in data
    BalanceResponse(**data)


@pytest.mark.asyncio
async def test_get_balances_setup_required(async_client, auth_headers, test_app):
    class MissingCredentialService:
        async def get_balances(self, user_id):
            raise SandboxAccountNotConfigured("Binance Testnet credential is not configured")

    test_app.state.binance_sandbox_service = MissingCredentialService()
    response = await async_client.get("/api/v1/balances", headers=auth_headers)
    assert response.status_code == 404
    assert response.json()["code"] == "sandbox_account_not_configured"


@pytest.mark.asyncio
async def test_post_market_order_success(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    response = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
            "client_order_id": "route-market-1",
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    assert data["source"] == "binance_testnet"
    assert data["client_order_id"] == "route-market-1"


@pytest.mark.asyncio
async def test_post_limit_order_success(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    response = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "LIMIT",
            "quantity": "0.001",
            "price": "50000.00",
            "time_in_force": "GTC",
            "client_order_id": "route-limit-1",
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    assert response.json()["type"] == "LIMIT"


@pytest.mark.asyncio
async def test_post_order_requires_auth(async_client):
    response = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
        },
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_post_order_rejects_unsafe_field(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    response = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
            "leverage": "10",
        },
        headers=auth_headers,
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_post_order_duplicate_client_id_is_idempotent(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    payload = {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "type": "MARKET",
        "quote_order_qty": "25.00",
        "client_order_id": "dupe-route-1",
    }
    first = await async_client.post("/api/v1/orders", json=payload, headers=auth_headers)
    second = await async_client.post("/api/v1/orders", json=payload, headers=auth_headers)
    assert first.status_code == 201
    assert second.status_code == 201
    assert second.json()["order_id"] == first.json()["order_id"]


@pytest.mark.asyncio
async def test_candles_and_balances_route_overhead_under_300ms(
    async_client,
    auth_headers,
):
    await _store_testnet_credential(async_client, auth_headers)

    start = time.perf_counter()
    candles = await async_client.get(
        "/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20"
    )
    candle_elapsed = time.perf_counter() - start

    start = time.perf_counter()
    balances = await async_client.get("/api/v1/balances", headers=auth_headers)
    balance_elapsed = time.perf_counter() - start

    assert candles.status_code == 200
    assert balances.status_code == 200
    assert candle_elapsed < 0.3
    assert balance_elapsed < 0.3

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
async def test_post_order_persists_history_fills_and_status_events(
    async_client,
    auth_headers,
):
    await _store_testnet_credential(async_client, auth_headers)
    order = await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
            "client_order_id": "persist-route-1",
        },
        headers=auth_headers,
    )
    assert order.status_code == 201

    history = await async_client.get("/api/v1/orders", headers=auth_headers)
    assert history.status_code == 200
    data = history.json()
    assert data["limit"] == 50
    assert data["orders"][0]["client_order_id"] == "persist-route-1"
    assert data["orders"][0]["source"] == "binance_testnet"
    assert data["orders"][0]["account_mode"] == "sandbox"
    assert data["orders"][0]["fills_count"] == 1

    order_id = data["orders"][0]["id"]
    detail = await async_client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert detail.status_code == 200
    detail_data = detail.json()
    assert detail_data["client_order_id"] == "persist-route-1"
    assert detail_data["fills"][0]["price"] == "50000.00"
    assert detail_data["fills"][0]["commission_asset"] == "BNB"
    assert [event["event_type"] for event in detail_data["events"]] == [
        "submitted",
        "filled",
    ]
    assert "api_key" not in str(detail_data)
    assert "secret_key" not in str(detail_data)


@pytest.mark.asyncio
async def test_order_history_is_owner_scoped(
    async_client,
    auth_headers,
    auth_headers_b,
):
    await _store_testnet_credential(async_client, auth_headers)
    await async_client.post(
        "/api/v1/orders",
        json={
            "symbol": "BTCUSDT",
            "side": "BUY",
            "type": "MARKET",
            "quote_order_qty": "25.00",
            "client_order_id": "owner-route-1",
        },
        headers=auth_headers,
    )

    owner_history = await async_client.get("/api/v1/orders", headers=auth_headers)
    order_id = owner_history.json()["orders"][0]["id"]

    other_history = await async_client.get("/api/v1/orders", headers=auth_headers_b)
    assert other_history.status_code == 200
    assert other_history.json()["orders"] == []

    other_detail = await async_client.get(
        f"/api/v1/orders/{order_id}",
        headers=auth_headers_b,
    )
    assert other_detail.status_code == 404


@pytest.mark.asyncio
async def test_order_history_paginates_with_cursor(async_client, auth_headers):
    await _store_testnet_credential(async_client, auth_headers)
    for client_order_id in ("page-route-1", "page-route-2"):
        response = await async_client.post(
            "/api/v1/orders",
            json={
                "symbol": "BTCUSDT",
                "side": "BUY",
                "type": "MARKET",
                "quote_order_qty": "25.00",
                "client_order_id": client_order_id,
            },
            headers=auth_headers,
        )
        assert response.status_code == 201

    first_page = await async_client.get("/api/v1/orders?limit=1", headers=auth_headers)
    assert first_page.status_code == 200
    first_data = first_page.json()
    assert len(first_data["orders"]) == 1
    assert first_data["next_cursor"] is not None

    second_page = await async_client.get(
        f"/api/v1/orders?limit=1&cursor={first_data['next_cursor']}",
        headers=auth_headers,
    )
    assert second_page.status_code == 200
    second_data = second_page.json()
    assert len(second_data["orders"]) == 1
    assert second_data["orders"][0]["id"] != first_data["orders"][0]["id"]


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

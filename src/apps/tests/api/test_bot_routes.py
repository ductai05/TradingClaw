"""HTTP route tests for Phase 3A bot simulations."""

from __future__ import annotations

import pytest


TRAILING_BODY = {
    "simulation_type": "trailing_stop",
    "symbol": "BTCUSDT",
    "config": {"entry_price": "50000.00", "trailing_distance": "2000.00"},
}

OCO_BODY = {
    "simulation_type": "oco",
    "symbol": "BTCUSDT",
    "config": {
        "entry_price": "50000.00",
        "take_profit_price": "55000.00",
        "stop_loss_price": "48000.00",
    },
}


async def _create_trailing(async_client, headers):
    response = await async_client.post(
        "/api/v1/bots/simulations", json=TRAILING_BODY, headers=headers
    )
    assert response.status_code == 201
    return response.json()


@pytest.mark.asyncio
async def test_create_trailing_stop_201(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/bots/simulations", json=TRAILING_BODY, headers=auth_headers
    )

    assert response.status_code == 201
    data = response.json()
    assert data["simulation_type"] == "trailing_stop"
    assert data["status"] == "RUNNING"
    assert data["runtime_state"]["peak_price"] == "50000.00"
    assert data["alerts"] == []


@pytest.mark.asyncio
async def test_create_oco_201(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/bots/simulations", json=OCO_BODY, headers=auth_headers
    )

    assert response.status_code == 201
    data = response.json()
    assert data["simulation_type"] == "oco"
    assert data["runtime_state"]["triggered_side"] is None


@pytest.mark.asyncio
async def test_create_invalid_config_422(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/bots/simulations",
        json={
            "simulation_type": "oco",
            "symbol": "BTCUSDT",
            "config": {
                "entry_price": "50000.00",
                "take_profit_price": "48000.00",
                "stop_loss_price": "48000.00",
            },
        },
        headers=auth_headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_get_simulation_200(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)

    response = await async_client.get(
        f"/api/v1/bots/simulations/{created['simulation_id']}", headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json()["simulation_id"] == created["simulation_id"]


@pytest.mark.asyncio
async def test_list_simulations_200(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)

    response = await async_client.get(
        "/api/v1/bots/simulations", headers=auth_headers
    )

    assert response.status_code == 200
    data = response.json()
    assert [simulation["simulation_id"] for simulation in data] == [
        created["simulation_id"]
    ]
    assert data[0]["status"] == "RUNNING"


@pytest.mark.asyncio
async def test_list_simulations_cross_user_scoped(
    async_client,
    auth_headers,
    auth_headers_b,
):
    await _create_trailing(async_client, auth_headers)

    response = await async_client.get(
        "/api/v1/bots/simulations", headers=auth_headers_b
    )

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio
async def test_list_simulations_no_auth_401(async_client):
    response = await async_client.get("/api/v1/bots/simulations")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_simulation_404(async_client, auth_headers):
    response = await async_client.get(
        "/api/v1/bots/simulations/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        headers=auth_headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_simulation_cross_user_404(async_client, auth_headers, auth_headers_b):
    created = await _create_trailing(async_client, auth_headers)

    response = await async_client.get(
        f"/api/v1/bots/simulations/{created['simulation_id']}",
        headers=auth_headers_b,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_process_tick_200(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)

    response = await async_client.post(
        f"/api/v1/bots/simulations/{created['simulation_id']}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "53000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["tick_processed"] is True
    assert data["runtime_state"]["peak_price"] == "53000.00"
    assert data["alert"] is None


@pytest.mark.asyncio
async def test_process_tick_triggers_alert(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)
    sim_id = created["simulation_id"]
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "53000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )

    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "50900.00",
            "timestamp": "2026-05-23T15:00:02Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "TRIGGERED"
    assert data["alert"]["alert_type"] == "trailing_stop_triggered"
    assert data["alert"]["mode"] == "simulation"


@pytest.mark.asyncio
async def test_stopped_simulation_ignores_tick(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)
    sim_id = created["simulation_id"]
    stop = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/stop", headers=auth_headers
    )
    assert stop.status_code == 200

    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "45000.00",
            "timestamp": "2026-05-23T15:00:03Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "STOPPED"
    assert data["tick_processed"] is False
    assert data["alert"] is None


@pytest.mark.asyncio
async def test_stop_simulation_200(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)

    response = await async_client.post(
        f"/api/v1/bots/simulations/{created['simulation_id']}/stop",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "STOPPED"


@pytest.mark.asyncio
async def test_stop_already_triggered_409(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)
    sim_id = created["simulation_id"]
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "53000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "50900.00",
            "timestamp": "2026-05-23T15:00:02Z",
        },
        headers=auth_headers,
    )

    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/stop", headers=auth_headers
    )

    assert response.status_code == 409


@pytest.mark.asyncio
async def test_no_auth_401(async_client):
    response = await async_client.post("/api/v1/bots/simulations", json=TRAILING_BODY)

    assert response.status_code == 401


def test_openapi_includes_list_simulations_contract(test_app):
    schema = test_app.openapi()
    operation = schema["paths"]["/api/v1/bots/simulations"]["get"]

    assert operation["tags"] == ["Bot Engine"]
    assert operation["responses"]["200"]["content"]["application/json"]["schema"][
        "items"
    ]["$ref"].endswith("/SimulationResponse")
    assert operation["responses"]["401"]["description"] == (
        "Missing or invalid Supabase JWT"
    )


@pytest.mark.asyncio
async def test_phase3a_does_not_require_credentials(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)
    response = await async_client.post(
        f"/api/v1/bots/simulations/{created['simulation_id']}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "53000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200


@pytest.mark.asyncio
async def test_execution_intent_triggers_sandbox_order(async_client, auth_headers):
    await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json={
            "api_key": "testnet-api-key",
            "secret_key": "testnet-secret-key",
            "key_label": "binance-testnet",
        },
        headers=auth_headers,
    )
    created = await async_client.post(
        "/api/v1/bots/simulations",
        json={
            **TRAILING_BODY,
            "execution_intent": {
                "enabled": True,
                "side": "SELL",
                "type": "MARKET",
                "quantity": "0.001",
            },
        },
        headers=auth_headers,
    )
    assert created.status_code == 201
    sim_id = created.json()["simulation_id"]
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "53000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )
    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "50900.00",
            "timestamp": "2026-05-23T15:00:02Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "TRIGGERED"
    assert data["order_execution"]["status"] == "SUBMITTED"
    assert data["order_execution"]["sandbox_order_id"] == "12345"


async def test_start_simulation(async_client, auth_headers):
    created = await async_client.post(
        "/api/v1/bots/simulations",
        json=TRAILING_BODY,
        headers=auth_headers,
    )
    assert created.status_code == 201
    sim_id = created.json()["simulation_id"]

    # Stop it first
    stop_resp = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/stop",
        headers=auth_headers,
    )
    assert stop_resp.status_code == 200
    assert stop_resp.json()["status"] == "STOPPED"

    # Start it again
    start_resp = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/start",
        headers=auth_headers,
    )
    assert start_resp.status_code == 200
    assert start_resp.json()["status"] == "RUNNING"


async def test_delete_simulation(async_client, auth_headers):
    created = await async_client.post(
        "/api/v1/bots/simulations",
        json=TRAILING_BODY,
        headers=auth_headers,
    )
    assert created.status_code == 201
    sim_id = created.json()["simulation_id"]

    # Delete it
    del_resp = await async_client.delete(
        f"/api/v1/bots/simulations/{sim_id}",
        headers=auth_headers,
    )
    # HTTP_204_NO_CONTENT is status_code 204
    assert del_resp.status_code == 204

    # Verify get is 404
    get_resp = await async_client.get(
        f"/api/v1/bots/simulations/{sim_id}",
        headers=auth_headers,
    )
    assert get_resp.status_code == 404

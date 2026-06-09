"""HTTP route tests for the deterministic Phase 3A monitor API."""

from __future__ import annotations

import time

import pytest


async def _create_trailing(async_client, headers, symbol: str = "BTCUSDT"):
    response = await async_client.post(
        "/api/v1/bots/simulations",
        json={
            "simulation_type": "trailing_stop",
            "symbol": symbol,
            "config": {"entry_price": "50000.00", "trailing_distance": "2000.00"},
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


async def _create_alert(async_client, headers, symbol: str = "BTCUSDT", seconds: int = 1):
    created = await _create_trailing(async_client, headers, symbol)
    sim_id = created["simulation_id"]
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": symbol,
            "price": "53000.00",
            "timestamp": f"2026-05-23T15:00:{seconds:02d}Z",
        },
        headers=headers,
    )
    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": symbol,
            "price": "50900.00",
            "timestamp": f"2026-05-23T15:01:{seconds:02d}Z",
        },
        headers=headers,
    )
    assert response.status_code == 200
    return response.json()["alert"]


@pytest.mark.asyncio
async def test_status_200_empty(async_client, auth_headers):
    response = await async_client.get("/api/v1/monitor/status", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert data["total_simulations"] == 0
    assert data["by_status"] == {"running": 0, "triggered": 0, "stopped": 0}


@pytest.mark.asyncio
async def test_monitor_status_endpoint(async_client, auth_headers):
    running = await _create_trailing(async_client, auth_headers, "BTCUSDT")
    triggered = await _create_trailing(async_client, auth_headers, "ETHUSDT")
    await async_client.post(
        f"/api/v1/bots/simulations/{triggered['simulation_id']}/ticks",
        json={
            "symbol": "ETHUSDT",
            "price": "45000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )

    response = await async_client.get("/api/v1/monitor/status", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert running["status"] == "RUNNING"
    assert data["total_simulations"] == 2
    assert data["by_status"]["running"] == 1
    assert data["by_status"]["triggered"] == 1


@pytest.mark.asyncio
async def test_monitor_health_includes_bot_engine_bot_tick_evaluator_websocket_manager_market_data_service_backend(
    async_client, auth_headers
):
    response = await async_client.get("/api/v1/monitor/status", headers=auth_headers)

    assert response.status_code == 200
    components = response.json()["components"]
    assert set(components) >= {
        "bot_engine",
        "bot_tick_evaluator",
        "websocket_manager",
        "market_data_service",
        "backend",
    }


@pytest.mark.asyncio
async def test_alerts_200_empty(async_client, auth_headers):
    response = await async_client.get("/api/v1/monitor/alerts", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert data["alerts"] == []
    assert data["total"] == 0
    assert data["limit"] == 50


@pytest.mark.asyncio
async def test_monitor_alerts_endpoint(async_client, auth_headers):
    alert = await _create_alert(async_client, auth_headers)

    response = await async_client.get("/api/v1/monitor/alerts", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["alerts"][0]["alert_id"] == alert["alert_id"]


@pytest.mark.asyncio
async def test_alerts_limit_param(async_client, auth_headers):
    await _create_alert(async_client, auth_headers, "BTCUSDT", seconds=1)
    await _create_alert(async_client, auth_headers, "ETHUSDT", seconds=2)

    response = await async_client.get(
        "/api/v1/monitor/alerts?limit=1", headers=auth_headers
    )

    assert response.status_code == 200
    data = response.json()
    assert data["limit"] == 1
    assert len(data["alerts"]) == 1


@pytest.mark.asyncio
async def test_alerts_ordered_desc(async_client, auth_headers):
    first = await _create_alert(async_client, auth_headers, "BTCUSDT", seconds=1)
    second = await _create_alert(async_client, auth_headers, "ETHUSDT", seconds=2)

    response = await async_client.get("/api/v1/monitor/alerts", headers=auth_headers)

    assert response.status_code == 200
    alerts = response.json()["alerts"]
    assert alerts[0]["alert_id"] == second["alert_id"]
    assert alerts[1]["alert_id"] == first["alert_id"]


@pytest.mark.asyncio
async def test_alerts_default_limit_50(async_client, auth_headers):
    for idx in range(55):
        await _create_alert(async_client, auth_headers, f"BTC{idx}USDT", seconds=idx % 60)

    response = await async_client.get("/api/v1/monitor/alerts", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert data["limit"] == 50
    assert len(data["alerts"]) == 50
    assert data["total"] == 55


@pytest.mark.asyncio
async def test_monitor_status_under_100ms_smoke(async_client, auth_headers):
    start = time.perf_counter()
    response = await async_client.get("/api/v1/monitor/status", headers=auth_headers)
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert response.status_code == 200
    assert elapsed_ms < 100


@pytest.mark.asyncio
async def test_openapi_contains_phase3a_endpoints(async_client):
    response = await async_client.get("/openapi.json")

    assert response.status_code == 200
    paths = response.json()["paths"]
    expected = {
        "/api/v1/bots/simulations",
        "/api/v1/bots/simulations/{simulation_id}",
        "/api/v1/bots/simulations/{simulation_id}/ticks",
        "/api/v1/bots/simulations/{simulation_id}/stop",
        "/api/v1/monitor/status",
        "/api/v1/monitor/alerts",
        "/api/v1/tutor/explain",
    }
    assert expected.issubset(paths)

    tag_names = {
        tag
        for path in expected
        for operation in paths[path].values()
        for tag in operation.get("tags", [])
    }
    assert {"Bot Engine", "Monitor Agent", "Tutor Agent"}.issubset(tag_names)
    for path in expected:
        for operation in paths[path].values():
            assert "responses" in operation


@pytest.mark.asyncio
async def test_no_auth_401(async_client):
    response = await async_client.get("/api/v1/monitor/status")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_monitor_alerts_cross_user_isolation(async_client, auth_headers, auth_headers_b):
    await _create_alert(async_client, auth_headers)

    response = await async_client.get("/api/v1/monitor/alerts", headers=auth_headers_b)

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 0
    assert data["alerts"] == []

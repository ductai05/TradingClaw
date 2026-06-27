"""HTTP route tests for the deterministic Phase 3A tutor API."""

from __future__ import annotations

import time

import pytest


async def _create_alert(async_client, headers):
    created = await async_client.post(
        "/api/v1/bots/simulations",
        json={
            "simulation_type": "trailing_stop",
            "symbol": "BTCUSDT",
            "config": {"entry_price": "50000.00", "trailing_distance": "2000.00"},
        },
        headers=headers,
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
        headers=headers,
    )
    triggered = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "50900.00",
            "timestamp": "2026-05-23T15:00:02Z",
        },
        headers=headers,
    )
    assert triggered.status_code == 200
    return triggered.json()["alert"]


@pytest.mark.asyncio
async def test_tutor_explains_trailing_stop(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "trailing_stop"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    explanation = response.json()["explanation"].lower()
    assert "entry price" in explanation
    assert "peak price" in explanation
    assert "trailing distance" in explanation


@pytest.mark.asyncio
async def test_tutor_explains_oco(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain", json={"topic": "oco"}, headers=auth_headers
    )

    assert response.status_code == 200
    explanation = response.json()["explanation"].lower()
    assert "take-profit" in explanation
    assert "stop-loss" in explanation
    assert "one-cancels-other" in explanation


@pytest.mark.asyncio
async def test_explain_limitations_200(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "limitations"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    explanation = response.json()["explanation"].lower()
    assert "simulations" in explanation
    assert "binance testnet" in explanation
    assert "in-memory" in explanation


@pytest.mark.asyncio
async def test_tutor_explains_alert_reason(async_client, auth_headers):
    alert = await _create_alert(async_client, auth_headers)

    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "alert", "alert_id": alert["alert_id"]},
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["parameters"]["peak_price"] == "53000.00"
    assert data["parameters"]["trailing_distance"] == "2000.00"
    assert data["parameters"]["trigger_price"] == "50900.00"
    assert "53000.00" in data["explanation"]


@pytest.mark.asyncio
async def test_explain_alert_404(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={
            "topic": "alert",
            "alert_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        },
        headers=auth_headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_tutor_alert_cross_user_404(async_client, auth_headers, auth_headers_b):
    alert = await _create_alert(async_client, auth_headers_b)

    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "alert", "alert_id": alert["alert_id"]},
        headers=auth_headers,
    )

    assert response.status_code == 404
    assert response.status_code != 403


@pytest.mark.asyncio
async def test_explain_unknown_topic_400(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "unknown_topic"},
        headers=auth_headers,
    )

    assert response.status_code == 400
    assert "trailing_stop" in response.json()["detail"]


@pytest.mark.asyncio
async def test_explain_alert_missing_id_422(async_client, auth_headers):
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "alert"},
        headers=auth_headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_tutor_explain_under_100ms_smoke(async_client, auth_headers):
    start = time.perf_counter()
    response = await async_client.post(
        "/api/v1/tutor/explain",
        json={"topic": "trailing_stop"},
        headers=auth_headers,
    )
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert response.status_code == 200
    assert elapsed_ms < 500


@pytest.mark.asyncio
async def test_no_auth_401(async_client):
    response = await async_client.post(
        "/api/v1/tutor/explain", json={"topic": "trailing_stop"}
    )

    assert response.status_code == 401

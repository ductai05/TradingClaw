"""HTTP route tests for Phase 3A bot simulations."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path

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
async def test_no_order_execution_in_phase3a(async_client, auth_headers):
    created = await _create_trailing(async_client, auth_headers)
    response = await async_client.post(
        f"/api/v1/bots/simulations/{created['simulation_id']}/ticks",
        json={
            "symbol": "BTCUSDT",
            "price": "45000.00",
            "timestamp": "2026-05-23T15:00:01Z",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["alert"]["mode"] == "simulation"

    phase3a_files = [
        Path("src/apps/services/bot_engine.py"),
        Path("src/apps/services/simulation_store.py"),
        Path("src/apps/services/monitor_service.py"),
        Path("src/apps/services/tutor_service.py"),
        Path("src/apps/api/routes/bots.py"),
        Path("src/apps/api/routes/monitor.py"),
        Path("src/apps/api/routes/tutor.py"),
    ]
    text = "\n".join(path.read_text(encoding="utf-8") for path in phase3a_files)
    assert not re.search(
        r"place_order|execute_order|submit_order|create_order|LIVE_TRADING_ENABLED",
        text,
    )


def test_no_llm_dependencies_in_phase3a():
    paths = [
        Path("src/apps/services/bot_engine.py"),
        Path("src/apps/services/simulation_store.py"),
        Path("src/apps/services/monitor_service.py"),
        Path("src/apps/services/tutor_service.py"),
        Path("src/apps/api/routes/bots.py"),
        Path("src/apps/api/routes/monitor.py"),
        Path("src/apps/api/routes/tutor.py"),
        Path("requirements.txt"),
        Path("pyproject.toml"),
    ]
    text = "\n".join(path.read_text(encoding="utf-8") for path in paths)

    assert not re.search(
        r"from (langchain|langgraph)|import (langchain|langgraph)|Groq|"
        r"ILLMProvider|llm_provider",
        text,
    )


def test_no_db_migrations_in_phase3a():
    result = subprocess.run(
        ["git", "diff", "--name-only", "--", "src/db"],
        check=True,
        capture_output=True,
        text=True,
    )

    assert result.stdout.strip() == ""

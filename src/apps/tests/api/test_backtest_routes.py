"""Tests for backtest routes."""

from __future__ import annotations

from uuid import uuid4

import pytest
from httpx import AsyncClient

from src.apps.api.routes.backtest import _get_service
from src.apps.services.backtest_service import BacktestService
from src.apps.tests.services.test_backtest_service import FakeMarket, FakeRepo


@pytest.fixture()
def override_backtest_service(test_app):
    market = FakeMarket(closes=[100.0, 105.0, 110.0, 120.0])
    repo = FakeRepo()
    service = BacktestService(market, repo)
    test_app.dependency_overrides[_get_service] = lambda: service
    yield service
    test_app.dependency_overrides.pop(_get_service, None)


@pytest.mark.asyncio
async def test_run_backtest_success(
    async_client: AsyncClient, override_backtest_service, auth_headers
):
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }

    response = await async_client.post(
        "/api/v1/backtest/run", json=payload, headers=auth_headers
    )
    assert response.status_code == 201
    data = response.json()
    assert data["symbol"] == "BTCUSDT"
    assert data["strategy_type"] == "oco"
    assert "metrics" in data
    assert "trades" in data
    assert "equity_curve" in data

    metrics = data["metrics"]
    assert "win_rate_pct" in metrics
    assert "total_return_pct" in metrics
    assert "max_drawdown_pct" in metrics


@pytest.mark.asyncio
async def test_run_backtest_validation_error(
    async_client: AsyncClient, override_backtest_service, auth_headers
):
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }

    response = await async_client.post(
        "/api/v1/backtest/run", json=payload, headers=auth_headers
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_run_backtest_insufficient_data(
    async_client: AsyncClient, test_app, auth_headers
):
    market = FakeMarket(closes=[100.0])
    repo = FakeRepo()
    service = BacktestService(market, repo)
    test_app.dependency_overrides[_get_service] = lambda: service

    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }

    response = await async_client.post(
        "/api/v1/backtest/run", json=payload, headers=auth_headers
    )
    assert response.status_code == 503
    test_app.dependency_overrides.pop(_get_service, None)


@pytest.mark.asyncio
async def test_list_backtest_results(
    async_client: AsyncClient, override_backtest_service, auth_headers
):
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }
    await async_client.post(
        "/api/v1/backtest/run", json=payload, headers=auth_headers
    )

    response = await async_client.get("/api/v1/backtest/results", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["symbol"] == "BTCUSDT"


@pytest.mark.asyncio
async def test_get_backtest_result_success(
    async_client: AsyncClient, override_backtest_service, auth_headers
):
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }
    run_resp = await async_client.post(
        "/api/v1/backtest/run", json=payload, headers=auth_headers
    )
    result_id = run_resp.json()["id"]

    response = await async_client.get(
        f"/api/v1/backtest/results/{result_id}", headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == result_id
    assert data["symbol"] == "BTCUSDT"


@pytest.mark.asyncio
async def test_get_backtest_result_not_found(
    async_client: AsyncClient, override_backtest_service, auth_headers
):
    random_id = str(uuid4())
    response = await async_client.get(
        f"/api/v1/backtest/results/{random_id}", headers=auth_headers
    )
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_backtest_unauthorized(async_client: AsyncClient):
    payload = {
        "symbol": "BTCUSDT",
        "interval": "1h",
        "config": {"strategy": "oco", "take_profit_pct": 10.0, "stop_loss_pct": 20.0},
    }
    response = await async_client.post("/api/v1/backtest/run", json=payload)
    assert response.status_code == 401

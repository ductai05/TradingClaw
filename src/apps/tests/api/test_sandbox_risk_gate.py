"""Integration tests for the RiskGuard pre-check on POST /orders."""

from __future__ import annotations

import pytest

from src.apps.agents.risk_guard_agent import RiskVerdict
from src.apps.api.routes.binance_sandbox import _get_risk_guard


async def _store_testnet_credential(async_client, auth_headers):
    resp = await async_client.put(
        "/api/v1/credentials/binance_testnet",
        json={"api_key": "k", "secret_key": "s", "key_label": "binance-testnet"},
        headers=auth_headers,
    )
    assert resp.status_code == 200


class FakeAgent:
    """Records enforce() calls and returns a preset verdict."""

    def __init__(self, verdict):
        self._verdict = verdict
        self.calls = []

    async def enforce(self, user_id, attempt, confirmed):
        self.calls.append({"confirmed": confirmed})
        return self._verdict


def _fomo_verdict():
    return RiskVerdict(is_anomaly=True, score=-0.13, severity="high",
                       flag="fomo", reasons=["buying into a pump"], degraded=False)


def _limit_order(confirmed=None):
    body = {
        "symbol": "BTCUSDT", "side": "BUY", "type": "LIMIT",
        "quantity": "0.001", "price": "50000.00", "time_in_force": "GTC",
        "client_order_id": f"gate-{confirmed}",
    }
    if confirmed is not None:
        body["confirmed"] = confirmed
    return body


@pytest.mark.asyncio
async def test_anomalous_order_blocked_with_409(test_app, async_client, auth_headers):
    agent = FakeAgent(_fomo_verdict())
    test_app.dependency_overrides[_get_risk_guard] = lambda: agent
    await _store_testnet_credential(async_client, auth_headers)

    resp = await async_client.post("/api/v1/orders", json=_limit_order(confirmed=False), headers=auth_headers)
    assert resp.status_code == 409
    detail = resp.json()["detail"]
    assert detail["code"] == "RISK_ALERT"
    assert detail["flag"] == "fomo"
    assert detail["severity"] == "high"


@pytest.mark.asyncio
async def test_confirmed_override_places_order(test_app, async_client, auth_headers):
    agent = FakeAgent(_fomo_verdict())
    test_app.dependency_overrides[_get_risk_guard] = lambda: agent
    await _store_testnet_credential(async_client, auth_headers)

    resp = await async_client.post("/api/v1/orders", json=_limit_order(confirmed=True), headers=auth_headers)
    assert resp.status_code == 201
    assert agent.calls[-1]["confirmed"] is True


@pytest.mark.asyncio
async def test_normal_order_passes_without_modal(test_app, async_client, auth_headers):
    normal = RiskVerdict(is_anomaly=False, score=0.1, severity="low", flag=None, reasons=[], degraded=False)
    test_app.dependency_overrides[_get_risk_guard] = lambda: FakeAgent(normal)
    await _store_testnet_credential(async_client, auth_headers)

    resp = await async_client.post("/api/v1/orders", json=_limit_order(), headers=auth_headers)
    assert resp.status_code == 201


@pytest.mark.asyncio
async def test_degraded_fails_open(test_app, async_client, auth_headers):
    degraded = RiskVerdict(is_anomaly=False, score=None, severity="unknown",
                           flag=None, reasons=["ml_unavailable"], degraded=True)
    test_app.dependency_overrides[_get_risk_guard] = lambda: FakeAgent(degraded)
    await _store_testnet_credential(async_client, auth_headers)

    resp = await async_client.post("/api/v1/orders", json=_limit_order(), headers=auth_headers)
    assert resp.status_code == 201

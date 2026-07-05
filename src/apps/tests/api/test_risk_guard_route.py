"""Route tests for POST /ml/risk-guard/evaluate."""

from __future__ import annotations

import pytest

from src.apps.api.routes.ml import _get_client
from src.apps.schemas.ml import IsolationForestAnomalyResponse

FOMO_VEC = [1, 120, 0, 0.0, 1.0, 4.5, 0.90, 1, 21]
REVENGE_VEC = [9, 45, 3, -8.4, 2.7, 0.2, 0.85, 0, 2]
NORMAL_VEC = [1, 3600, 0, 1.2, 1.0, 0.3, 0.10, 0, 14]


class FakeClient:
    def __init__(self, response):
        self._response = response
        self.seen = None

    async def evaluate_risk_guard(self, features):
        self.seen = features
        return self._response


def _override(app, response):
    client = FakeClient(response)
    app.dependency_overrides[_get_client] = lambda: client
    return client


@pytest.mark.asyncio
async def test_risk_guard_flags_fomo(test_app, async_client, auth_headers):
    _override(test_app, IsolationForestAnomalyResponse(
        state="available", is_anomaly=True, anomaly_score="-0.13", severity="high"))
    resp = await async_client.post(
        "/api/v1/ml/risk-guard/evaluate", json={"features": FOMO_VEC}, headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["is_anomaly"] is True
    assert body["flag"] == "fomo"
    assert body["degraded"] is False


@pytest.mark.asyncio
async def test_risk_guard_flags_revenge(test_app, async_client, auth_headers):
    _override(test_app, IsolationForestAnomalyResponse(
        state="available", is_anomaly=True, anomaly_score="-0.14", severity="high"))
    resp = await async_client.post(
        "/api/v1/ml/risk-guard/evaluate", json={"features": REVENGE_VEC}, headers=auth_headers)
    assert resp.json()["flag"] == "revenge"


@pytest.mark.asyncio
async def test_risk_guard_normal_passes(test_app, async_client, auth_headers):
    _override(test_app, IsolationForestAnomalyResponse(
        state="available", is_anomaly=False, anomaly_score="0.14", severity="low"))
    resp = await async_client.post(
        "/api/v1/ml/risk-guard/evaluate", json={"features": NORMAL_VEC}, headers=auth_headers)
    body = resp.json()
    assert body["is_anomaly"] is False
    assert body["flag"] is None


@pytest.mark.asyncio
async def test_risk_guard_degraded_when_ml_unavailable(test_app, async_client, auth_headers):
    _override(test_app, IsolationForestAnomalyResponse(state="unavailable"))
    resp = await async_client.post(
        "/api/v1/ml/risk-guard/evaluate", json={"features": FOMO_VEC}, headers=auth_headers)
    body = resp.json()
    assert body["is_anomaly"] is False
    assert body["degraded"] is True


@pytest.mark.asyncio
async def test_risk_guard_requires_auth(async_client):
    resp = await async_client.post("/api/v1/ml/risk-guard/evaluate", json={"features": NORMAL_VEC})
    assert resp.status_code == 401

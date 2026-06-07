"""Route and OpenAPI tests for Phase F0 backend-mediated ML gateway."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest

from src.apps.schemas.ml import (
    FinBertSentimentResponse,
    IsolationForestAnomalyResponse,
    KronosForecastPoint,
    KronosForecastResponse,
    MLModelAvailability,
    MLStatusResponse,
)


class FakeMLClient:
    def __init__(self) -> None:
        self.mode = "available"

    async def get_status(self) -> MLStatusResponse:
        if self.mode == "timeout":
            return MLStatusResponse(
                state="timeout",
                gateway_status="timeout",
                kronos=MLModelAvailability(state="timeout", reason="timeout"),
                finbert=MLModelAvailability(state="timeout", reason="timeout"),
                isolation_forest=MLModelAvailability(state="timeout", reason="timeout"),
                unavailable_reason="timeout",
                message="ML service timed out.",
                checked_at=datetime(2026, 6, 7, tzinfo=timezone.utc),
            )
        if self.mode == "unavailable":
            return MLStatusResponse(
                state="unavailable",
                gateway_status="unavailable",
                kronos=MLModelAvailability(state="unavailable", reason="upstream_error"),
                finbert=MLModelAvailability(state="unavailable", reason="upstream_error"),
                isolation_forest=MLModelAvailability(
                    state="unavailable",
                    reason="upstream_error",
                ),
                unavailable_reason="upstream_error",
                message="ML service is unavailable.",
                checked_at=datetime(2026, 6, 7, tzinfo=timezone.utc),
            )
        return MLStatusResponse(
            state="available",
            gateway_status="available",
            kronos=MLModelAvailability(state="available", model_version="base"),
            finbert=MLModelAvailability(state="available", model_version="quantized"),
            isolation_forest=MLModelAvailability(state="available", model_version="loaded"),
            checked_at=datetime(2026, 6, 7, tzinfo=timezone.utc),
        )

    async def forecast_kronos(self, request) -> KronosForecastResponse:
        if self.mode == "unavailable":
            return KronosForecastResponse(
                state="unavailable",
                symbol=request.symbol,
                interval=request.interval,
                horizon=request.horizon,
                unavailable_reason="upstream_error",
                message="Kronos forecast is unavailable.",
            )
        return KronosForecastResponse(
            state="available",
            symbol=request.symbol,
            interval=request.interval,
            horizon=request.horizon,
            points=[
                KronosForecastPoint(
                    timestamp=datetime(2026, 6, 7, 10, 1, tzinfo=timezone.utc),
                    open="50000.0",
                    high="50100.0",
                    low="49900.0",
                    close="50050.0",
                    volume="12.5",
                )
            ],
            confidence="0.7",
            model_name="kronos",
            model_version="base",
        )

    async def analyze_finbert(self, request) -> FinBertSentimentResponse:
        if self.mode == "unavailable":
            return FinBertSentimentResponse(
                state="unavailable",
                unavailable_reason="upstream_error",
                message="FinBERT sentiment is unavailable.",
            )
        return FinBertSentimentResponse(
            state="available",
            label="positive",
            score="0.9",
            confidence="0.9",
            probabilities={"positive": "0.9", "negative": "0.05", "neutral": "0.05"},
            model_name="finbert",
            model_version="quantized",
        )

    async def detect_isolation_forest(self, request) -> IsolationForestAnomalyResponse:
        if self.mode == "unavailable":
            return IsolationForestAnomalyResponse(
                state="unavailable",
                symbol=request.symbol,
                interval=request.interval,
                unavailable_reason="upstream_error",
                message="Isolation Forest anomaly detection is unavailable.",
            )
        return IsolationForestAnomalyResponse(
            state="available",
            symbol=request.symbol,
            interval=request.interval,
            is_anomaly=True,
            anomaly_score="-0.125",
            threshold="-0.1",
            severity="high",
            model_name="isolation_forest",
            model_version="loaded",
        )


def _protected_header_name() -> str:
    return "-".join(["x", "api", "key"])


@pytest.fixture()
def fake_ml_client(test_app) -> FakeMLClient:
    client = FakeMLClient()
    test_app.state.ml_client = client
    return client


@pytest.mark.asyncio
async def test_ml_status_requires_auth(async_client):
    response = await async_client.get("/api/v1/ml/status")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_ml_status_available_and_sanitized(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.get("/api/v1/ml/status", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["gateway_status"] == "available"
    assert data["kronos"]["state"] == "available"
    text = str(data).lower()
    assert "ml_service_base_url" not in text
    assert "ml_service_api_key" not in text
    assert _protected_header_name() not in text


@pytest.mark.asyncio
async def test_ml_status_unavailable_and_timeout_states(
    async_client,
    auth_headers,
    fake_ml_client,
):
    fake_ml_client.mode = "unavailable"
    unavailable = await async_client.get("/api/v1/ml/status", headers=auth_headers)

    fake_ml_client.mode = "timeout"
    timeout = await async_client.get("/api/v1/ml/status", headers=auth_headers)

    assert unavailable.status_code == 200
    assert unavailable.json()["state"] == "unavailable"
    assert unavailable.json()["unavailable_reason"] == "upstream_error"
    assert timeout.status_code == 200
    assert timeout.json()["state"] == "timeout"
    assert timeout.json()["unavailable_reason"] == "timeout"


@pytest.mark.asyncio
async def test_kronos_forecast_valid_request_and_no_advice(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/kronos/forecast",
        headers=auth_headers,
        json={
            "symbol": "btcusdt",
            "interval": "1m",
            "horizon": 2,
            "candles": [
                {
                    "timestamp": "2026-06-07T10:00:00Z",
                    "open": "49900",
                    "high": "50100",
                    "low": "49850",
                    "close": "50000",
                    "volume": "10",
                }
            ],
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["symbol"] == "BTCUSDT"
    assert data["points"][0]["close"] == "50050.0"
    assert data["advisory"] == "not_trading_advice"
    assert "buy" not in str(data).lower()
    assert "sell" not in str(data).lower()


@pytest.mark.asyncio
async def test_kronos_forecast_invalid_request_rejected(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/kronos/forecast",
        headers=auth_headers,
        json={
            "symbol": "not a symbol",
            "interval": "not-real",
            "horizon": 0,
            "candles": [],
        },
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_kronos_forecast_unavailable_state_is_sanitized(
    async_client,
    auth_headers,
    fake_ml_client,
):
    fake_ml_client.mode = "unavailable"

    response = await async_client.post(
        "/api/v1/ml/kronos/forecast",
        headers=auth_headers,
        json={
            "symbol": "BTCUSDT",
            "interval": "1m",
            "horizon": 1,
            "candles": [
                {
                    "timestamp": "2026-06-07T10:00:00Z",
                    "open": "1",
                    "high": "2",
                    "low": "1",
                    "close": "2",
                    "volume": "3",
                }
            ],
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "unavailable"
    assert data["unavailable_reason"] == "upstream_error"
    text = str(data).lower()
    assert "ml_service_base_url" not in text
    assert "api_key" not in text


@pytest.mark.asyncio
async def test_finbert_sentiment_valid_request_no_raw_text_or_secret(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/finbert/sentiment",
        headers=auth_headers,
        json={"text": "Bitcoin gains after macro news."},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["label"] == "positive"
    text = str(data)
    assert "Bitcoin gains" not in text
    assert "api_key" not in text.lower()


@pytest.mark.asyncio
async def test_finbert_sentiment_invalid_request_rejected(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/finbert/sentiment",
        headers=auth_headers,
        json={"text": ""},
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_isolation_forest_anomaly_valid_request(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/isolation-forest/anomaly",
        headers=auth_headers,
        json={
            "symbol": "BTCUSDT",
            "interval": "1m",
            "features": [0.05, 1200000.0, 0.85],
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["is_anomaly"] is True
    assert data["anomaly_score"] == "-0.125"
    assert data["model_name"] == "isolation_forest"


@pytest.mark.asyncio
async def test_isolation_forest_invalid_request_rejected(
    async_client,
    auth_headers,
    fake_ml_client,
):
    response = await async_client.post(
        "/api/v1/ml/isolation-forest/anomaly",
        headers=auth_headers,
        json={"symbol": "BTCUSDT", "features": []},
    )

    assert response.status_code == 422


def test_openapi_includes_ml_gateway_contracts(test_app, fake_ml_client):
    schema = test_app.openapi()
    paths = schema["paths"]
    expected = {
        "/api/v1/ml/status",
        "/api/v1/ml/kronos/forecast",
        "/api/v1/ml/finbert/sentiment",
        "/api/v1/ml/isolation-forest/anomaly",
    }

    assert expected.issubset(paths)
    components = schema["components"]["schemas"]
    assert "MLStatusResponse" in components
    assert "KronosForecastRequest" in components
    assert "FinBertSentimentRequest" in components
    assert "IsolationForestAnomalyRequest" in components

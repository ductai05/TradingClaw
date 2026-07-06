"""Unit tests for the backend-mediated ML service client."""

from __future__ import annotations

from datetime import datetime, timezone

import httpx
import pytest

from src.apps.core.config import Settings
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    IsolationForestAnomalyRequest,
    KronosCandle,
    KronosForecastRequest,
)
from src.apps.services.ml_client import MLClient


def _settings(**overrides) -> Settings:
    defaults = {
        "ML_SERVICE_BASE_URL": "https://ml.internal",
        "ML_SERVICE_API_KEY": "ml-key",
        "ML_SERVICE_TIMEOUT_SECONDS": 1.0,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _protected_header_name() -> str:
    return "-".join(["X", "API", "Key"])


def _client(handler, **settings_overrides) -> MLClient:
    http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    return MLClient(settings=_settings(**settings_overrides), http_client=http_client)


@pytest.mark.asyncio
async def test_status_available_sanitizes_service_details():
    captured_headers: list[dict[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_headers.append(dict(request.headers))
        assert request.url.path == "/health"
        return httpx.Response(
            200,
            json={
                "status": "healthy",
                "models": {
                    "kronos": "base",
                    "finbert": "quantized",
                    "isolation_forest": "loaded",
                },
            },
        )

    client = _client(handler)

    response = await client.get_status()

    assert response.state == "available"
    assert response.gateway_status == "available"
    assert response.kronos.state == "available"
    assert response.finbert.model_version == "quantized"
    assert response.isolation_forest.state == "available"
    body = response.model_dump_json()
    assert "ml.internal" not in body
    assert "ml-key" not in body
    assert all(_protected_header_name().lower() not in headers for headers in captured_headers)
    await client.close()


@pytest.mark.asyncio
async def test_status_unavailable_when_client_is_not_configured():
    async def handler(request: httpx.Request) -> httpx.Response:
        raise AssertionError("Unconfigured client must not call upstream")

    client = _client(
        handler,
        ML_SERVICE_BASE_URL="",
        ML_SERVICE_API_KEY="",
    )

    response = await client.get_status()

    assert response.state == "unavailable"
    assert response.unavailable_reason == "ml_service_not_configured"
    assert response.kronos.state == "unavailable"
    await client.close()


@pytest.mark.asyncio
async def test_status_timeout_returns_typed_timeout_state():
    async def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.TimeoutException("timed out", request=request)

    client = _client(handler)

    response = await client.get_status()

    assert response.state == "timeout"
    assert response.unavailable_reason == "timeout"
    assert "ml.internal" not in response.model_dump_json()
    await client.close()


@pytest.mark.asyncio
async def test_kronos_forecast_posts_api_key_and_returns_sanitized_points():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/predict/kronos"
        assert request.headers[_protected_header_name()] == "ml-key"
        payload = request.read().decode()
        assert "BTCUSDT" not in payload
        return httpx.Response(
            200,
            json={
                "model_size": "base",
                "prediction_length": 2,
                "predictions": [
                    {
                        "timestamp": "2026-06-07T10:01:00Z",
                        "open": 50000.0,
                        "high": 50100.0,
                        "low": 49900.0,
                        "close": 50050.0,
                        "volume": 12.5,
                    }
                ],
            },
        )

    client = _client(handler)
    request = KronosForecastRequest(
        symbol="btcusdt",
        interval="1m",
        horizon=2,
        candles=[
            KronosCandle(
                timestamp=datetime(2026, 6, 7, 10, 0, tzinfo=timezone.utc),
                open="49900",
                high="50100",
                low="49850",
                close="50000",
                volume="10",
            )
        ],
    )

    response = await client.forecast_kronos(request)

    assert response.state == "available"
    assert response.symbol == "BTCUSDT"
    assert response.interval == "1m"
    assert response.horizon == 2
    assert response.points[0].close == "50050.0"
    assert response.model_name == "kronos"
    assert response.model_version == "base"
    assert response.advisory == "not_trading_advice"
    body = response.model_dump_json()
    assert "ml-key" not in body
    assert "ml.internal" not in body
    await client.close()


@pytest.mark.asyncio
async def test_kronos_forecast_upstream_error_is_sanitized():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, text="stack trace with internal host")

    client = _client(handler)
    request = KronosForecastRequest(
        symbol="BTCUSDT",
        interval="1m",
        horizon=1,
        candles=[
            KronosCandle(
                timestamp=datetime(2026, 6, 7, tzinfo=timezone.utc),
                open="1",
                high="2",
                low="1",
                close="2",
                volume="3",
            )
        ],
    )

    response = await client.forecast_kronos(request)

    assert response.state == "unavailable"
    assert response.unavailable_reason == "model_error"
    assert "stack trace" not in response.model_dump_json()
    await client.close()


@pytest.mark.asyncio
async def test_finbert_sentiment_does_not_echo_raw_text_or_secrets():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/sentiment/finbert"
        assert request.headers[_protected_header_name()] == "ml-key"
        return httpx.Response(
            200,
            json={
                "text": "raw text must not be returned by gateway",
                "sentiment": "positive",
                "probabilities": {
                    "positive": 0.9,
                    "negative": 0.05,
                    "neutral": 0.05,
                },
            },
        )

    client = _client(handler)

    response = await client.analyze_finbert(
        FinBertSentimentRequest(text="Bitcoin gains after market update.")
    )

    assert response.state == "available"
    assert response.label == "positive"
    assert response.score == "0.9"
    body = response.model_dump_json()
    assert "Bitcoin gains" not in body
    assert "raw text" not in body
    assert "ml-key" not in body
    await client.close()


@pytest.mark.asyncio
async def test_isolation_forest_anomaly_maps_safe_fields():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/anomaly/isolation-forest"
        assert request.headers[_protected_header_name()] == "ml-key"
        return httpx.Response(
            200,
            json={
                "is_anomaly": 1,
                "score": -0.125,
                "threshold": -0.1,
                "severity": "high",
            },
        )

    client = _client(handler)

    response = await client.detect_isolation_forest(
        IsolationForestAnomalyRequest(
            symbol="BTCUSDT",
            interval="1m",
            features=[0.05, 1200000.0, 0.85],
        )
    )

    assert response.state == "available"
    assert response.is_anomaly is True
    assert response.anomaly_score == "-0.125"
    assert response.threshold == "-0.1"
    assert response.severity == "high"
    assert response.model_name == "isolation_forest"
    await client.close()

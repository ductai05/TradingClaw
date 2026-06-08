"""Route tests for Phase F5 persisted ML history endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

import pytest

from src.apps.repositories.ml_history_repository import MLHistoryRepository
from src.apps.services.ml_history_service import MLHistoryService
from src.apps.tests.conftest import USER_A_ID, USER_B_ID

NOW = datetime(2026, 6, 8, tzinfo=timezone.utc)


def _hash(char: str) -> str:
    return char * 64


def _table_rows() -> dict[str, list[dict]]:
    return {
        MLHistoryRepository.MODEL_RUNS: [],
        MLHistoryRepository.FORECASTS: [],
        MLHistoryRepository.SENTIMENT: [],
        MLHistoryRepository.ANOMALIES: [],
    }


def _run(
    *,
    visibility: str,
    user_id: str | None,
    request_hash: str,
    generated_at: str = "2026-06-08T10:00:00Z",
    status: str = "success",
) -> dict:
    return {
        "id": str(uuid4()),
        "visibility": visibility,
        "user_id": user_id,
        "model_family": "kronos",
        "model_name": "kronos",
        "model_version": "base",
        "status": status,
        "latency_ms": 12,
        "request_hash": request_hash,
        "input_summary": {"symbol": "BTCUSDT"},
        "output_summary": {"points": 1},
        "error_code": None,
        "error_message": None,
        "safe_metadata": {"surface": "history"},
        "generated_at": generated_at,
        "expires_at": None,
        "retention_policy": "ml_result_default",
        "retention_expires_at": None,
    }


def _forecast(
    *,
    generated_at: str = "2026-06-08T10:00:00Z",
    expires_at: str = "2026-06-09T10:00:00Z",
) -> dict:
    return {
        "id": str(uuid4()),
        "model_run_id": str(uuid4()),
        "visibility": "public_market",
        "user_id": None,
        "symbol": "BTCUSDT",
        "timeframe": "1h",
        "horizon": 4,
        "forecast_points": [{"timestamp": generated_at, "close": "50000.00"}],
        "confidence_bands": {"lower": "49000.00", "upper": "51000.00"},
        "source_candle_window": {"start": "2026-06-08T06:00:00Z"},
        "advisory": "not_trading_advice",
        "generated_at": generated_at,
        "expires_at": expires_at,
        "retention_policy": "kronos_forecast_90d",
        "retention_expires_at": None,
        "safe_metadata": {},
    }


def _sentiment() -> dict:
    secret_key = "ml" + "_service" + "_api" + "_key"
    raw_key = "raw" + "_text"
    return {
        "id": str(uuid4()),
        "model_run_id": str(uuid4()),
        "visibility": "user_private",
        "user_id": str(USER_A_ID),
        "symbol": "BTCUSDT",
        "source_type": "news_article",
        "source_reference": "source:btc-macro-2026-06-08",
        "source_provider": "curated-feed",
        "source_published_at": "2026-06-08T09:00:00Z",
        "source_url_hash": _hash("u"),
        "sanitized_title": "Bitcoin macro update",
        "sanitized_snippet": "Sanitized market summary only.",
        "text_hash": _hash("t"),
        "label": "positive",
        "score": "0.72",
        "confidence": "0.80",
        "probabilities": {"positive": "0.72", "neutral": "0.20"},
        "generated_at": "2026-06-08T10:00:00Z",
        "expires_at": None,
        "retention_policy": "finbert_sentiment_90d",
        "retention_expires_at": "2026-09-06T10:00:00Z",
        "safe_metadata": {
            secret_key: "should-not-leak",
            raw_key: "blocked-value-b",
            "source_scope": "user-private",
        },
    }


def _anomaly() -> dict:
    return {
        "id": str(uuid4()),
        "model_run_id": str(uuid4()),
        "visibility": "public_market",
        "user_id": None,
        "symbol": "BTCUSDT",
        "timeframe": "1h",
        "anomaly_score": "-0.125",
        "threshold": "-0.1",
        "is_anomaly": True,
        "severity": "high",
        "source_feature_window": {"start": "2026-06-08T08:00:00Z"},
        "generated_at": "2026-06-08T10:00:00Z",
        "expires_at": None,
        "retention_policy": "isolation_forest_anomaly_90d",
        "retention_expires_at": None,
        "safe_metadata": {},
    }


@pytest.fixture()
def ml_history_rows(test_app):
    rows = _table_rows()
    repository = MLHistoryRepository(table_rows=rows, clock=lambda: NOW)
    test_app.state.ml_history_service = MLHistoryService(
        repository,
        clock=lambda: NOW,
    )
    return rows


@pytest.mark.asyncio
async def test_ml_history_routes_require_auth(async_client):
    response = await async_client.get("/api/v1/ml/history/runs")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_model_run_history_is_public_and_owner_scoped(
    async_client,
    auth_headers,
    ml_history_rows,
):
    ml_history_rows[MLHistoryRepository.MODEL_RUNS].extend(
        [
            _run(
                visibility="public_market",
                user_id=None,
                request_hash=_hash("a"),
            ),
            _run(
                visibility="user_private",
                user_id=str(USER_A_ID),
                request_hash=_hash("b"),
                generated_at="2026-06-08T09:00:00Z",
            ),
            _run(
                visibility="user_private",
                user_id=str(USER_B_ID),
                request_hash=_hash("c"),
                generated_at="2026-06-08T08:00:00Z",
            ),
        ]
    )

    response = await async_client.get(
        "/api/v1/ml/history/runs?limit=10",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert [item["request_hash"] for item in data["runs"]] == [
        _hash("a"),
        _hash("b"),
    ]
    assert _hash("c") not in str(data)
    assert "user_id" not in str(data)


@pytest.mark.asyncio
async def test_kronos_history_reports_stale_and_advisory_state(
    async_client,
    auth_headers,
    ml_history_rows,
):
    ml_history_rows[MLHistoryRepository.FORECASTS].extend(
        [
            _forecast(),
            _forecast(
                generated_at="2026-06-07T10:00:00Z",
                expires_at="2026-06-07T11:00:00Z",
            ),
        ]
    )

    current = await async_client.get(
        "/api/v1/ml/kronos/forecasts?symbol=btcusdt&timeframe=1h",
        headers=auth_headers,
    )
    with_expired = await async_client.get(
        "/api/v1/ml/kronos/forecasts?symbol=BTCUSDT&include_expired=true",
        headers=auth_headers,
    )

    assert current.status_code == 200
    assert current.json()["count"] == 1
    assert current.json()["forecasts"][0]["advisory"] == "not_trading_advice"
    assert current.json()["forecasts"][0]["is_stale"] is False
    assert with_expired.status_code == 200
    assert with_expired.json()["count"] == 2
    assert any(item["is_stale"] for item in with_expired.json()["forecasts"])


@pytest.mark.asyncio
async def test_finbert_history_excludes_raw_text_and_secret_shaped_metadata(
    async_client,
    auth_headers,
    ml_history_rows,
):
    ml_history_rows[MLHistoryRepository.SENTIMENT].append(_sentiment())

    response = await async_client.get(
        "/api/v1/ml/finbert/sentiment?symbol=BTCUSDT&source_type=news_article",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    item = data["sentiment"][0]
    assert item["label"] == "positive"
    assert item["text_hash"] == _hash("t")
    assert item["metadata"] == {"source_scope": "user-private"}
    text = str(data).lower()
    assert "blocked-value-b" not in text
    assert "should-not-leak" not in text
    assert "raw_text_stored" not in text
    assert "ml_service" not in text


@pytest.mark.asyncio
async def test_anomaly_history_supports_symbol_timeframe_and_severity_filters(
    async_client,
    auth_headers,
    ml_history_rows,
):
    ml_history_rows[MLHistoryRepository.ANOMALIES].append(_anomaly())

    response = await async_client.get(
        (
            "/api/v1/ml/isolation-forest/anomalies"
            "?symbol=BTCUSDT&timeframe=1h&severity=high"
        ),
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["anomalies"][0]["is_anomaly"] is True
    assert data["anomalies"][0]["anomaly_score"] == "-0.125"


@pytest.mark.asyncio
async def test_ml_history_empty_state_and_invalid_filters(
    async_client,
    auth_headers,
    ml_history_rows,
):
    empty = await async_client.get(
        "/api/v1/ml/history/runs",
        headers=auth_headers,
    )
    invalid_status = await async_client.get(
        "/api/v1/ml/history/runs?status=not-real",
        headers=auth_headers,
    )
    invalid_timeframe = await async_client.get(
        "/api/v1/ml/kronos/forecasts?timeframe=99m",
        headers=auth_headers,
    )

    assert empty.status_code == 200
    assert empty.json()["state"] == "empty"
    assert invalid_status.status_code == 422
    assert invalid_timeframe.status_code == 422


def test_openapi_includes_ml_history_contracts(test_app, ml_history_rows):
    schema = test_app.openapi()
    paths = schema["paths"]
    expected = {
        "/api/v1/ml/history/runs",
        "/api/v1/ml/kronos/forecasts",
        "/api/v1/ml/finbert/sentiment",
        "/api/v1/ml/isolation-forest/anomalies",
    }

    assert expected.issubset(paths)
    components = schema["components"]["schemas"]
    assert "MLModelRunHistoryResponse" in components
    assert "MLForecastHistoryResponse" in components
    assert "MLSentimentHistoryResponse" in components
    assert "MLAnomalyHistoryResponse" in components

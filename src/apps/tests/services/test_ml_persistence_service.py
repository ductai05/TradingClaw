"""Tests for write-through persistence of successful ML gateway results."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

import pytest

from src.apps.services.ml_persistence_service import MLResultPersistenceService
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosCandle,
    KronosForecastPoint,
    KronosForecastRequest,
    KronosForecastResponse,
)

USER_ID = UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")


class FakeWriter:
    """Capture inserted rows; optionally fail on the model-run insert."""

    def __init__(self, *, fail: bool = False) -> None:
        self.model_runs: list[dict] = []
        self.forecasts: list[dict] = []
        self.sentiment: list[dict] = []
        self.anomalies: list[dict] = []
        self._fail = fail

    async def insert_model_run(self, row: dict) -> dict:
        if self._fail:
            raise RuntimeError("db unavailable")
        self.model_runs.append(row)
        return {"id": "11111111-1111-4111-8111-111111111111"}

    async def insert_forecast(self, row: dict) -> dict:
        self.forecasts.append(row)
        return {"id": "forecast-row"}

    async def insert_sentiment(self, row: dict) -> dict:
        self.sentiment.append(row)
        return {"id": "sentiment-row"}

    async def insert_anomaly(self, row: dict) -> dict:
        self.anomalies.append(row)
        return {"id": "anomaly-row"}


def _forecast_request() -> KronosForecastRequest:
    return KronosForecastRequest(
        symbol="BTCUSDT",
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


def _forecast_response(state: str = "available") -> KronosForecastResponse:
    return KronosForecastResponse(
        state=state,
        symbol="BTCUSDT",
        interval="1m",
        horizon=2,
        points=[
            KronosForecastPoint(
                timestamp=datetime(2026, 6, 7, 10, 1, tzinfo=timezone.utc),
                close="50050.0",
            )
        ],
        confidence="0.7",
        model_name="kronos",
        model_version="base",
    )


@pytest.mark.asyncio
async def test_persist_forecast_writes_model_run_and_typed_row():
    writer = FakeWriter()
    service = MLResultPersistenceService(writer)

    await service.persist_forecast(
        request=_forecast_request(),
        response=_forecast_response(),
        latency_ms=42,
    )

    assert len(writer.model_runs) == 1
    run = writer.model_runs[0]
    assert run["model_family"] == "kronos"
    assert run["status"] == "success"
    assert run["visibility"] == "public_market"
    assert run["user_id"] is None
    assert run["latency_ms"] == 42
    assert 32 <= len(run["request_hash"]) <= 128

    assert len(writer.forecasts) == 1
    forecast = writer.forecasts[0]
    assert forecast["model_run_id"] == "11111111-1111-4111-8111-111111111111"
    assert forecast["symbol"] == "BTCUSDT"
    assert forecast["timeframe"] == "1m"
    assert forecast["forecast_points"][0]["close"] == "50050.0"
    assert forecast["expires_at"] > forecast["generated_at"]


@pytest.mark.asyncio
async def test_persist_forecast_skips_when_not_available():
    writer = FakeWriter()
    service = MLResultPersistenceService(writer)

    await service.persist_forecast(
        request=_forecast_request(),
        response=_forecast_response(state="unavailable"),
    )

    assert writer.model_runs == []
    assert writer.forecasts == []


@pytest.mark.asyncio
async def test_persist_forecast_swallows_insert_failure():
    writer = FakeWriter(fail=True)
    service = MLResultPersistenceService(writer)

    # Must not raise even though the model-run insert fails.
    await service.persist_forecast(
        request=_forecast_request(),
        response=_forecast_response(),
    )

    assert writer.model_runs == []
    assert writer.forecasts == []


@pytest.mark.asyncio
async def test_persist_sentiment_is_user_private_without_raw_text():
    writer = FakeWriter()
    service = MLResultPersistenceService(writer)
    request = FinBertSentimentRequest(text="Bitcoin gains after macro news.")
    response = FinBertSentimentResponse(
        state="available",
        label="positive",
        score="0.9",
        confidence="0.9",
        probabilities={"positive": "0.9", "negative": "0.05", "neutral": "0.05"},
        model_name="finbert",
        model_version="quantized",
    )

    await service.persist_sentiment(
        request=request,
        response=response,
        user_id=USER_ID,
        latency_ms=10,
    )

    assert len(writer.model_runs) == 1
    run = writer.model_runs[0]
    assert run["model_family"] == "finbert"
    assert run["visibility"] == "user_private"
    assert run["user_id"] == str(USER_ID)

    assert len(writer.sentiment) == 1
    row = writer.sentiment[0]
    assert row["source_type"] == "user_private_note"
    assert row["label"] == "positive"
    assert row["score"] == 0.9
    assert row["retention_expires_at"] >= row["generated_at"]
    # Raw text must never be persisted.
    assert "Bitcoin gains" not in str(writer.model_runs) + str(writer.sentiment)


@pytest.mark.asyncio
async def test_persist_anomaly_requires_symbol_and_interval():
    writer = FakeWriter()
    service = MLResultPersistenceService(writer)

    with_context = IsolationForestAnomalyResponse(
        state="available",
        symbol="BTCUSDT",
        interval="1m",
        is_anomaly=True,
        anomaly_score="-0.125",
        threshold="-0.1",
        severity="high",
        model_name="isolation_forest",
        model_version="loaded",
    )
    await service.persist_anomaly(
        request=IsolationForestAnomalyRequest(
            features=[0.05, 1200000.0, 0.85], symbol="BTCUSDT", interval="1m"
        ),
        response=with_context,
    )

    assert len(writer.model_runs) == 1
    assert len(writer.anomalies) == 1
    anomaly = writer.anomalies[0]
    assert anomaly["visibility"] == "public_market"
    assert anomaly["symbol"] == "BTCUSDT"
    assert anomaly["timeframe"] == "1m"
    assert anomaly["is_anomaly"] is True
    assert anomaly["anomaly_score"] == -0.125

    # No symbol/interval -> nothing persisted (typed table requires both).
    writer_no_ctx = FakeWriter()
    service_no_ctx = MLResultPersistenceService(writer_no_ctx)
    await service_no_ctx.persist_anomaly(
        request=IsolationForestAnomalyRequest(features=[0.05, 1200000.0, 0.85]),
        response=IsolationForestAnomalyResponse(
            state="available",
            is_anomaly=True,
            anomaly_score="-0.125",
            severity="high",
        ),
    )
    assert writer_no_ctx.model_runs == []
    assert writer_no_ctx.anomalies == []

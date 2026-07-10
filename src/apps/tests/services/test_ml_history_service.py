"""Repository and service tests for Phase F5 ML history reads."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

import pytest

from src.apps.repositories.ml_history_repository import (
    MLHistoryQuery,
    MLHistoryRepository,
)
from src.apps.services.ml_history_service import MLHistoryService
from src.apps.tests.conftest import USER_A_ID, USER_B_ID

NOW = datetime(2026, 6, 8, tzinfo=timezone.utc)


def _hash(char: str) -> str:
    return char * 64


def _run(
    *,
    visibility: str,
    user_id: str | None,
    generated_at: str,
    request_hash: str,
    status: str = "success",
    expires_at: str | None = None,
    safe_metadata: dict | None = None,
) -> dict:
    return {
        "id": str(uuid4()),
        "visibility": visibility,
        "user_id": user_id,
        "model_family": "kronos",
        "model_name": "kronos",
        "model_version": "base",
        "status": status,
        "latency_ms": 42,
        "request_hash": request_hash,
        "input_summary": {"symbol": "BTCUSDT"},
        "output_summary": {"points": 2},
        "error_code": None,
        "error_message": None,
        "safe_metadata": safe_metadata or {},
        "generated_at": generated_at,
        "expires_at": expires_at,
        "retention_policy": "ml_result_default",
        "retention_expires_at": None,
    }


def _forecast(
    *,
    visibility: str = "public_market",
    user_id: str | None = None,
    generated_at: str = "2026-06-08T10:00:00Z",
    expires_at: str = "2026-06-09T10:00:00Z",
) -> dict:
    return {
        "id": str(uuid4()),
        "model_run_id": str(uuid4()),
        "visibility": visibility,
        "user_id": user_id,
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


@pytest.mark.asyncio
async def test_repository_lists_public_and_owner_private_records_only():
    rows = {
        MLHistoryRepository.MODEL_RUNS: [
            _run(
                visibility="public_market",
                user_id=None,
                generated_at="2026-06-08T10:00:00Z",
                request_hash=_hash("a"),
            ),
            _run(
                visibility="user_private",
                user_id=str(USER_A_ID),
                generated_at="2026-06-08T09:00:00Z",
                request_hash=_hash("b"),
            ),
            _run(
                visibility="user_private",
                user_id=str(USER_B_ID),
                generated_at="2026-06-08T08:00:00Z",
                request_hash=_hash("c"),
            ),
        ]
    }
    repository = MLHistoryRepository(table_rows=rows, clock=lambda: NOW)

    page = await repository.list_model_runs(
        USER_A_ID,
        MLHistoryQuery(limit=10),
    )

    hashes = [row["request_hash"] for row in page.rows]
    assert hashes == [_hash("a"), _hash("b")]
    assert _hash("c") not in hashes


@pytest.mark.asyncio
async def test_repository_paginates_and_preserves_filters():
    rows = {
        MLHistoryRepository.MODEL_RUNS: [
            _run(
                visibility="public_market",
                user_id=None,
                generated_at=f"2026-06-08T1{hour}:00:00Z",
                request_hash=_hash(str(hour)),
            )
            for hour in range(3)
        ]
    }
    rows[MLHistoryRepository.MODEL_RUNS].append(
        _run(
            visibility="public_market",
            user_id=None,
            generated_at="2026-06-08T13:00:00Z",
            request_hash=_hash("x"),
            status="timeout",
        )
    )
    repository = MLHistoryRepository(table_rows=rows, clock=lambda: NOW)

    first = await repository.list_model_runs(
        USER_A_ID,
        MLHistoryQuery(filters={"status": "success"}, limit=2),
    )
    second = await repository.list_model_runs(
        USER_A_ID,
        MLHistoryQuery(
            filters={"status": "success"},
            limit=2,
            cursor=first.next_cursor,
        ),
    )

    assert len(first.rows) == 2
    assert first.next_cursor is not None
    assert all(row["status"] == "success" for row in first.rows)
    assert len(second.rows) == 1
    assert second.next_cursor is None


@pytest.mark.asyncio
async def test_repository_hides_expired_rows_unless_requested():
    rows = {
        MLHistoryRepository.FORECASTS: [
            _forecast(expires_at="2026-06-09T10:00:00Z"),
            _forecast(
                generated_at="2026-06-07T10:00:00Z",
                expires_at="2026-06-07T11:00:00Z",
            ),
        ]
    }
    repository = MLHistoryRepository(table_rows=rows, clock=lambda: NOW)

    current = await repository.list_forecasts(USER_A_ID, MLHistoryQuery(limit=10))
    with_expired = await repository.list_forecasts(
        USER_A_ID,
        MLHistoryQuery(limit=10, include_expired=True),
    )

    assert len(current.rows) == 1
    assert len(with_expired.rows) == 2


@pytest.mark.asyncio
async def test_service_returns_unavailable_when_persistence_fails():
    class BrokenRepository:
        async def list_model_runs(self, *_args, **_kwargs):
            raise RuntimeError("database offline")

    service = MLHistoryService(BrokenRepository(), clock=lambda: NOW)

    response = await service.list_model_runs(USER_A_ID)

    assert response.state == "unavailable"
    assert response.unavailable_reason == "persistence_unavailable"
    assert response.runs == []


@pytest.mark.asyncio
async def test_service_sanitizes_metadata_and_marks_stale_rows():
    raw_key = "raw" + "_text"
    rows = {
        MLHistoryRepository.MODEL_RUNS: [
            _run(
                visibility="public_market",
                user_id=None,
                generated_at="2026-06-07T10:00:00Z",
                expires_at="2026-06-07T11:00:00Z",
                request_hash=_hash("d"),
                safe_metadata={
                    raw_key: "blocked-value-a",
                    "headers": {"authorization": "Bearer hidden"},
                    "safe_source": "history-test",
                },
            )
        ]
    }
    repository = MLHistoryRepository(table_rows=rows, clock=lambda: NOW)
    service = MLHistoryService(repository, clock=lambda: NOW)

    response = await service.list_model_runs(
        USER_A_ID,
        include_expired=True,
    )

    assert response.state == "available"
    run = response.runs[0]
    assert run.is_stale is True
    assert run.metadata == {"safe_source": "history-test"}
    text = str(response.model_dump()).lower()
    assert "blocked-value-a" not in text
    assert "authorization" not in text

"""Write-through persistence of successful ML gateway results.

Each successful live model call is stored as one ``ml_model_runs`` row plus the
matching typed result row (``ml_forecasts`` / ``ml_sentiment_results`` /
``ml_anomaly_events``) linked by ``model_run_id``. The read side
(:mod:`ml_history_service`) and the web Report panels read exactly these rows.

Persistence is strictly best-effort: any failure is logged and swallowed so the
API still returns the gateway result to the caller.
"""

from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Any
from uuid import UUID

from src.apps.repositories.ml_result_writer_repository import (
    MLResultWriterRepository,
)
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosForecastRequest,
    KronosForecastResponse,
)

logger = logging.getLogger(__name__)

# Retention window matches the per-table ``*_90d`` retention policy defaults in
# migration 006_ml_result_persistence.sql.
_RETENTION_DAYS = 90


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _numeric(value: Any) -> float | None:
    """Coerce a sanitized decimal-string to float, or ``None`` if not finite."""
    if value is None:
        return None
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None
    if not parsed.is_finite():
        return None
    return float(parsed)


def _request_hash(*parts: Any) -> str:
    """Stable 64-char hex digest (satisfies the 32-128 length constraint)."""
    canonical = json.dumps([str(part) for part in parts], separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class MLResultPersistenceService:
    """Persist successful ML results best-effort; never raise to the caller."""

    def __init__(
        self,
        repository: MLResultWriterRepository,
        *,
        clock=_utc_now,
    ) -> None:
        self._repository = repository
        self._clock = clock

    def _retention(self, generated_at: datetime) -> datetime:
        return generated_at + timedelta(days=_RETENTION_DAYS)

    async def persist_forecast(
        self,
        *,
        request: KronosForecastRequest,
        response: KronosForecastResponse,
        latency_ms: int | None = None,
    ) -> None:
        """Persist a public-market Kronos forecast and its model run."""
        if response.state != "available":
            return
        try:
            generated_at = response.generated_at
            expires_at = self._retention(generated_at)
            run_row = {
                "visibility": "public_market",
                "user_id": None,
                "model_family": "kronos",
                "model_name": response.model_name or "kronos",
                "model_version": response.model_version or None,
                "status": "success",
                "latency_ms": latency_ms,
                "request_hash": _request_hash(
                    "kronos",
                    response.symbol,
                    response.interval,
                    response.horizon,
                    len(request.candles),
                    request.candles[-1].timestamp.isoformat(),
                ),
                "input_summary": {
                    "symbol": response.symbol,
                    "interval": response.interval,
                    "horizon": response.horizon,
                    "candle_count": len(request.candles),
                },
                "output_summary": {
                    "point_count": len(response.points),
                    "confidence": response.confidence,
                },
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                    "confidence": response.confidence,
                },
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
            }
            run = await self._repository.insert_model_run(run_row)
            run_id = run.get("id")
            if not run_id:
                return
            forecast_row = {
                "model_run_id": run_id,
                "visibility": "public_market",
                "user_id": None,
                "symbol": response.symbol,
                "timeframe": response.interval,
                "horizon": response.horizon,
                "forecast_points": [
                    point.model_dump(mode="json") for point in response.points
                ],
                "source_candle_window": {
                    "interval": response.interval,
                    "candle_count": len(request.candles),
                    "first_timestamp": request.candles[0].timestamp.isoformat(),
                    "last_timestamp": request.candles[-1].timestamp.isoformat(),
                },
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                    "confidence": response.confidence,
                },
            }
            await self._repository.insert_forecast(forecast_row)
        except Exception:
            logger.warning(
                "Failed to persist Kronos forecast result (best-effort)",
                exc_info=True,
            )

    async def persist_sentiment(
        self,
        *,
        request: FinBertSentimentRequest,
        response: FinBertSentimentResponse,
        user_id: UUID,
        latency_ms: int | None = None,
    ) -> None:
        """Persist a user-private FinBERT sentiment result and its model run."""
        if response.state != "available" or response.label is None:
            return
        try:
            generated_at = response.generated_at
            expires_at = self._retention(generated_at)
            text_hash = hashlib.sha256(request.text.encode("utf-8")).hexdigest()
            source_reference = (request.source_ref or "user_submission")[:512]
            run_row = {
                "visibility": "user_private",
                "user_id": str(user_id),
                "model_family": "finbert",
                "model_name": response.model_name or "finbert",
                "model_version": response.model_version or None,
                "status": "success",
                "latency_ms": latency_ms,
                "request_hash": _request_hash("finbert", user_id, text_hash),
                "input_summary": {
                    "source_reference": source_reference,
                    "text_hash": text_hash,
                },
                "output_summary": {
                    "label": response.label,
                    "score": response.score,
                    "confidence": response.confidence,
                },
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                },
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
            }
            run = await self._repository.insert_model_run(run_row)
            run_id = run.get("id")
            if not run_id:
                return
            sentiment_row = {
                "model_run_id": run_id,
                "visibility": "user_private",
                "user_id": str(user_id),
                "source_type": "user_private_note",
                "source_reference": source_reference,
                "text_hash": text_hash,
                "label": response.label,
                "score": _numeric(response.score),
                "confidence": _numeric(response.confidence),
                "probabilities": dict(response.probabilities),
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                },
            }
            await self._repository.insert_sentiment(sentiment_row)
        except Exception:
            logger.warning(
                "Failed to persist FinBERT sentiment result (best-effort)",
                exc_info=True,
            )

    async def persist_anomaly(
        self,
        *,
        request: IsolationForestAnomalyRequest,
        response: IsolationForestAnomalyResponse,
        latency_ms: int | None = None,
    ) -> None:
        """Persist a public-market Isolation Forest anomaly and its model run.

        Requires a symbol and interval (the typed table constrains both NOT
        NULL); anomaly checks without market context are skipped silently.
        """
        if response.state != "available" or response.is_anomaly is None:
            return
        if not response.symbol or not response.interval:
            return
        try:
            generated_at = response.generated_at
            expires_at = self._retention(generated_at)
            run_row = {
                "visibility": "public_market",
                "user_id": None,
                "model_family": "isolation_forest",
                "model_name": response.model_name or "isolation_forest",
                "model_version": response.model_version or None,
                "status": "success",
                "latency_ms": latency_ms,
                "request_hash": _request_hash(
                    "isolation_forest",
                    response.symbol,
                    response.interval,
                    len(request.features),
                ),
                "input_summary": {
                    "symbol": response.symbol,
                    "interval": response.interval,
                    "feature_count": len(request.features),
                },
                "output_summary": {
                    "is_anomaly": response.is_anomaly,
                    "anomaly_score": response.anomaly_score,
                    "severity": response.severity,
                },
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                },
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
            }
            run = await self._repository.insert_model_run(run_row)
            run_id = run.get("id")
            if not run_id:
                return
            anomaly_row = {
                "model_run_id": run_id,
                "visibility": "public_market",
                "user_id": None,
                "symbol": response.symbol,
                "timeframe": response.interval,
                "anomaly_score": _numeric(response.anomaly_score),
                "threshold": _numeric(response.threshold),
                "is_anomaly": bool(response.is_anomaly),
                "severity": response.severity or "unknown",
                "source_feature_window": {
                    "feature_count": len(request.features),
                },
                "generated_at": generated_at.isoformat(),
                "expires_at": expires_at.isoformat(),
                "retention_expires_at": expires_at.isoformat(),
                "safe_metadata": {
                    "model_name": response.model_name,
                    "model_version": response.model_version,
                },
            }
            await self._repository.insert_anomaly(anomaly_row)
        except Exception:
            logger.warning(
                "Failed to persist Isolation Forest anomaly result (best-effort)",
                exc_info=True,
            )

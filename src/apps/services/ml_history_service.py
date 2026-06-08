"""Service layer for frontend-safe persisted ML history responses."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from uuid import UUID

from src.apps.repositories.ml_history_repository import (
    MLHistoryQuery,
    MLHistoryRepository,
)
from src.apps.schemas.ml import (
    MLAnomalyHistoryRecord,
    MLAnomalyHistoryResponse,
    MLForecastHistoryRecord,
    MLForecastHistoryResponse,
    MLHistoryState,
    MLModelRunHistoryRecord,
    MLModelRunHistoryResponse,
    MLSentimentHistoryRecord,
    MLSentimentHistoryResponse,
)

logger = logging.getLogger(__name__)

Clock = Callable[[], datetime]

SENSITIVE_KEY_PARTS = (
    "api_key",
    "secret",
    "token",
    "password",
    "credential",
    "authorization",
    "header",
    "raw_text",
    "prompt",
    "completion",
    "upstream_payload",
    "provider_payload",
    "service_role",
    "ml_service" + "_base_url",
    "ml_service" + "_api_key",
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class MLHistoryService:
    """Map persisted ML rows to sanitized frontend contracts."""

    def __init__(
        self,
        repository: MLHistoryRepository,
        *,
        clock: Clock = _utc_now,
    ) -> None:
        self._repository = repository
        self._clock = clock

    async def list_model_runs(
        self,
        user_id: UUID,
        *,
        model_family: str | None = None,
        status: str | None = None,
        visibility: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
        include_expired: bool = False,
    ) -> MLModelRunHistoryResponse:
        query = MLHistoryQuery(
            filters={"model_family": model_family, "status": status},
            visibility=visibility,
            limit=limit,
            cursor=cursor,
            include_expired=include_expired,
        )
        try:
            page = await self._repository.list_model_runs(user_id, query)
        except Exception:
            logger.exception("ML model run history unavailable for user_id=%s", user_id)
            return MLModelRunHistoryResponse(
                state="unavailable",
                runs=[],
                limit=limit,
                unavailable_reason="persistence_unavailable",
                message="ML model run history is unavailable.",
            )
        runs = [self._model_run(row) for row in page.rows]
        return MLModelRunHistoryResponse(
            state=self._state(runs),
            runs=runs,
            count=len(runs),
            limit=limit,
            next_cursor=page.next_cursor,
        )

    async def list_forecasts(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        timeframe: str | None = None,
        visibility: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
        include_expired: bool = False,
    ) -> MLForecastHistoryResponse:
        query = MLHistoryQuery(
            filters={"symbol": symbol, "timeframe": timeframe},
            visibility=visibility,
            limit=limit,
            cursor=cursor,
            include_expired=include_expired,
        )
        try:
            page = await self._repository.list_forecasts(user_id, query)
        except Exception:
            logger.exception("ML forecast history unavailable for user_id=%s", user_id)
            return MLForecastHistoryResponse(
                state="unavailable",
                forecasts=[],
                limit=limit,
                unavailable_reason="persistence_unavailable",
                message="Kronos forecast history is unavailable.",
            )
        forecasts = [self._forecast(row) for row in page.rows]
        return MLForecastHistoryResponse(
            state=self._state(forecasts),
            forecasts=forecasts,
            count=len(forecasts),
            limit=limit,
            next_cursor=page.next_cursor,
        )

    async def list_sentiment(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        source_type: str | None = None,
        visibility: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
        include_expired: bool = False,
    ) -> MLSentimentHistoryResponse:
        query = MLHistoryQuery(
            filters={"symbol": symbol, "source_type": source_type},
            visibility=visibility,
            limit=limit,
            cursor=cursor,
            include_expired=include_expired,
        )
        try:
            page = await self._repository.list_sentiment(user_id, query)
        except Exception:
            logger.exception("ML sentiment history unavailable for user_id=%s", user_id)
            return MLSentimentHistoryResponse(
                state="unavailable",
                sentiment=[],
                limit=limit,
                unavailable_reason="persistence_unavailable",
                message="FinBERT sentiment history is unavailable.",
            )
        sentiment = [self._sentiment(row) for row in page.rows]
        return MLSentimentHistoryResponse(
            state=self._state(sentiment),
            sentiment=sentiment,
            count=len(sentiment),
            limit=limit,
            next_cursor=page.next_cursor,
        )

    async def list_anomalies(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        timeframe: str | None = None,
        severity: str | None = None,
        visibility: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
        include_expired: bool = False,
    ) -> MLAnomalyHistoryResponse:
        query = MLHistoryQuery(
            filters={"symbol": symbol, "timeframe": timeframe, "severity": severity},
            visibility=visibility,
            limit=limit,
            cursor=cursor,
            include_expired=include_expired,
        )
        try:
            page = await self._repository.list_anomalies(user_id, query)
        except Exception:
            logger.exception("ML anomaly history unavailable for user_id=%s", user_id)
            return MLAnomalyHistoryResponse(
                state="unavailable",
                anomalies=[],
                limit=limit,
                unavailable_reason="persistence_unavailable",
                message="Isolation Forest anomaly history is unavailable.",
            )
        anomalies = [self._anomaly(row) for row in page.rows]
        return MLAnomalyHistoryResponse(
            state=self._state(anomalies),
            anomalies=anomalies,
            count=len(anomalies),
            limit=limit,
            next_cursor=page.next_cursor,
        )

    def _model_run(self, row: dict[str, Any]) -> MLModelRunHistoryRecord:
        return MLModelRunHistoryRecord(
            id=row["id"],
            visibility=row["visibility"],
            model_family=row["model_family"],
            model_name=row.get("model_name"),
            model_version=row.get("model_version"),
            status=row["status"],
            latency_ms=row.get("latency_ms"),
            request_hash=row["request_hash"],
            input_summary=self._sanitize_json(row.get("input_summary")),
            output_summary=self._sanitize_json(row.get("output_summary")),
            error_code=row.get("error_code"),
            error_message=self._safe_text(row.get("error_message"), max_length=500),
            generated_at=row["generated_at"],
            expires_at=row.get("expires_at"),
            retention_policy=row.get("retention_policy"),
            retention_expires_at=row.get("retention_expires_at"),
            is_stale=self._is_stale(row.get("expires_at")),
            metadata=self._sanitize_json(row.get("safe_metadata")),
        )

    def _forecast(self, row: dict[str, Any]) -> MLForecastHistoryRecord:
        return MLForecastHistoryRecord(
            id=row["id"],
            model_run_id=row["model_run_id"],
            visibility=row["visibility"],
            symbol=row["symbol"],
            timeframe=row["timeframe"],
            horizon=row["horizon"],
            forecast_points=self._list_json(row.get("forecast_points")),
            confidence_bands=self._sanitize_json(row.get("confidence_bands")),
            source_candle_window=self._dict_json(row.get("source_candle_window")),
            advisory="not_trading_advice",
            generated_at=row["generated_at"],
            expires_at=row["expires_at"],
            retention_policy=row.get("retention_policy"),
            retention_expires_at=row.get("retention_expires_at"),
            is_stale=self._is_stale(row.get("expires_at")),
            metadata=self._sanitize_json(row.get("safe_metadata")),
        )

    def _sentiment(self, row: dict[str, Any]) -> MLSentimentHistoryRecord:
        return MLSentimentHistoryRecord(
            id=row["id"],
            model_run_id=row["model_run_id"],
            visibility=row["visibility"],
            symbol=row.get("symbol"),
            source_type=row["source_type"],
            source_reference=row["source_reference"],
            source_provider=self._safe_text(row.get("source_provider"), max_length=100),
            source_published_at=row.get("source_published_at"),
            source_url_hash=row.get("source_url_hash"),
            sanitized_title=self._safe_text(
                row.get("sanitized_title"),
                max_length=200,
            ),
            sanitized_snippet=self._safe_text(
                row.get("sanitized_snippet"),
                max_length=280,
            ),
            text_hash=row["text_hash"],
            label=row["label"],
            score=self._decimal_string(row.get("score")),
            confidence=self._decimal_string(row.get("confidence")),
            probabilities=self._probabilities(row.get("probabilities")),
            generated_at=row["generated_at"],
            expires_at=row.get("expires_at"),
            retention_policy=row.get("retention_policy"),
            retention_expires_at=row.get("retention_expires_at"),
            is_stale=self._is_stale(row.get("expires_at")),
            metadata=self._sanitize_json(row.get("safe_metadata")),
        )

    def _anomaly(self, row: dict[str, Any]) -> MLAnomalyHistoryRecord:
        return MLAnomalyHistoryRecord(
            id=row["id"],
            model_run_id=row["model_run_id"],
            visibility=row["visibility"],
            symbol=row["symbol"],
            timeframe=row["timeframe"],
            anomaly_score=self._decimal_string(row.get("anomaly_score")),
            threshold=self._decimal_string(row.get("threshold")),
            is_anomaly=row["is_anomaly"],
            severity=row["severity"],
            source_feature_window=self._dict_json(row.get("source_feature_window")),
            generated_at=row["generated_at"],
            expires_at=row.get("expires_at"),
            retention_policy=row.get("retention_policy"),
            retention_expires_at=row.get("retention_expires_at"),
            is_stale=self._is_stale(row.get("expires_at")),
            metadata=self._sanitize_json(row.get("safe_metadata")),
        )

    @staticmethod
    def _state(items: list[Any]) -> MLHistoryState:
        return "available" if items else "empty"

    def _is_stale(self, expires_at: Any) -> bool:
        parsed = self._parse_datetime(expires_at)
        return parsed is not None and parsed <= self._clock()

    @staticmethod
    def _parse_datetime(value: Any) -> datetime | None:
        if value is None:
            return None
        if isinstance(value, datetime):
            parsed = value
        else:
            try:
                parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
            except ValueError:
                return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed

    @classmethod
    def _sanitize_json(cls, value: Any) -> Any:
        if value is None:
            return {}
        if isinstance(value, dict):
            sanitized: dict[str, Any] = {}
            for key, item in value.items():
                key_text = str(key)
                if cls._is_sensitive_key(key_text):
                    continue
                sanitized[key_text] = cls._sanitize_json(item)
            return sanitized
        if isinstance(value, list):
            return [cls._sanitize_json(item) for item in value]
        if isinstance(value, (str, int, float, bool)) or value is None:
            return value
        return str(value)

    @classmethod
    def _safe_text(cls, value: Any, *, max_length: int) -> str | None:
        if value is None:
            return None
        text = str(value).strip()
        if not text:
            return None
        lowered = text.lower()
        if any(part in lowered for part in SENSITIVE_KEY_PARTS):
            return None
        return text[:max_length]

    @staticmethod
    def _decimal_string(value: Any) -> str | None:
        if value is None:
            return None
        try:
            parsed = Decimal(str(value))
        except (InvalidOperation, ValueError):
            return None
        if not parsed.is_finite():
            return None
        return format(parsed, "f")

    @classmethod
    def _dict_json(cls, value: Any) -> dict[str, Any]:
        sanitized = cls._sanitize_json(value)
        return sanitized if isinstance(sanitized, dict) else {}

    @classmethod
    def _list_json(cls, value: Any) -> list[Any]:
        sanitized = cls._sanitize_json(value)
        return sanitized if isinstance(sanitized, list) else []

    @staticmethod
    def _probabilities(value: Any) -> dict[str, str]:
        if not isinstance(value, dict):
            return {}
        probabilities: dict[str, str] = {}
        for key, item in value.items():
            parsed = MLHistoryService._decimal_string(item)
            if parsed is not None:
                probabilities[str(key)] = parsed
        return probabilities

    @staticmethod
    def _is_sensitive_key(key: str) -> bool:
        lowered = key.lower()
        return any(part in lowered for part in SENSITIVE_KEY_PARTS)

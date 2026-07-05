"""Server-side client for the external TradingClaw ML inference service."""

from __future__ import annotations

import logging
from datetime import datetime, timezone, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any

import httpx

from src.apps.core.config import Settings
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosForecastPoint,
    KronosForecastRequest,
    KronosForecastResponse,
    MLModelAvailability,
    MLStatusResponse,
)

logger = logging.getLogger(__name__)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _number_string(value: Any) -> str | None:
    if value is None:
        return None
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None
    if not parsed.is_finite():
        return None
    return str(value)


def _decimal_float(value: str) -> float:
    return float(Decimal(value))


def _unavailable_model(reason: str, message: str | None = None) -> MLModelAvailability:
    return MLModelAvailability(
        state="unavailable",
        reason=reason,
        message=message,
    )


def _timeout_model() -> MLModelAvailability:
    return MLModelAvailability(
        state="timeout",
        reason="timeout",
        message="ML service request timed out.",
    )


class MLClient:
    """HTTP client that mediates ML calls and returns sanitized DTOs."""

    def __init__(
        self,
        *,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._base_url = settings.ML_SERVICE_BASE_URL.rstrip("/")
        self._api_key = settings.ML_SERVICE_API_KEY
        self._configured = bool(self._base_url and self._api_key)
        self._owns_client = http_client is None
        self._http = http_client or httpx.AsyncClient(
            timeout=httpx.Timeout(settings.ML_SERVICE_TIMEOUT_SECONDS)
        )

    async def close(self) -> None:
        if self._owns_client:
            await self._http.aclose()

    async def get_status(self) -> MLStatusResponse:
        now = _utc_now()
        if not self._configured:
            return self._status_unavailable(
                reason="ml_service_not_configured",
                message="ML gateway is not configured on the backend.",
                checked_at=now,
            )
        try:
            response = await self._http.get(f"{self._base_url}/health")
        except httpx.TimeoutException:
            return self._status_timeout(checked_at=now)
        except httpx.RequestError:
            logger.warning("ML status request failed", exc_info=True)
            return self._status_unavailable(
                reason="unavailable",
                message="ML service is unavailable.",
                checked_at=now,
            )

        if response.status_code != 200:
            return self._status_unavailable(
                reason="upstream_error",
                message="ML service returned an unavailable status.",
                checked_at=now,
            )
        try:
            payload = response.json()
        except ValueError:
            return self._status_unavailable(
                reason="upstream_error",
                message="ML service status response was invalid.",
                checked_at=now,
            )
        return self._parse_status(payload, checked_at=now)

    async def forecast_kronos(
        self,
        request: KronosForecastRequest,
    ) -> KronosForecastResponse:
        if not self._configured:
            return KronosForecastResponse(
                state="unavailable",
                symbol=request.symbol,
                interval=request.interval,
                horizon=request.horizon,
                unavailable_reason="ml_service_not_configured",
                message="Kronos forecast is unavailable because ML gateway is not configured.",
            )
        payload = {
            "candles": [
                {
                    "timestamp": candle.timestamp.isoformat(),
                    "open": _decimal_float(candle.open),
                    "high": _decimal_float(candle.high),
                    "low": _decimal_float(candle.low),
                    "close": _decimal_float(candle.close),
                    "volume": _decimal_float(candle.volume),
                }
                for candle in request.candles
            ],
            "prediction_length": request.horizon,
        }
        response = await self._post_json(
            "/predict/kronos",
            payload=payload,
            model_name="kronos",
        )
        if not response["ok"]:
            return KronosForecastResponse(
                state="timeout" if response["reason"] == "timeout" else "unavailable",
                symbol=request.symbol,
                interval=request.interval,
                horizon=request.horizon,
                unavailable_reason=response["reason"],
                message=response["message"],
            )
        return self._parse_kronos_response(request, response["payload"])

    async def analyze_finbert(
        self,
        request: FinBertSentimentRequest,
    ) -> FinBertSentimentResponse:
        if not self._configured:
            return FinBertSentimentResponse(
                state="unavailable",
                unavailable_reason="ml_service_not_configured",
                message="FinBERT sentiment is unavailable because ML gateway is not configured.",
            )
        response = await self._post_json(
            "/sentiment/finbert",
            payload={"text": request.text},
            model_name="finbert",
        )
        if not response["ok"]:
            return FinBertSentimentResponse(
                state="timeout" if response["reason"] == "timeout" else "unavailable",
                unavailable_reason=response["reason"],
                message=response["message"],
            )
        return self._parse_finbert_response(response["payload"])

    async def detect_isolation_forest(
        self,
        request: IsolationForestAnomalyRequest,
    ) -> IsolationForestAnomalyResponse:
        if not self._configured:
            return IsolationForestAnomalyResponse(
                state="unavailable",
                symbol=request.symbol,
                interval=request.interval,
                unavailable_reason="ml_service_not_configured",
                message=(
                    "Isolation Forest anomaly detection is unavailable because "
                    "ML gateway is not configured."
                ),
            )
        response = await self._post_json(
            "/anomaly/isolation-forest",
            payload={"features": request.features},
            model_name="isolation_forest",
        )
        if not response["ok"]:
            return IsolationForestAnomalyResponse(
                state="timeout" if response["reason"] == "timeout" else "unavailable",
                symbol=request.symbol,
                interval=request.interval,
                unavailable_reason=response["reason"],
                message=response["message"],
            )
        return self._parse_isolation_response(request, response["payload"])

    async def evaluate_risk_guard(
        self,
        features: list[float],
    ) -> IsolationForestAnomalyResponse:
        """Score a behavioral feature vector for the RiskGuard agent.

        Thin wrapper over the existing ``/anomaly/isolation-forest`` call — the
        behavioral model reuses the generic anomaly endpoint. Returns the same
        sanitized response (``state``/``is_anomaly``/``anomaly_score``/``severity``)
        the agent needs; never raises for ML downtime (state carries the failure).
        """
        return await self.detect_isolation_forest(
            IsolationForestAnomalyRequest(features=features)
        )

    async def _post_json(
        self,
        path: str,
        *,
        payload: dict[str, Any],
        model_name: str,
    ) -> dict[str, Any]:
        headers = {
            "X-API-Key": self._api_key,
            "Content-Type": "application/json",
        }
        try:
            response = await self._http.post(
                f"{self._base_url}{path}",
                json=payload,
                headers=headers,
            )
        except httpx.TimeoutException:
            return {
                "ok": False,
                "reason": "timeout",
                "message": f"{model_name} request timed out.",
            }
        except httpx.RequestError:
            logger.warning("ML %s request failed", model_name, exc_info=True)
            return {
                "ok": False,
                "reason": "unavailable",
                "message": f"{model_name} service is unavailable.",
            }

        if response.status_code != 200:
            return {
                "ok": False,
                "reason": self._error_reason(response.status_code),
                "message": f"{model_name} service returned an error.",
            }
        try:
            return {"ok": True, "payload": response.json()}
        except ValueError:
            return {
                "ok": False,
                "reason": "upstream_error",
                "message": f"{model_name} service returned invalid JSON.",
            }

    @staticmethod
    def _error_reason(status_code: int) -> str:
        if status_code in {400, 422}:
            return "invalid_request"
        if status_code >= 500:
            return "model_error"
        return "upstream_error"

    @staticmethod
    def _parse_status(payload: dict[str, Any], *, checked_at: datetime) -> MLStatusResponse:
        models = payload.get("models") if isinstance(payload, dict) else {}
        if not isinstance(models, dict):
            models = {}

        kronos = MLClient._availability_from_model(
            "kronos",
            models.get("kronos"),
        )
        finbert = MLClient._availability_from_model(
            "finbert",
            models.get("finbert"),
        )
        isolation = MLClient._availability_from_model(
            "isolation_forest",
            models.get("isolation_forest"),
        )
        states = {kronos.state, finbert.state, isolation.state}
        raw_status = str(payload.get("status", "")).lower()
        if states == {"available"} and raw_status in {"healthy", "ok", "available"}:
            state = "available"
        elif "available" in states:
            state = "degraded"
        else:
            state = "unavailable"
        return MLStatusResponse(
            state=state,
            gateway_status=state,
            kronos=kronos,
            finbert=finbert,
            isolation_forest=isolation,
            checked_at=checked_at,
            unavailable_reason=None if state == "available" else "upstream_error",
            message=None if state == "available" else "One or more ML models are unavailable.",
        )

    @staticmethod
    def _availability_from_model(
        model_name: str,
        raw_state: Any,
    ) -> MLModelAvailability:
        value = str(raw_state or "").strip()
        if value and value.lower() not in {"failed", "unavailable", "error"}:
            return MLModelAvailability(
                state="available",
                model_name=model_name,
                model_version=value,
            )
        return MLModelAvailability(
            state="unavailable",
            model_name=model_name,
            reason="upstream_error",
            message=f"{model_name} is unavailable.",
        )

    @staticmethod
    def _status_unavailable(
        *,
        reason: str,
        message: str,
        checked_at: datetime,
    ) -> MLStatusResponse:
        return MLStatusResponse(
            state="unavailable",
            gateway_status="unavailable",
            kronos=_unavailable_model(reason),
            finbert=_unavailable_model(reason),
            isolation_forest=_unavailable_model(reason),
            checked_at=checked_at,
            unavailable_reason=reason,
            message=message,
        )

    @staticmethod
    def _status_timeout(*, checked_at: datetime) -> MLStatusResponse:
        return MLStatusResponse(
            state="timeout",
            gateway_status="timeout",
            kronos=_timeout_model(),
            finbert=_timeout_model(),
            isolation_forest=_timeout_model(),
            checked_at=checked_at,
            unavailable_reason="timeout",
            message="ML service status request timed out.",
        )

    @staticmethod
    def _parse_kronos_response(
        request: KronosForecastRequest,
        payload: dict[str, Any],
    ) -> KronosForecastResponse:
        raw_points = payload.get("predictions", [])
        points: list[KronosForecastPoint] = []
        
        # Calculate timeframe step for fallback timestamps
        interval_str = request.interval
        try:
            unit = interval_str[-1]
            val = int(interval_str[:-1])
            if unit == "m":
                td = timedelta(minutes=val)
            elif unit == "h":
                td = timedelta(hours=val)
            elif unit == "d":
                td = timedelta(days=val)
            elif unit == "w":
                td = timedelta(weeks=val)
            elif unit == "M":
                td = timedelta(days=val * 30)
            else:
                td = timedelta(minutes=1)
        except Exception:
            td = timedelta(minutes=1)
            
        last_timestamp = request.candles[-1].timestamp

        if isinstance(raw_points, list):
            for idx, item in enumerate(raw_points):
                if not isinstance(item, dict):
                    continue
                
                ts = item.get("timestamp")
                if not ts:
                    ts = last_timestamp + (idx + 1) * td
                
                try:
                    points.append(
                        KronosForecastPoint(
                            timestamp=ts,
                            open=_number_string(item.get("open")),
                            high=_number_string(item.get("high")),
                            low=_number_string(item.get("low")),
                            close=_number_string(item.get("close")),
                            volume=_number_string(item.get("volume")),
                        )
                    )
                except ValueError:
                    continue
        return KronosForecastResponse(
            state="available" if points else "unavailable",
            symbol=request.symbol,
            interval=request.interval,
            horizon=int(payload.get("prediction_length") or request.horizon),
            points=points,
            confidence=_number_string(payload.get("confidence")),
            model_name="kronos",
            model_version=str(payload.get("model_size") or payload.get("model_version") or ""),
            unavailable_reason=None if points else "upstream_error",
            message=None if points else "Kronos service returned no forecast points.",
        )

    @staticmethod
    def _parse_finbert_response(payload: dict[str, Any]) -> FinBertSentimentResponse:
        probabilities = payload.get("probabilities")
        safe_probabilities: dict[str, str] = {}
        if isinstance(probabilities, dict):
            for key in ("positive", "negative", "neutral"):
                value = _number_string(probabilities.get(key))
                if value is not None:
                    safe_probabilities[key] = value
        label = str(payload.get("sentiment") or payload.get("label") or "unknown").lower()
        if label not in {"positive", "negative", "neutral"}:
            label = "unknown"
        score = safe_probabilities.get(label) if label in safe_probabilities else None
        return FinBertSentimentResponse(
            state="available" if label != "unknown" else "unavailable",
            label=label,
            score=score,
            confidence=score,
            probabilities=safe_probabilities,
            model_name="finbert",
            model_version=str(payload.get("model_version") or ""),
            unavailable_reason=None if label != "unknown" else "upstream_error",
            message=None if label != "unknown" else "FinBERT service returned no label.",
        )

    @staticmethod
    def _parse_isolation_response(
        request: IsolationForestAnomalyRequest,
        payload: dict[str, Any],
    ) -> IsolationForestAnomalyResponse:
        raw_flag = payload.get("is_anomaly")
        is_anomaly = None
        if isinstance(raw_flag, bool):
            is_anomaly = raw_flag
        elif raw_flag in {0, 1, "0", "1"}:
            is_anomaly = bool(int(raw_flag))
        severity = payload.get("severity")
        if severity not in {"low", "medium", "high", "unknown"}:
            severity = "high" if is_anomaly else "unknown"
        return IsolationForestAnomalyResponse(
            state="available" if is_anomaly is not None else "unavailable",
            symbol=request.symbol,
            interval=request.interval,
            is_anomaly=is_anomaly,
            anomaly_score=_number_string(payload.get("score")),
            threshold=_number_string(payload.get("threshold")),
            severity=severity,
            model_name="isolation_forest",
            model_version=str(payload.get("model_version") or ""),
            unavailable_reason=None if is_anomaly is not None else "upstream_error",
            message=None if is_anomaly is not None else "Isolation Forest returned no flag.",
        )

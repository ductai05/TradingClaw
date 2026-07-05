"""Phase F0 backend-mediated ML gateway routes."""

from __future__ import annotations

import time
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.apps.core.config import Settings, get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.repositories.ml_history_repository import MLHistoryRepository
from src.apps.schemas.binance_sandbox import normalize_binance_symbol
from src.apps.schemas.ml import (
    FinBertSentimentRequest,
    FinBertSentimentResponse,
    IsolationForestAnomalyRequest,
    IsolationForestAnomalyResponse,
    KronosForecastRequest,
    KronosForecastResponse,
    MLAnomalyHistoryResponse,
    MLAnomalySeverity,
    MLForecastHistoryResponse,
    MLHistoryModelFamily,
    MLHistoryStatus,
    MLHistoryTimeframe,
    MLStatusResponse,
    MLSentimentHistoryResponse,
    MLSentimentSourceType,
    MLModelRunHistoryResponse,
    MLVisibility,
    MLCompositeSignalRequest,
    MLCompositeSignalResponse,
    RiskGuardEvaluateRequest,
    RiskGuardEvaluateResponse,
)
from src.apps.agents.risk_guard_agent import RiskGuardAgent
from src.apps.repositories.ml_result_writer_repository import (
    MLResultWriterRepository,
)
from src.apps.services.ml_client import MLClient
from src.apps.services.ml_history_service import MLHistoryService
from src.apps.services.ml_persistence_service import MLResultPersistenceService
from src.apps.services.market_data_service import MarketDataService

router = APIRouter(prefix="/ml", tags=["ML Gateway"])


def _get_client(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> MLClient:
    client = getattr(request.app.state, "ml_client", None)
    if client is not None:
        return client
    client = MLClient(settings=settings)
    request.app.state.ml_client = client
    return client


def _get_history_service(request: Request) -> MLHistoryService:
    service = getattr(request.app.state, "ml_history_service", None)
    if service is not None:
        return service
    repository = MLHistoryRepository()
    service = MLHistoryService(repository)
    request.app.state.ml_history_service = service
    return service


def _get_persistence_service(request: Request) -> MLResultPersistenceService:
    service = getattr(request.app.state, "ml_persistence_service", None)
    if service is not None:
        return service
    service = MLResultPersistenceService(MLResultWriterRepository())
    request.app.state.ml_persistence_service = service
    return service


def _symbol_filter(symbol: str | None) -> str | None:
    if symbol is None:
        return None
    try:
        return normalize_binance_symbol(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get(
    "/status",
    response_model=MLStatusResponse,
    summary="Get backend-mediated ML service status",
)
async def get_ml_status(
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> MLStatusResponse:
    """Return sanitized ML gateway and model availability state."""
    return await client.get_status()


@router.post(
    "/kronos/forecast",
    response_model=KronosForecastResponse,
    summary="Run a backend-mediated Kronos forecast",
)
async def forecast_kronos(
    payload: KronosForecastRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
    persistence: MLResultPersistenceService = Depends(_get_persistence_service),
) -> KronosForecastResponse:
    """Return sanitized Kronos forecast points without trading advice."""
    started = time.perf_counter()
    result = await client.forecast_kronos(payload)
    latency_ms = int((time.perf_counter() - started) * 1000)
    await persistence.persist_forecast(
        request=payload,
        response=result,
        latency_ms=latency_ms,
    )
    return result


@router.post(
    "/finbert/sentiment",
    response_model=FinBertSentimentResponse,
    summary="Run backend-mediated FinBERT sentiment scoring",
)
async def score_finbert_sentiment(
    payload: FinBertSentimentRequest,
    user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
    persistence: MLResultPersistenceService = Depends(_get_persistence_service),
) -> FinBertSentimentResponse:
    """Return sanitized FinBERT label and scores without echoing raw text."""
    started = time.perf_counter()
    result = await client.analyze_finbert(payload)
    latency_ms = int((time.perf_counter() - started) * 1000)
    await persistence.persist_sentiment(
        request=payload,
        response=result,
        user_id=user_id,
        latency_ms=latency_ms,
    )
    return result


@router.post(
    "/isolation-forest/anomaly",
    response_model=IsolationForestAnomalyResponse,
    summary="Run backend-mediated Isolation Forest anomaly detection",
)
async def detect_isolation_forest_anomaly(
    payload: IsolationForestAnomalyRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
    persistence: MLResultPersistenceService = Depends(_get_persistence_service),
) -> IsolationForestAnomalyResponse:
    """Return sanitized anomaly state for a validated feature vector."""
    started = time.perf_counter()
    result = await client.detect_isolation_forest(payload)
    latency_ms = int((time.perf_counter() - started) * 1000)
    await persistence.persist_anomaly(
        request=payload,
        response=result,
        latency_ms=latency_ms,
    )
    return result


@router.post(
    "/risk-guard/evaluate",
    response_model=RiskGuardEvaluateResponse,
    summary="Evaluate a behavioral feature vector for RiskGuard",
)
async def evaluate_risk_guard(
    payload: RiskGuardEvaluateRequest,
    _user_id: UUID = Depends(get_current_user),
    client: MLClient = Depends(_get_client),
) -> RiskGuardEvaluateResponse:
    """Score a behavioral vector and return a RiskGuard verdict (flag + reasons).

    Feature-vector-in / verdict-out — deterministic and UI-independent, so it is
    directly testable by Katalon/Bruno without seeding order history.
    """
    resp = await client.evaluate_risk_guard(payload.features)
    if resp.state != "available" or resp.is_anomaly is None:
        return RiskGuardEvaluateResponse(
            is_anomaly=False,
            score=None,
            severity="unknown",
            flag=None,
            reasons=["ml_unavailable"],
            degraded=True,
        )
    if resp.is_anomaly:
        flag, reasons = RiskGuardAgent._classify(payload.features)
    else:
        flag, reasons = None, []
    return RiskGuardEvaluateResponse(
        is_anomaly=bool(resp.is_anomaly),
        score=resp.anomaly_score,
        severity=resp.severity or "unknown",
        flag=flag,
        reasons=reasons,
        degraded=False,
    )


@router.get(
    "/history/runs",
    response_model=MLModelRunHistoryResponse,
    summary="List persisted ML model run history",
)
async def list_ml_model_runs(
    model_family: MLHistoryModelFamily | None = None,
    status: MLHistoryStatus | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLModelRunHistoryResponse:
    """Return public-market and current-user private ML model runs only."""
    return await service.list_model_runs(
        user_id,
        model_family=model_family,
        status=status,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/kronos/forecasts",
    response_model=MLForecastHistoryResponse,
    summary="List persisted Kronos forecast history",
)
async def list_kronos_forecasts(
    symbol: str | None = None,
    timeframe: MLHistoryTimeframe | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLForecastHistoryResponse:
    """Return safe Kronos forecast records with stale and advisory metadata."""
    return await service.list_forecasts(
        user_id,
        symbol=_symbol_filter(symbol),
        timeframe=timeframe,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/finbert/sentiment",
    response_model=MLSentimentHistoryResponse,
    summary="List persisted FinBERT sentiment history",
)
async def list_finbert_sentiment(
    symbol: str | None = None,
    source_type: MLSentimentSourceType | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLSentimentHistoryResponse:
    """Return sanitized sentiment labels and source references without raw text."""
    return await service.list_sentiment(
        user_id,
        symbol=_symbol_filter(symbol),
        source_type=source_type,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


@router.get(
    "/isolation-forest/anomalies",
    response_model=MLAnomalyHistoryResponse,
    summary="List persisted Isolation Forest anomaly history",
)
async def list_isolation_forest_anomalies(
    symbol: str | None = None,
    timeframe: MLHistoryTimeframe | None = None,
    severity: MLAnomalySeverity | None = None,
    visibility: MLVisibility | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: str | None = None,
    include_expired: bool = False,
    user_id: UUID = Depends(get_current_user),
    service: MLHistoryService = Depends(_get_history_service),
) -> MLAnomalyHistoryResponse:
    """Return safe anomaly records scoped to public market and owner-private rows."""
    return await service.list_anomalies(
        user_id,
        symbol=_symbol_filter(symbol),
        timeframe=timeframe,
        severity=severity,
        visibility=visibility,
        limit=limit,
        cursor=cursor,
        include_expired=include_expired,
    )


def _get_market_data_service(request: Request) -> MarketDataService:
    return request.app.state.market_data_service


@router.post(
    "/composite/signal",
    response_model=MLCompositeSignalResponse,
    summary="Calculate composite ML trend signal",
)
async def calculate_composite_signal(
    payload: MLCompositeSignalRequest,
    user_id: UUID = Depends(get_current_user),
    ml_history_service: MLHistoryService = Depends(_get_history_service),
    market_data_service: MarketDataService = Depends(_get_market_data_service),
    settings: Settings = Depends(get_settings),
) -> MLCompositeSignalResponse:
    """Calculate composite trend signal from Kronos, Isolation Forest and FinBERT."""
    # 1. Fetch current price
    try:
        ticker = await market_data_service.get_ticker("binance", payload.symbol)
        current_price = float(ticker.price)
    except Exception:
        current_price = None

    # 2. Fetch latest Kronos forecast
    kronos_res = await ml_history_service.list_forecasts(
        user_id, symbol=payload.symbol, limit=1
    )
    kronos_output = None
    kronos_score = 0
    if kronos_res.forecasts:
        latest_forecast = kronos_res.forecasts[0]
        points = latest_forecast.forecast_points
        valid_points = [p for p in points if p.get("close") is not None]
        if valid_points:
            forecast_close = float(valid_points[-1]["close"])
            kronos_output = {
                "forecast_close": forecast_close,
                "confidence": latest_forecast.metadata.get("confidence") or "0.85",
                "generated_at": latest_forecast.generated_at.isoformat(),
            }
            if current_price is not None:
                kronos_score = 1 if forecast_close > current_price else -1

    # 3. Fetch latest Isolation Forest anomaly
    anomaly_res = await ml_history_service.list_anomalies(
        user_id, symbol=payload.symbol, limit=1
    )
    anomaly_output = None
    anomaly_score = 1  # default is stable
    if anomaly_res.anomalies:
        latest_anomaly = anomaly_res.anomalies[0]
        anomaly_output = {
            "is_anomaly": latest_anomaly.is_anomaly,
            "anomaly_score": latest_anomaly.anomaly_score,
            "severity": latest_anomaly.severity,
            "generated_at": latest_anomaly.generated_at.isoformat(),
        }
        anomaly_score = -1 if latest_anomaly.is_anomaly else 1

    # 4. Fetch latest FinBERT sentiment
    sentiment_res = await ml_history_service.list_sentiment(
        user_id, symbol=payload.symbol, limit=1
    )
    sentiment_output = None
    sentiment_score = 0
    if sentiment_res.sentiment:
        latest_sentiment = sentiment_res.sentiment[0]
        sentiment_output = {
            "label": latest_sentiment.label,
            "score": latest_sentiment.score,
            "confidence": latest_sentiment.confidence,
            "generated_at": latest_sentiment.generated_at.isoformat(),
        }
        if latest_sentiment.label == "positive":
            sentiment_score = 1
        elif latest_sentiment.label == "negative":
            sentiment_score = -1

    # Calculate composite score with FinBERT fallback
    # When FinBERT is unavailable, redistribute its weight proportionally
    if sentiment_output is None:
        total_ki = payload.weight_kronos + payload.weight_isolation
        if total_ki > 0:
            effective_kronos = payload.weight_kronos / total_ki
            effective_isolation = payload.weight_isolation / total_ki
        else:
            effective_kronos = 0.5
            effective_isolation = 0.5
        effective_finbert = 0.0
    else:
        effective_kronos = payload.weight_kronos
        effective_isolation = payload.weight_isolation
        effective_finbert = payload.weight_finbert

    composite_score = (
        effective_kronos * kronos_score
        + effective_isolation * anomaly_score
        + effective_finbert * sentiment_score
    )

    # Calculate signal and confidence (aligned: >0 = Bullish, <0 = Bearish)
    if composite_score > 0:
        signal = "Bullish"
    elif composite_score < 0:
        signal = "Bearish"
    else:
        signal = "Bullish"

    sum_of_weights = effective_kronos + effective_isolation + effective_finbert
    confidence = int(abs(composite_score) / sum_of_weights * 100) if sum_of_weights > 0 else 0
    confidence = min(100, max(0, confidence))

    finbert_note = ""
    if sentiment_output is None:
        finbert_note = " [FinBERT unavailable — weights redistributed to Kronos & Isolation Forest]"

    summary_text = (
        f"Weighted score computed as: "
        f"({effective_kronos:.2f} * {kronos_score}) + "
        f"({effective_isolation:.2f} * {anomaly_score}) + "
        f"({effective_finbert:.2f} * {sentiment_score}) = {composite_score:.2f}."
        f"{finbert_note}"
    )

    if payload.use_llm:
        # Construct prompt for LLM
        prompt = (
            f"You are TradingClaw AI Analyst. Evaluate the market trend for {payload.symbol} based on 3 models:\n"
            f"- Current price: {current_price or 'Unknown'}\n"
            f"- Kronos Forecast: {kronos_output or 'Unavailable'} (weight: {payload.weight_kronos})\n"
            f"- Isolation Forest: {anomaly_output or 'Unavailable'} (weight: {payload.weight_isolation})\n"
            f"- FinBERT Sentiment: {sentiment_output or 'Unavailable'} (weight: {payload.weight_finbert})\n\n"
            f"Instruction:\n"
            f"1. Choose either 'Bullish' or 'Bearish' as the trend signal.\n"
            f"2. Provide a confidence percentage between 0 and 100.\n"
            f"3. Write a concise 1-2 sentence summary including analysis, prediction, and advice.\n\n"
            f"Return ONLY valid JSON matching this format:\n"
            f"{{\n"
            f'  "signal": "Bullish" | "Bearish",\n'
            f'  "confidence": <integer>,\n'
            f'  "summary": "<text>"\n'
            f"}}\n"
        )
        
        # Determine LLM config
        api_key = settings.COMPOSITE_LLM_API_KEY or settings.OPENROUTER_API_KEY or settings.GEMINI_API_KEY
        base_url = settings.COMPOSITE_LLM_BASE_URL
        model = settings.COMPOSITE_LLM_MODEL or "google/gemini-2.5-flash"

        if api_key and not api_key.startswith("<your-"):
            try:
                import json
                import httpx
                
                # Determine URL and payload structure
                if base_url:
                    url = base_url.rstrip("/")
                    if not (url.endswith("/chat/completions") or url.endswith("/completions")):
                        url = f"{url}/chat/completions"
                    headers = {
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    }
                    data = {
                        "model": model,
                        "messages": [{"role": "user", "content": prompt}],
                    }
                    is_openai_format = True
                elif settings.OPENROUTER_API_KEY:
                    url = "https://openrouter.ai/api/v1/chat/completions"
                    headers = {
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    }
                    data = {
                        "model": model,
                        "messages": [
                            {"role": "user", "content": prompt}
                        ],
                    }
                    is_openai_format = True
                else:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                    headers = {"Content-Type": "application/json"}
                    data = {
                        "contents": [{
                            "parts": [{"text": prompt}]
                        }]
                    }
                    is_openai_format = False
                
                async with httpx.AsyncClient() as client:
                    resp = await client.post(url, json=data, headers=headers, timeout=8.0)
                    if resp.status_code == 200:
                        res_json = resp.json()
                        text_content = ""
                        if is_openai_format:
                            text_content = res_json["choices"][0]["message"]["content"]
                        else:
                            text_content = res_json["candidates"][0]["content"]["parts"][0]["text"]
                        
                        # Parse JSON from LLM text output
                        # Extract JSON block if surrounded by ```json
                        if "```json" in text_content:
                            text_content = text_content.split("```json")[1].split("```")[0].strip()
                        elif "```" in text_content:
                            text_content = text_content.split("```")[1].split("```")[0].strip()
                        
                        llm_data = json.loads(text_content.strip())
                        signal = llm_data.get("signal", signal)
                        confidence = int(llm_data.get("confidence", confidence))
                        summary_text = llm_data.get("summary", summary_text)
            except Exception as e:
                import logging
                logging.getLogger(__name__).warning("LLM integration failed, falling back to deterministic: %s", e)
                summary_text = f"[LLM Fallback] {summary_text}"

    return MLCompositeSignalResponse(
        symbol=payload.symbol,
        signal=signal,
        confidence=confidence,
        kronos_output=kronos_output,
        isolation_forest_output=anomaly_output,
        finbert_output=sentiment_output,
        summary=summary_text,
    )

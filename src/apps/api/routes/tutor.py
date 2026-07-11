"""Tutor endpoints: rule-based explanations and Gemini-backed feedback."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request

from src.apps.core.config import Settings, get_settings
from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.bot_engine import TutorExplanation, TutorRequest
from src.apps.schemas.tutor import (
    TutorChatRequest,
    TutorChatResponse,
    TutorFeedbackRequest,
    TutorFeedbackResponse,
)
from src.apps.services.market_data_service import MarketDataService
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.tutor_chat_service import TutorChatService
from src.apps.services.tutor_feedback_service import TutorFeedbackService
from src.apps.services.tutor_service import (
    AlertNotFoundError,
    TutorService,
    UnknownTopicError,
)

router = APIRouter(prefix="/tutor", tags=["Tutor Agent"])


def _get_store(request: Request) -> SimulationStore:
    return request.app.state.simulation_store


def _get_service(store: SimulationStore = Depends(_get_store)) -> TutorService:
    return TutorService(store)


def _get_market_data_service(request: Request) -> MarketDataService:
    return request.app.state.market_data_service


@router.post("/explain", response_model=TutorExplanation)
async def explain(
    body: TutorRequest,
    user_id: UUID = Depends(get_current_user),
    service: TutorService = Depends(_get_service),
) -> TutorExplanation:
    try:
        return service.explain(user_id, body.topic, body.alert_id)
    except UnknownTopicError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except AlertNotFoundError:
        raise HTTPException(status_code=404, detail="Alert not found")


@router.post(
    "/feedback",
    response_model=TutorFeedbackResponse,
    summary="Gemini-backed tutor feedback for journal entries and market analysis",
)
async def feedback(
    body: TutorFeedbackRequest,
    user_id: UUID = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    market_data_service: MarketDataService = Depends(_get_market_data_service),
) -> TutorFeedbackResponse:
    """Return AI coaching (journal) or market analysis for the current user.

    Falls back to deterministic guidance when Gemini is unconfigured or fails.
    Raw journal notes are never echoed back or logged.
    """
    current_price: float | None = None
    if body.context == "market_analysis" and body.symbol:
        try:
            ticker = await market_data_service.get_ticker("binance", body.symbol)
            current_price = float(ticker.price)
        except Exception:  # noqa: BLE001 — price is best-effort context only
            current_price = None

    service = TutorFeedbackService(settings=settings)
    try:
        return await service.generate(body, current_price=current_price)
    finally:
        await service.close()


@router.post(
    "/chat",
    response_model=TutorChatResponse,
    summary="Gemini-backed conversational tutor chat",
)
async def chat(
    body: TutorChatRequest,
    user_id: UUID = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> TutorChatResponse:
    """Return a conversational tutor reply for the current user.

    Stateless: the client replays the running message history each turn. Falls
    back to deterministic guidance when Gemini is unconfigured or fails. Raw
    message content is used only to build the prompt; it is never logged.
    """
    service = TutorChatService(settings=settings)
    try:
        return await service.generate(body)
    finally:
        await service.close()

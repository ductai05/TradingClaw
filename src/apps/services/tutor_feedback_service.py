"""Gemini-backed tutor feedback service.

Generates behavioral coaching for journal entries and lightweight market
analysis for a symbol. Uses server-side Gemini configuration with a graceful
deterministic fallback when Gemini is not configured or the upstream call fails.

Security:
    * Raw journal notes are used only to build the outbound prompt. They are
      never logged and never echoed back in the response.
    * No API keys or secrets are logged or returned.
"""

from __future__ import annotations

from typing import Any

import httpx

from src.apps.core.config import Settings
from src.apps.schemas.tutor import TutorFeedbackRequest, TutorFeedbackResponse
from src.apps.services.gemini_llm_client import GeminiLLMClient

_LLM_TIMEOUT_SECONDS = 12.0


class TutorFeedbackService:
    """Produce AI or fallback tutor feedback for journal and market contexts."""

    def __init__(
        self,
        *,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
        gemini_client: GeminiLLMClient | None = None,
    ) -> None:
        self._owns_gemini_client = gemini_client is None
        self._gemini = gemini_client or GeminiLLMClient(
            settings=settings,
            http_client=http_client
            or httpx.AsyncClient(timeout=httpx.Timeout(_LLM_TIMEOUT_SECONDS)),
        )

    async def close(self) -> None:
        if self._owns_gemini_client:
            await self._gemini.close()

    async def generate(
        self,
        request: TutorFeedbackRequest,
        *,
        current_price: float | None = None,
    ) -> TutorFeedbackResponse:
        if request.context == "journal_feedback":
            prompt = self._journal_prompt(request)
        else:
            prompt = self._market_prompt(request, current_price)

        parsed, model_name = await self._call_llm(prompt)
        if parsed is not None:
            return self._from_parsed(request, parsed, model_name)

        if request.context == "journal_feedback":
            return self._journal_fallback(request)
        return self._market_fallback(request, current_price)

    @staticmethod
    def _journal_prompt(request: TutorFeedbackRequest) -> str:
        return (
            "You are TradingClaw Tutor, a supportive behavioral trading coach. "
            "A trader logged this journal entry. Give concise, actionable "
            "coaching focused on psychology and process, not price prediction.\n"
            f"- Symbol: {request.symbol or 'N/A'}\n"
            f"- Trade type: {request.trade_type or 'N/A'}\n"
            f"- Outcome: {request.outcome or 'N/A'}\n"
            f"- Realized PnL: {request.pnl if request.pnl is not None else 'N/A'}\n"
            f"- Emotion: {request.emotion or 'N/A'}\n"
            f"- Notes: {request.notes or 'N/A'}\n\n"
            "Return ONLY valid JSON matching this format:\n"
            "{\n"
            '  "feedback": "<2-4 sentence coaching paragraph>",\n'
            '  "recommendations": ["<action 1>", "<action 2>"]\n'
            "}\n"
        )

    @staticmethod
    def _market_prompt(request: TutorFeedbackRequest, current_price: float | None) -> str:
        return (
            "You are TradingClaw AI Analyst. Provide a brief, educational read on "
            "the current market context for the given symbol. This is informational "
            "only and not financial advice.\n"
            f"- Symbol: {request.symbol or 'N/A'}\n"
            f"- Current price: {current_price if current_price is not None else 'Unknown'}\n\n"
            "Return ONLY valid JSON matching this format:\n"
            "{\n"
            '  "signal": "Bullish" | "Bearish" | "Neutral",\n'
            '  "feedback": "<2-4 sentence analysis>",\n'
            '  "recommendations": ["<consideration 1>", "<consideration 2>"]\n'
            "}\n"
        )

    async def _call_llm(self, prompt: str) -> tuple[dict[str, Any] | None, str | None]:
        """Return parsed Gemini JSON and model name, or (None, None)."""
        result = await self._gemini.generate_json(prompt)
        if result is None:
            return None, None
        return result

    @staticmethod
    def _clean_recommendations(value: Any) -> list[str]:
        if not isinstance(value, list):
            return []
        out: list[str] = []
        for item in value:
            if isinstance(item, str) and item.strip():
                out.append(item.strip()[:400])
        return out[:5]

    def _from_parsed(
        self,
        request: TutorFeedbackRequest,
        parsed: dict[str, Any],
        model_name: str | None,
    ) -> TutorFeedbackResponse:
        feedback = parsed.get("feedback") or parsed.get("summary")
        if not isinstance(feedback, str) or not feedback.strip():
            if request.context == "journal_feedback":
                return self._journal_fallback(request)
            return self._market_fallback(request, None)

        signal = None
        if request.context == "market_analysis":
            raw_signal = str(parsed.get("signal", "")).strip().capitalize()
            signal = raw_signal if raw_signal in {"Bullish", "Bearish", "Neutral"} else "Neutral"

        return TutorFeedbackResponse(
            context=request.context,
            feedback=feedback.strip()[:2000],
            recommendations=self._clean_recommendations(parsed.get("recommendations")),
            signal=signal,
            generated_via="llm",
            model_name=model_name,
        )

    @staticmethod
    def _journal_fallback(request: TutorFeedbackRequest) -> TutorFeedbackResponse:
        emotion = request.emotion or "neutral"
        outcome = request.outcome or "pending"
        symbol = request.symbol or "this trade"
        feedback = (
            f"You logged a {outcome} outcome on {symbol} while feeling {emotion}. "
            "Strong emotions around a trade often signal that process discipline "
            "matters more than the result. Review whether you followed your entry "
            "and exit plan regardless of how the trade turned out."
        )
        return TutorFeedbackResponse(
            context="journal_feedback",
            feedback=feedback,
            recommendations=[
                "Write down the exact rule you followed or broke on this trade.",
                "Set a predefined stop and target before your next entry.",
            ],
            generated_via="fallback",
        )

    @staticmethod
    def _market_fallback(
        request: TutorFeedbackRequest, current_price: float | None
    ) -> TutorFeedbackResponse:
        symbol = request.symbol or "the selected symbol"
        price_txt = f" near {current_price}" if current_price is not None else ""
        feedback = (
            f"AI narration for {symbol} is temporarily unavailable, so no live "
            f"model summary can be generated{price_txt}. Use the Signal tab for "
            "the deterministic Kronos and Isolation Forest gateway checks."
        )
        return TutorFeedbackResponse(
            context="market_analysis",
            feedback=feedback,
            recommendations=[
                "Open the Signal tab for model-based forecast and anomaly checks.",
                "Cross-check with the latest news sentiment before acting.",
            ],
            signal="Neutral",
            generated_via="fallback",
        )

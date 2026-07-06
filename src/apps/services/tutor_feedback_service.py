"""LLM-backed tutor feedback service.

Generates behavioral coaching for journal entries and lightweight market
analysis for a symbol. Uses the shared Composite/OpenRouter LLM configuration
(``COMPOSITE_LLM_*``) with a graceful deterministic fallback when no LLM is
configured or the upstream call fails.

Security:
    * Raw journal notes are used only to build the outbound prompt. They are
      never logged and never echoed back in the response.
    * No API keys or secrets are logged or returned.
"""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from src.apps.core.config import Settings
from src.apps.schemas.tutor import TutorFeedbackRequest, TutorFeedbackResponse

logger = logging.getLogger(__name__)

_LLM_TIMEOUT_SECONDS = 12.0


class TutorFeedbackService:
    """Produce AI (or fallback) tutor feedback for journal and market contexts."""

    def __init__(
        self,
        *,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._owns_client = http_client is None
        self._http = http_client or httpx.AsyncClient(
            timeout=httpx.Timeout(_LLM_TIMEOUT_SECONDS)
        )

    async def close(self) -> None:
        if self._owns_client:
            await self._http.aclose()

    # ── Public API ───────────────────────────────────────────────────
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

        raw, model_name = await self._call_llm(prompt)
        if raw is not None:
            parsed = self._parse_llm_json(raw)
            if parsed is not None:
                return self._from_parsed(request, parsed, model_name)

        # Deterministic fallback.
        if request.context == "journal_feedback":
            return self._journal_fallback(request)
        return self._market_fallback(request, current_price)

    # ── Prompt builders ──────────────────────────────────────────────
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
            '{\n'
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
            '{\n'
            '  "signal": "Bullish" | "Bearish" | "Neutral",\n'
            '  "feedback": "<2-4 sentence analysis>",\n'
            '  "recommendations": ["<consideration 1>", "<consideration 2>"]\n'
            "}\n"
        )

    # ── LLM transport ────────────────────────────────────────────────
    async def _call_llm(self, prompt: str) -> tuple[str | None, str | None]:
        """Return (text, model_name) or (None, None) on failure/unconfigured."""
        s = self._settings
        api_key = s.COMPOSITE_LLM_API_KEY or s.OPENROUTER_API_KEY or s.GEMINI_API_KEY
        if not api_key or api_key.startswith("<your-"):
            return None, None

        base_url = s.COMPOSITE_LLM_BASE_URL
        model = s.COMPOSITE_LLM_MODEL or "google/gemini-2.5-flash"

        try:
            if base_url:
                url = base_url.rstrip("/")
                if not (url.endswith("/chat/completions") or url.endswith("/completions")):
                    url = f"{url}/chat/completions"
                headers = {
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                }
                data: dict[str, Any] = {
                    "model": model,
                    "messages": [{"role": "user", "content": prompt}],
                }
                openai_format = True
            elif s.OPENROUTER_API_KEY:
                url = "https://openrouter.ai/api/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                }
                data = {
                    "model": model,
                    "messages": [{"role": "user", "content": prompt}],
                }
                openai_format = True
            else:
                url = (
                    "https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model}:generateContent?key={api_key}"
                )
                headers = {"Content-Type": "application/json"}
                data = {"contents": [{"parts": [{"text": prompt}]}]}
                openai_format = False

            resp = await self._http.post(url, json=data, headers=headers)
            if resp.status_code != 200:
                logger.warning("Tutor LLM returned status %s", resp.status_code)
                return None, None
            res_json = resp.json()
            if openai_format:
                text = res_json["choices"][0]["message"]["content"]
            else:
                text = res_json["candidates"][0]["content"]["parts"][0]["text"]
            return text, model
        except Exception as exc:  # noqa: BLE001 — never leak upstream detail
            logger.warning("Tutor LLM call failed: %s", type(exc).__name__)
            return None, None

    @staticmethod
    def _parse_llm_json(text: str) -> dict[str, Any] | None:
        content = text.strip()
        if "```json" in content:
            content = content.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in content:
            content = content.split("```", 1)[1].split("```", 1)[0].strip()
        try:
            parsed = json.loads(content)
        except (json.JSONDecodeError, ValueError):
            return None
        return parsed if isinstance(parsed, dict) else None

    # ── Assembly ─────────────────────────────────────────────────────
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
            # LLM produced no usable text — fall back deterministically.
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

    # ── Deterministic fallbacks ──────────────────────────────────────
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

"""Gemini-backed conversational tutor chat service.

Turns a running conversation transcript into a single educational tutor reply.
Uses server-side Gemini configuration with a graceful deterministic fallback
when Gemini is not configured or the upstream call fails.

Security:
    * Message content is used only to build the outbound prompt. It is never
      logged and never persisted by this service.
    * No API keys or secrets are logged or returned.
"""

from __future__ import annotations

import httpx

from src.apps.core.config import Settings
from src.apps.schemas.tutor import TutorChatRequest, TutorChatResponse
from src.apps.services.gemini_llm_client import GeminiLLMClient

_LLM_TIMEOUT_SECONDS = 12.0
_MAX_REPLY_CHARS = 2000

_SYSTEM_PREAMBLE = (
    "You are TradingClaw Tutor, a supportive trading education assistant. "
    "Answer the trader's questions about trading concepts, journaling, risk "
    "management, and platform features. Keep replies concise (2-5 sentences) "
    "and educational. This is informational only and not financial advice: do "
    "not predict specific prices and do not tell the user whether to buy or sell."
)

_FALLBACK_REPLY = (
    "The AI tutor is temporarily unavailable, so I can't give a detailed answer "
    "right now. In the meantime: review your journal entries for recurring "
    "patterns, confirm every trade has a predefined stop and target, and use the "
    "Signal tab for the deterministic model checks."
)


class TutorChatService:
    """Produce an AI or fallback conversational tutor reply."""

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

    async def generate(self, request: TutorChatRequest) -> TutorChatResponse:
        prompt = self._build_prompt(request)
        result = await self._gemini.generate_text(prompt)
        if result is not None and result.text.strip():
            return TutorChatResponse(
                reply=result.text.strip()[:_MAX_REPLY_CHARS],
                generated_via="llm",
                model_name=result.model_name,
            )
        return TutorChatResponse(reply=_FALLBACK_REPLY, generated_via="fallback")

    @staticmethod
    def _build_prompt(request: TutorChatRequest) -> str:
        lines = [_SYSTEM_PREAMBLE]
        if request.symbol:
            lines.append(f"\nThe user is currently viewing the symbol {request.symbol}.")
        lines.append("\nConversation so far:")
        for message in request.messages:
            speaker = "User" if message.role == "user" else "Tutor"
            lines.append(f"{speaker}: {message.content}")
        lines.append("Tutor:")
        return "\n".join(lines)

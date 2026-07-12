"""Schemas for the LLM-backed tutor feedback endpoint.

These are distinct from the deterministic rule-based tutor (``bot_engine.py``).
They power two frontend surfaces:

* ``journal_feedback`` — behavioral coaching for a user's journal trade note.
* ``market_analysis`` — a lightweight AI read on a symbol's current context.

Raw journal notes are accepted as input but are never echoed back verbatim,
logged, or persisted by this contract.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


TutorFeedbackContext = Literal["journal_feedback", "market_analysis"]


class TutorFeedbackRequest(BaseModel):
    """Request body for ``POST /tutor/feedback``.

    Only the fields relevant to the chosen ``context`` are used; extras are
    ignored (not forbidden) so the two frontend surfaces can share one model.
    """

    model_config = ConfigDict(extra="ignore")

    context: TutorFeedbackContext

    # Shared / market_analysis
    symbol: str | None = Field(default=None, max_length=32)

    # journal_feedback inputs
    emotion: str | None = Field(default=None, max_length=32)
    outcome: str | None = Field(default=None, max_length=32)
    trade_type: str | None = Field(default=None, max_length=32)
    notes: str | None = Field(default=None, max_length=4000)
    pnl: float | None = None

    @field_validator("symbol")
    @classmethod
    def _upper_symbol(cls, value: str | None) -> str | None:
        return value.strip().upper() if value else value


class TutorFeedbackResponse(BaseModel):
    """Frontend-safe tutor feedback response (never echoes raw notes)."""

    context: TutorFeedbackContext
    feedback: str
    recommendations: list[str] = Field(default_factory=list)
    # Present for market_analysis only.
    signal: Literal["Bullish", "Bearish", "Neutral"] | None = None
    generated_via: Literal["llm", "fallback"] = "fallback"
    model_name: str | None = None
    generated_at: datetime = Field(default_factory=_utc_now)
    advisory: Literal["not_trading_advice"] = "not_trading_advice"


TutorChatRole = Literal["user", "assistant"]


class TutorChatMessage(BaseModel):
    """One turn in a tutor conversation.

    The client owns the transcript and replays it each turn; the backend is
    stateless. Message content is used only to build the outbound prompt and is
    never logged or persisted by this contract.
    """

    model_config = ConfigDict(extra="ignore")

    role: TutorChatRole
    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def _require_non_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Message content must not be blank.")
        return stripped


class TutorChatRequest(BaseModel):
    """Request body for ``POST /tutor/chat``.

    Carries the running conversation plus optional symbol context. The final
    message must come from the user (it is the turn the tutor answers).
    """

    model_config = ConfigDict(extra="ignore")

    messages: list[TutorChatMessage] = Field(min_length=1, max_length=30)
    symbol: str | None = Field(default=None, max_length=32)

    @field_validator("symbol")
    @classmethod
    def _upper_symbol(cls, value: str | None) -> str | None:
        return value.strip().upper() if value else value

    @model_validator(mode="after")
    def _last_message_is_user(self) -> "TutorChatRequest":
        if self.messages[-1].role != "user":
            raise ValueError("The last message must be from the user.")
        return self


class TutorChatResponse(BaseModel):
    """Frontend-safe conversational tutor reply (never echoes raw input)."""

    reply: str
    generated_via: Literal["llm", "fallback"] = "fallback"
    model_name: str | None = None
    generated_at: datetime = Field(default_factory=_utc_now)
    advisory: Literal["not_trading_advice"] = "not_trading_advice"

"""Schemas for the psychology-log ingest + Psychology Score endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

Emotion = Literal["greedy", "frustrated", "fearful", "confident", "neutral"]
Flag = Literal["fomo", "revenge", "behavioral"]


class PsychologyLogCreate(BaseModel):
    """Client -> server emotion / flag sync from the journal."""

    emotion: Emotion
    flag: Flag | None = None
    order_ids: list[str] = Field(default_factory=list)
    notes: str | None = Field(default=None, max_length=2000)


class PsychologyLogRecord(BaseModel):
    """A stored psychology-log row."""

    id: UUID
    emotion: Emotion
    flag: Flag | None = None
    emotion_score: float | None = None
    overridden: bool = False
    created_at: datetime


class PsychologyScoreResponse(BaseModel):
    """Aggregate behavioral health score for the current user."""

    score: int = Field(ge=0, le=100)
    state: Literal["scored", "empty"] = "scored"
    flags: dict[str, int] = Field(default_factory=dict)  # e.g. {"fomo": 2, "revenge": 1}
    latest_emotion: Emotion | None = None

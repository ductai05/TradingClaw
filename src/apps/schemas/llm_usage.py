"""Schemas for LLM token usage logging."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class LLMTokenLogCreate(BaseModel):
    """Database insert body for one usage record."""

    user_id: UUID | None
    model_name: str
    prompt_tokens: int = Field(ge=0)
    completion_tokens: int = Field(ge=0)
    total_tokens: int = Field(ge=0)
    cost: Decimal = Field(ge=0)
    timestamp: datetime


class LLMUsageRecord(BaseModel):
    """Request-local usage event emitted by an LLM provider adapter."""

    model_name: str
    prompt_tokens: int = Field(ge=0)
    completion_tokens: int = Field(ge=0)

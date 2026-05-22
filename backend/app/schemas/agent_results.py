from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Recommendation(str, Enum):
    buy = "buy"
    sell = "sell"
    hold = "hold"
    watch = "watch"
    none = "none"


class AgentResultCreate(BaseModel):
    user_id: UUID
    agent_name: str = Field(..., min_length=1, max_length=100)
    asset_symbol: str = Field(..., min_length=1, max_length=32)
    insight_type: str = Field(..., min_length=1, max_length=50)
    summary: str = Field(..., min_length=1, max_length=4000)
    recommendation: Recommendation = Recommendation.none
    confidence_score: float | None = Field(default=None, ge=0, le=1)
    payload: dict[str, Any] = Field(default_factory=dict)

    @field_validator("asset_symbol")
    @classmethod
    def normalize_asset_symbol(cls, value: str) -> str:
        return value.strip().upper()


class AgentResultResponse(BaseModel):
    id: UUID
    user_id: UUID
    agent_name: str
    asset_symbol: str
    insight_type: str
    summary: str
    recommendation: Recommendation
    confidence_score: float | None = None
    payload: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")

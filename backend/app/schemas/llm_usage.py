from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class LLMUsageCreate(BaseModel):
    provider: str = Field(..., min_length=1, max_length=50)
    model: str = Field(..., min_length=1, max_length=100)
    prompt_tokens: int = Field(..., ge=0)
    completion_tokens: int = Field(..., ge=0)
    estimated_cost: float = Field(..., ge=0)
    request_id: str = Field(..., min_length=1, max_length=120)
    agent_type: str = Field(..., min_length=1, max_length=50)
    metadata: dict[str, Any] = Field(default_factory=dict)


class LLMUsageResponse(LLMUsageCreate):
    id: UUID
    user_id: UUID
    total_tokens: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LLMUsageSummary(BaseModel):
    total_tokens: int
    estimated_cost: float
    monthly_budget: float
    quota_status: str
    quota_action: str = "allow"
    quota_warning: str | None = None

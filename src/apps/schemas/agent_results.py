"""Agent-result schemas for LangGraph ingestion / retrieval."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel


class AgentResultCreate(BaseModel):
    user_id: UUID
    agent_name: str
    asset_symbol: str
    insight_type: str
    summary: str
    recommendation: Literal["buy", "sell", "hold", "watch", "none"] = "none"
    confidence_score: Optional[float] = None
    payload: dict = {}


class AgentResultResponse(BaseModel):
    id: UUID
    user_id: UUID
    agent_name: str
    asset_symbol: str
    insight_type: str
    summary: str
    recommendation: str
    confidence_score: Optional[float] = None
    payload: dict = {}
    created_at: datetime

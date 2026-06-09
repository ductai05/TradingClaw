"""Pydantic schemas for news articles."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class NewsArticleResponse(BaseModel):
    """Data contract representing a single financial news article returned to the client."""

    id: str
    title: str
    snippet: str
    summary: str | None = None
    source: str
    url: str = ""
    publishedAt: datetime
    sentiment: Literal["positive", "negative", "neutral", "unknown"]
    confidence: float | None = None
    mentionedAssets: list[str] = Field(default_factory=list)


class DashboardNewsResponse(BaseModel):
    """Envelope containing list of articles and status indicator."""

    state: Literal["available", "empty", "unavailable"]
    articles: list[NewsArticleResponse] = Field(default_factory=list)
    message: str | None = None

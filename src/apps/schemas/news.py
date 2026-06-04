"""Contracts for market news crawling, scoring, and summaries."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class NewsSource(StrEnum):
    VIETSTOCK = "vietstock"
    REUTERS = "reuters"
    TWITTER_X = "twitter_x"
    REDDIT = "reddit"


class SentimentLabel(StrEnum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"


class NewsSummaryType(StrEnum):
    DAILY = "DAILY"
    SPIKE = "SPIKE"


class NewsSummaryStatus(StrEnum):
    READY = "READY"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


class NewsItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    source: NewsSource
    source_item_id: str | None = None
    canonical_url: str | None = None
    headline: str = Field(min_length=1)
    body_text: str = Field(min_length=1)
    published_at: datetime | None = None
    crawled_at: datetime
    fact_score: Decimal = Field(ge=0, le=1)
    sentiment_score: Decimal = Field(ge=-1, le=1)
    importance_score: Decimal
    cluster_id: UUID | None = None
    language: str = "vi"

    @field_validator("headline", "body_text")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()


class NewsCluster(BaseModel):
    id: UUID
    cluster_key: str
    representative_news_item_id: UUID
    member_count: int = Field(ge=1)
    cluster_importance_score: Decimal
    items: list[NewsItem]


class NewsSummaryItem(BaseModel):
    rank: int = Field(ge=1, le=5)
    news_item_id: UUID | None = None
    headline: str
    sentiment_label: SentimentLabel
    fact_score: Decimal = Field(ge=0, le=1)
    importance_score: Decimal
    summary_text: str


class NewsSummaryResponse(BaseModel):
    id: UUID | None = None
    summary_type: NewsSummaryType
    summary_date: date | None = None
    spike_event_id: str | None = None
    generated_at: datetime
    status: NewsSummaryStatus
    items: list[NewsSummaryItem] = Field(min_length=1, max_length=5)


class NewsCrawlResult(BaseModel):
    items: list[NewsItem]
    failed_sources: list[str] = Field(default_factory=list)

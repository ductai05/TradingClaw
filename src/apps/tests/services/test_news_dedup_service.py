"""Tests for deterministic news deduplication."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from src.apps.schemas.news import NewsItem, NewsSource
from src.apps.services.news_dedup_service import NewsDedupService


def item(headline: str, importance: str) -> NewsItem:
    return NewsItem(
        id=uuid4(),
        source=NewsSource.REUTERS,
        headline=headline,
        body_text="Bitcoin ETF inflows rise as crypto market rallies",
        crawled_at=datetime.now(timezone.utc),
        fact_score=Decimal("0.90"),
        sentiment_score=Decimal("0.40"),
        importance_score=Decimal(importance),
    )


def test_clusters_similar_items_and_selects_representative():
    first = item("Bitcoin ETF inflows rise", "0.70")
    second = item("Bitcoin ETF inflows rise", "0.95")

    clusters = NewsDedupService().cluster([first, second])

    assert len(clusters) == 1
    assert clusters[0].member_count == 2
    assert clusters[0].representative_news_item_id == second.id

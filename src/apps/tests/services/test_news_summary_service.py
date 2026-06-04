"""Tests for news summary ranking and labels."""

from __future__ import annotations

from src.apps.schemas.news import NewsSummaryStatus, NewsSummaryType, SentimentLabel
from src.apps.services.news_dedup_service import NewsDedupService
from src.apps.services.news_summary_service import NewsSummaryService
from src.apps.tests.services.test_news_dedup_service import item


def test_create_summary_uses_top_five_and_sentiment_labels():
    clusters = NewsDedupService().cluster(
        [item(f"Story {index} Bitcoin ETF inflows rise", f"0.{index}") for index in range(1, 7)]
    )

    summary = NewsSummaryService().create_summary(
        clusters,
        summary_type=NewsSummaryType.DAILY,
    )

    assert summary.status == NewsSummaryStatus.READY
    assert len(summary.items) == 5
    assert summary.items[0].sentiment_label == SentimentLabel.POSITIVE

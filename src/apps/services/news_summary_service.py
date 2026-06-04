"""Market news summary scoring and in-memory publication."""

from __future__ import annotations

import argparse
import asyncio
import logging
from datetime import date, datetime, timezone
from decimal import Decimal
from uuid import uuid4

from src.apps.schemas.news import (
    NewsCluster,
    NewsSummaryItem,
    NewsSummaryResponse,
    NewsSummaryStatus,
    NewsSummaryType,
    SentimentLabel,
)

logger = logging.getLogger(__name__)


class NewsSummaryService:
    def __init__(self) -> None:
        self._latest: dict[NewsSummaryType, NewsSummaryResponse] = {}

    def create_summary(
        self,
        clusters: list[NewsCluster],
        *,
        summary_type: NewsSummaryType = NewsSummaryType.DAILY,
        summary_date: date | None = None,
        spike_event_id: str | None = None,
    ) -> NewsSummaryResponse:
        selected = clusters[:5]
        if not selected:
            raise ValueError("At least one news cluster is required")

        items: list[NewsSummaryItem] = []
        for rank, cluster in enumerate(selected, start=1):
            representative = next(
                item
                for item in cluster.items
                if item.id == cluster.representative_news_item_id
            )
            items.append(
                NewsSummaryItem(
                    rank=rank,
                    news_item_id=representative.id,
                    headline=representative.headline,
                    sentiment_label=self.sentiment_label(representative.sentiment_score),
                    fact_score=representative.fact_score,
                    importance_score=representative.importance_score,
                    summary_text=self.vietnamese_summary(representative),
                )
            )

        status = NewsSummaryStatus.READY if len(items) >= 3 else NewsSummaryStatus.PARTIAL
        response = NewsSummaryResponse(
            id=uuid4(),
            summary_type=summary_type,
            summary_date=summary_date or date.today(),
            spike_event_id=spike_event_id,
            generated_at=datetime.now(timezone.utc),
            status=status,
            items=items,
        )
        self._latest[summary_type] = response
        logger.info(
            "news_summary_created type=%s status=%s item_count=%s",
            summary_type,
            status,
            len(items),
        )
        return response

    def latest(self, summary_type: NewsSummaryType | None = None) -> NewsSummaryResponse | None:
        if summary_type:
            return self._latest.get(summary_type)
        if not self._latest:
            return None
        return max(self._latest.values(), key=lambda summary: summary.generated_at)

    def seed(self, summary: NewsSummaryResponse) -> None:
        self._latest[summary.summary_type] = summary

    @staticmethod
    def sentiment_label(score: Decimal) -> SentimentLabel:
        if score > Decimal("0.15"):
            return SentimentLabel.POSITIVE
        if score < Decimal("-0.15"):
            return SentimentLabel.NEGATIVE
        return SentimentLabel.NEUTRAL

    @staticmethod
    def vietnamese_summary(item) -> str:
        return f"{item.headline}: {item.body_text[:140].strip()}"


async def _demo_once(summary_type: str) -> None:
    print(f"News summary service demo placeholder for {summary_type}. Configure source adapters for real crawls.")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--summary-type", default="DAILY")
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    asyncio.run(_demo_once(args.summary_type))


if __name__ == "__main__":
    main()

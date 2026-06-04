"""Source adapter interfaces for market news crawlers."""

from __future__ import annotations

from typing import Protocol

from src.apps.schemas.news import NewsItem, NewsSource


class NewsSourceAdapter(Protocol):
    source: NewsSource

    async def crawl(self, *, limit: int = 50) -> list[NewsItem]:
        """Return normalized news items from one source."""

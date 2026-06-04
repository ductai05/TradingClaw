"""News crawl orchestration across source adapters."""

from __future__ import annotations

import logging

from src.apps.external.news_sources import NewsSourceAdapter
from src.apps.schemas.news import NewsCrawlResult

logger = logging.getLogger(__name__)


class NewsCrawlerService:
    def __init__(self, adapters: list[NewsSourceAdapter] | None = None) -> None:
        self.adapters = adapters or []

    async def crawl_all(self, *, limit_per_source: int = 50) -> NewsCrawlResult:
        items = []
        failed_sources: list[str] = []
        for adapter in self.adapters:
            try:
                items.extend(await adapter.crawl(limit=limit_per_source))
            except Exception as exc:
                source = getattr(adapter, "source", "unknown")
                failed_sources.append(str(source))
                logger.warning("news_source_failed source=%s error=%s", source, exc)
        return NewsCrawlResult(items=items, failed_sources=failed_sources)

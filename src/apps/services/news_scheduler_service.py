"""Scheduler orchestration skeleton for daily and spike news jobs."""

from __future__ import annotations

from src.apps.services.news_crawler_service import NewsCrawlerService
from src.apps.services.news_dedup_service import NewsDedupService
from src.apps.services.news_summary_service import NewsSummaryService


class NewsSchedulerService:
    def __init__(
        self,
        crawler: NewsCrawlerService,
        dedup: NewsDedupService,
        summaries: NewsSummaryService,
    ) -> None:
        self.crawler = crawler
        self.dedup = dedup
        self.summaries = summaries
        self.started = False

    async def start(self) -> None:
        self.started = True

    async def stop(self) -> None:
        self.started = False

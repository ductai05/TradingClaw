"""Tests for news source orchestration."""

from __future__ import annotations

import pytest

from src.apps.schemas.news import NewsSource
from src.apps.services.news_crawler_service import NewsCrawlerService


class WorkingAdapter:
    source = NewsSource.REUTERS

    async def crawl(self, *, limit: int = 50):
        return []


class FailingAdapter:
    source = NewsSource.REDDIT

    async def crawl(self, *, limit: int = 50):
        raise RuntimeError("rate limited")


@pytest.mark.asyncio
async def test_crawl_all_continues_after_partial_source_failure():
    result = await NewsCrawlerService([WorkingAdapter(), FailingAdapter()]).crawl_all()

    assert result.items == []
    assert result.failed_sources == ["reddit"]

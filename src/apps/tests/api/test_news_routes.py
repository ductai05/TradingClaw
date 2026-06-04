"""Route tests for latest news summary."""

from __future__ import annotations

import pytest

from src.apps.schemas.news import NewsSummaryType
from src.apps.services.news_dedup_service import NewsDedupService
from src.apps.tests.services.test_news_dedup_service import item


@pytest.mark.asyncio
async def test_get_latest_news_summary(async_client, auth_headers, test_app):
    clusters = NewsDedupService().cluster([item("Bitcoin ETF inflows rise", "0.9")])
    test_app.state.news_summary_service.create_summary(
        clusters,
        summary_type=NewsSummaryType.DAILY,
    )

    response = await async_client.get(
        "/api/v1/news/summaries/latest",
        params={"summary_type": "DAILY"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["summary_type"] == "DAILY"
    assert data["items"][0]["sentiment_label"] == "positive"


@pytest.mark.asyncio
async def test_news_openapi_contains_contract(async_client):
    response = await async_client.get("/openapi.json")

    assert response.status_code == 200
    assert "/api/v1/news/summaries/latest" in response.json()["paths"]

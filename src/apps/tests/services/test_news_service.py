import json
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from src.apps.core.config import Settings
from src.apps.repositories.news_repository import NewsRepository
from src.apps.schemas.ml import FinBertSentimentResponse
from src.apps.services.news_service import NewsService


@pytest.mark.asyncio
async def test_news_service_ingest_news_fallback():
    # Setup mock repository
    mock_repo = MagicMock(spec=NewsRepository)
    mock_repo.get_existing_external_ids = AsyncMock(return_value=set())
    mock_repo.insert_news_articles = AsyncMock(side_effect=lambda x: x)

    # Setup mock ML client
    mock_ml_client = MagicMock()
    mock_ml_client._configured = True
    
    # Mock analyze_finbert to return positive sentiment
    mock_sentiment_response = FinBertSentimentResponse(
        state="available",
        label="positive",
        score="0.85",
        confidence="0.9",
    )
    mock_ml_client.analyze_finbert = AsyncMock(return_value=mock_sentiment_response)

    service = NewsService(mock_repo, ml_client=mock_ml_client)
    
    # Mock _fetch_all_sources to avoid real network requests
    service._fetch_all_sources = AsyncMock(return_value=[
        {
            "title": "Bitcoin climbs above $69,000 as ETF inflows resume",
            "snippet": "Bitcoin rallied after institutional investors resumed massive buying.",
            "source": "GNews",
            "url": "https://gnews.io/bitcoin",
            "published_at": datetime.now(timezone.utc),
        }
    ])
    
    # Ingest news
    count = await service.ingest_news()
    assert count > 0

    # Ensure repository methods were called
    assert mock_repo.get_existing_external_ids.called
    assert mock_repo.insert_news_articles.called

    # Check that sentiment was evaluated
    assert mock_ml_client.analyze_finbert.called


@pytest.mark.asyncio
async def test_news_service_get_latest_news():
    mock_repo = MagicMock(spec=NewsRepository)
    mock_articles = [
        {
            "id": "550e8400-e29b-41d4-a716-446655440000",
            "source": "Reuters",
            "url": "https://reuters.com/test",
            "raw_text": "Bitcoin reaches all-time high. BTC gains ground.",
            "summary": "BTC gains ground.",
            "sentiment_score": 0.85,
            "symbols": ["BTCUSDT"],
            "published_at": datetime.now(timezone.utc),
            "metadata": {
                "sentiment_label": "positive",
                "confidence": 0.85,
            }
        }
    ]
    mock_repo.list_news_articles = AsyncMock(return_value=mock_articles)

    service = NewsService(mock_repo)
    news = await service.get_latest_news()
    
    assert len(news) == 1
    assert news[0]["id"] == "550e8400-e29b-41d4-a716-446655440000"
    assert news[0]["title"] == "Bitcoin reaches all-time high"
    assert news[0]["sentiment"] == "positive"
    assert news[0]["mentionedAssets"] == ["BTCUSDT"]


@pytest.mark.asyncio
async def test_news_service_fetches_tinyfish_news_with_clean_content():
    mock_repo = MagicMock(spec=NewsRepository)
    mock_repo.get_existing_external_ids = AsyncMock(return_value=set())
    settings = Settings(
        TINYFISH_API_KEY="tinyfish-test-key",
        TINYFISH_NEWS_RECENCY_MINUTES=60,
        TINYFISH_NEWS_RESULTS_PER_ASSET=2,
    )
    seen_searches = []
    seen_fetch_payloads = []

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["X-API-Key"] == "tinyfish-test-key"
        if request.url.host == "api.search.tinyfish.ai":
            seen_searches.append(request)
            params = request.url.params
            assert params["domain_type"] == "news"
            assert params["recency_minutes"] == "60"
            if "BTC" not in params["query"]:
                return httpx.Response(
                    200,
                    json={"query": params["query"], "results": [], "page": 0},
                )
            return httpx.Response(
                200,
                json={
                    "query": params["query"],
                    "page": 0,
                    "results": [
                        {
                            "position": 1,
                            "site_name": "example.com",
                            "publisher": "Example Markets",
                            "title": "Bitcoin ETF inflows lift crypto market",
                            "snippet": "BTC rises as ETF demand improves.",
                            "url": "https://example.com/btc-etf",
                            "date": "2026-07-10T08:30:00Z",
                        }
                    ],
                },
            )

        assert request.url.host == "api.fetch.tinyfish.ai"
        payload = json.loads(request.content.decode("utf-8"))
        seen_fetch_payloads.append(payload)
        return httpx.Response(
            200,
            json={
                "results": [
                    {
                        "url": "https://example.com/btc-etf",
                        "final_url": "https://example.com/btc-etf",
                        "title": "Bitcoin ETF inflows lift crypto market",
                        "description": "ETF demand improves for Bitcoin.",
                        "published_date": "2026-07-10T08:35:00Z",
                        "text": (
                            "Bitcoin full article body with ETF inflows, "
                            "institutional demand, and market reaction."
                        ),
                        "format": "markdown",
                    }
                ],
                "errors": [],
            },
        )

    transport = httpx.MockTransport(handler)
    service = NewsService(mock_repo, settings=settings)

    async with httpx.AsyncClient(transport=transport) as client:
        articles = await service._fetch_tinyfish_news(client)

    assert len(seen_searches) == 5
    assert seen_fetch_payloads == [
        {
            "urls": ["https://example.com/btc-etf"],
            "format": "markdown",
            "links": False,
            "image_links": False,
            "ttl": 3600,
            "per_url_timeout_ms": 45000,
        }
    ]
    assert articles == [
        {
            "title": "Bitcoin ETF inflows lift crypto market",
            "snippet": "ETF demand improves for Bitcoin.",
            "source": "Example Markets",
            "url": "https://example.com/btc-etf",
            "published_at": datetime(2026, 7, 10, 8, 35, tzinfo=timezone.utc),
            "content": (
                "Bitcoin full article body with ETF inflows, institutional "
                "demand, and market reaction."
            ),
            "symbols_hint": ["BTCUSDT"],
        }
    ]


@pytest.mark.asyncio
async def test_news_service_tinyfish_skips_without_api_key():
    mock_repo = MagicMock(spec=NewsRepository)
    settings = Settings(TINYFISH_API_KEY="")

    def handler(_request: httpx.Request) -> httpx.Response:
        raise AssertionError("TinyFish should not be called without an API key")

    service = NewsService(mock_repo, settings=settings)
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        articles = await service._fetch_tinyfish_news(client)

    assert articles == []


@pytest.mark.asyncio
async def test_news_service_scores_full_content_but_stores_excerpt():
    mock_repo = MagicMock(spec=NewsRepository)
    mock_ml_client = MagicMock()
    mock_ml_client._configured = True
    mock_ml_client.analyze_finbert = AsyncMock(
        return_value=FinBertSentimentResponse(
            state="available",
            label="positive",
            score="0.75",
            confidence="0.8",
        )
    )

    fake_gemini = MagicMock()
    fake_gemini.generate_json = AsyncMock(
        return_value=(
            {"assets": ["BTC"], "summary": "Bitcoin sentiment improved."},
            "gemini-test",
        )
    )
    service = NewsService(
        mock_repo,
        ml_client=mock_ml_client,
        gemini_client=fake_gemini,
    )
    article = {
        "title": "Bitcoin desks see institutional demand",
        "snippet": "Short dashboard-safe excerpt.",
        "source": "Example Markets",
        "url": "https://example.com/full-btc",
        "published_at": datetime(2026, 7, 10, 8, 35, tzinfo=timezone.utc),
        "content": "Full fetched article content with institutional desk details.",
        "symbols_hint": ["BTCUSDT"],
    }

    rows = await service._score_and_build_rows([article])

    assert rows[0]["raw_text"] == (
        "Bitcoin desks see institutional demand. Short dashboard-safe excerpt."
    )
    assert "Full fetched article content" not in rows[0]["raw_text"]
    assert rows[0]["summary"] == "Bitcoin sentiment improved."
    assert rows[0]["symbols"] == ["BTCUSDT"]
    finbert_request = mock_ml_client.analyze_finbert.await_args.args[0]
    assert "Full fetched article content" in finbert_request.text

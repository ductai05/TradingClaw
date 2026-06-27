import pytest
from unittest.mock import AsyncMock, MagicMock
from datetime import datetime, timezone

from src.apps.services.news_service import NewsService
from src.apps.repositories.news_repository import NewsRepository
from src.apps.schemas.ml import FinBertSentimentResponse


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

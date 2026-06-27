"""Service layer for fetching, deduplicating, scoring, and persisting financial news.

Sources:
  - RSS: CoinTelegraph, Yahoo Finance, Blog
  - API: GNews, CryptoPanic, Alpha Vantage (require API keys in .env)

Labeling: FinBERT ONLY — articles that cannot be scored are skipped.
Retention: Max NEWS_MAX_ARTICLES rows in DB (default 1000). Oldest deleted.
"""

from __future__ import annotations

import json
import logging
import random
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any

import httpx

from src.apps.core.config import Settings, get_settings
from src.apps.repositories.news_repository import NewsRepository
from src.apps.services.ml_client import MLClient
from src.apps.schemas.ml import FinBertSentimentRequest

logger = logging.getLogger(__name__)

SUPPORTED_ASSETS_MAP = {
    "BTCUSDT": ["BTC", "Bitcoin"],
    "ETHUSDT": ["ETH", "Ethereum"],
    "SOLUSDT": ["SOL", "Solana"],
    "ADAUSDT": ["ADA", "Cardano"],
    "BNBUSDT": ["BNB", "Binance Coin", "BinanceCoin"],
}

# ── RSS feed sources ──────────────────────────────────────────────
RSS_SOURCES: list[tuple[str, str]] = [
    ("CoinTelegraph", "https://cointelegraph.com/rss"),
    ("Yahoo Finance", "https://finance.yahoo.com/news/rssindex"),
]

_HTTP_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/115.0.0.0 Safari/537.36"
    ),
}


class NewsService:
    """Service to load, process, score, and query news articles."""

    def __init__(
        self,
        repository: NewsRepository,
        ml_client: MLClient | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._repository = repository
        self._ml_client = ml_client
        self._settings = settings or get_settings()

    # ── Public API ────────────────────────────────────────────────

    async def ingest_news(self) -> int:
        """Fetch news from all configured sources, score with FinBERT, persist.

        Returns the count of newly inserted articles.
        """
        fetched_articles = await self._fetch_all_sources()
        if not fetched_articles:
            logger.info("No articles fetched from any source.")
            return 0

        # Deduplicate against existing DB entries
        new_articles = await self._deduplicate(fetched_articles)
        if not new_articles:
            logger.info("All %d fetched articles already exist in DB.", len(fetched_articles))
            return 0

        # Score with FinBERT ONLY — skip articles that can't be scored
        db_rows = await self._score_and_build_rows(new_articles)
        if not db_rows:
            logger.warning("No articles passed FinBERT scoring.")
            return 0

        # Insert to DB
        inserted = await self._repository.insert_news_articles(db_rows)
        inserted_count = len(inserted)

        # Enforce retention policy
        max_articles = self._settings.NEWS_MAX_ARTICLES
        await self._repository.delete_oldest_beyond(max_articles)

        logger.info(
            "News ingestion complete: fetched=%d, new=%d, scored=%d, inserted=%d",
            len(fetched_articles),
            len(new_articles),
            len(db_rows),
            inserted_count,
        )
        return inserted_count

    async def get_latest_news(self, limit: int = 15) -> list[dict[str, Any]]:
        """Fetch the latest news from DB. Triggers on-demand ingestion if empty."""
        articles = await self._repository.list_news_articles(limit)

        if not articles:
            logger.info("News database empty, performing on-demand ingestion.")
            await self.ingest_news()
            articles = await self._repository.list_news_articles(limit)

        return [self._map_article_to_frontend(art) for art in articles]

    # ── Asset detection ───────────────────────────────────────────

    @staticmethod
    def get_mentioned_assets(text: str) -> list[str]:
        """Detect mentioned assets in the article content."""
        text_lower = text.lower()
        symbols = []
        for symbol, keywords in SUPPORTED_ASSETS_MAP.items():
            if any(keyword.lower() in text_lower for keyword in keywords):
                symbols.append(symbol)
        return symbols

    # ── Source fetching ────────────────────────────────────────────

    async def _fetch_all_sources(self) -> list[dict[str, Any]]:
        """Fetch articles from all configured sources."""
        all_articles: list[dict[str, Any]] = []

        async with httpx.AsyncClient(
            headers=_HTTP_HEADERS,
            timeout=httpx.Timeout(10.0),
            follow_redirects=True,
        ) as client:
            # RSS feeds
            for source_name, url in RSS_SOURCES:
                articles = await self._fetch_rss(client, source_name, url)
                all_articles.extend(articles)

            # API-based sources (require keys)
            gnews = await self._fetch_gnews(client)
            all_articles.extend(gnews)

            cryptopanic = await self._fetch_cryptopanic(client)
            all_articles.extend(cryptopanic)

            alphavantage = await self._fetch_alpha_vantage(client)
            all_articles.extend(alphavantage)

        # Prioritize articles mentioning supported assets
        all_articles.sort(
            key=lambda a: (
                len(self.get_mentioned_assets(f"{a['title']} {a['snippet']}")),
                a.get("published_at", datetime.min.replace(tzinfo=timezone.utc)),
            ),
            reverse=True,
        )

        return all_articles

    async def _fetch_rss(
        self,
        client: httpx.AsyncClient,
        source_name: str,
        url: str,
    ) -> list[dict[str, Any]]:
        """Parse an RSS feed and return normalized article dicts."""
        try:
            resp = await client.get(url)
            if resp.status_code != 200:
                logger.warning("RSS %s returned status %d", source_name, resp.status_code)
                return []

            root = ET.fromstring(resp.content)
            articles: list[dict[str, Any]] = []

            for item in root.findall(".//item"):
                title_el = item.find("title")
                link_el = item.find("link")
                desc_el = item.find("description")
                pub_date_el = item.find("pubDate")

                if title_el is None or link_el is None:
                    continue

                title = (title_el.text or "").strip()
                link = (link_el.text or "").strip()
                if not title or not link:
                    continue

                desc = ""
                if desc_el is not None and desc_el.text:
                    desc = re.sub(r"<[^<]+?>", "", desc_el.text).strip()

                pub_date = self._parse_rss_date(
                    pub_date_el.text if pub_date_el is not None else None
                )

                articles.append({
                    "title": title,
                    "snippet": desc[:300],
                    "source": source_name,
                    "url": link,
                    "published_at": pub_date,
                })

            logger.info("RSS %s: fetched %d articles", source_name, len(articles))
            return articles

        except Exception as exc:
            logger.warning("Failed to fetch RSS from %s: %s", source_name, exc)
            return []

    async def _fetch_gnews(self, client: httpx.AsyncClient) -> list[dict[str, Any]]:
        """Fetch from GNews API (free tier: 10 requests/day)."""
        api_key = self._settings.GNEWS_API_KEY
        if not api_key or api_key.startswith("<your-"):
            return []

        try:
            url = (
                f"https://gnews.io/api/v4/search"
                f"?q=cryptocurrency+bitcoin+ethereum"
                f"&lang=en&max=20&apikey={api_key}"
            )
            resp = await client.get(url)
            if resp.status_code != 200:
                logger.warning("GNews API returned status %d", resp.status_code)
                return []

            data = resp.json()
            articles: list[dict[str, Any]] = []
            for item in data.get("articles", []):
                pub_date = self._parse_iso_date(item.get("publishedAt"))
                articles.append({
                    "title": item.get("title", ""),
                    "snippet": (item.get("description") or "")[:300],
                    "source": "GNews",
                    "url": item.get("url", ""),
                    "published_at": pub_date,
                })

            logger.info("GNews: fetched %d articles", len(articles))
            return articles

        except Exception as exc:
            logger.warning("Failed to fetch from GNews: %s", exc)
            return []

    async def _fetch_cryptopanic(self, client: httpx.AsyncClient) -> list[dict[str, Any]]:
        """Fetch from CryptoPanic API (free public feed)."""
        api_key = self._settings.CRYPTOPANIC_API_KEY
        if not api_key or api_key.startswith("<your-"):
            return []

        try:
            url = f"https://cryptopanic.com/api/v1/posts/?auth_token={api_key}&currencies=BTC,ETH,SOL,ADA,BNB&public=true"
            resp = await client.get(url)
            if resp.status_code != 200:
                logger.warning("CryptoPanic API returned status %d", resp.status_code)
                return []

            data = resp.json()
            articles: list[dict[str, Any]] = []
            for item in data.get("results", []):
                pub_date = self._parse_iso_date(item.get("published_at"))
                articles.append({
                    "title": item.get("title", ""),
                    "snippet": (item.get("title") or "")[:300],
                    "source": "CryptoPanic",
                    "url": item.get("url", ""),
                    "published_at": pub_date,
                })

            logger.info("CryptoPanic: fetched %d articles", len(articles))
            return articles

        except Exception as exc:
            logger.warning("Failed to fetch from CryptoPanic: %s", exc)
            return []

    async def _fetch_alpha_vantage(self, client: httpx.AsyncClient) -> list[dict[str, Any]]:
        """Fetch from Alpha Vantage News Sentiment API."""
        api_key = self._settings.ALPHA_VANTAGE_API_KEY
        if not api_key or api_key.startswith("<your-"):
            return []

        try:
            url = (
                f"https://www.alphavantage.co/query"
                f"?function=NEWS_SENTIMENT"
                f"&tickers=CRYPTO:BTC,CRYPTO:ETH"
                f"&limit=20"
                f"&apikey={api_key}"
            )
            resp = await client.get(url)
            if resp.status_code != 200:
                logger.warning("Alpha Vantage API returned status %d", resp.status_code)
                return []

            data = resp.json()
            articles: list[dict[str, Any]] = []
            for item in data.get("feed", []):
                pub_str = item.get("time_published", "")
                try:
                    pub_date = datetime.strptime(pub_str[:15], "%Y%m%dT%H%M%S").replace(tzinfo=timezone.utc)
                except Exception:
                    pub_date = datetime.now(timezone.utc)

                articles.append({
                    "title": item.get("title", ""),
                    "snippet": (item.get("summary") or "")[:300],
                    "source": "Alpha Vantage",
                    "url": item.get("url", ""),
                    "published_at": pub_date,
                })

            logger.info("Alpha Vantage: fetched %d articles", len(articles))
            return articles

        except Exception as exc:
            logger.warning("Failed to fetch from Alpha Vantage: %s", exc)
            return []

    # ── Deduplication ─────────────────────────────────────────────

    async def _deduplicate(self, articles: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Remove articles that already exist in the DB (by source + URL)."""
        # Group by source
        by_source: dict[str, list[dict[str, Any]]] = {}
        for art in articles:
            by_source.setdefault(art["source"], []).append(art)

        existing_urls: set[str] = set()
        for source_name, source_articles in by_source.items():
            urls = [art["url"] for art in source_articles if art.get("url")]
            if urls:
                ex_ids = await self._repository.get_existing_external_ids(source_name, urls)
                existing_urls.update(ex_ids)

        return [art for art in articles if art.get("url") and art["url"] not in existing_urls]

    # ── FinBERT scoring ───────────────────────────────────────────

    async def _score_and_build_rows(self, articles: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Score articles with FinBERT and summarize with LLM."""
        if not self._ml_client or not getattr(self._ml_client, "_configured", False):
            logger.warning("FinBERT ML client not configured — skipping all %d articles.", len(articles))
            return []

        db_rows: list[dict[str, Any]] = []
        for art in articles:
            content = f"{art['title']}. {art['snippet']}"
            
            # FinBERT
            result = await self._score_with_finbert(content)
            if result is None:
                continue

            sentiment_label, score_val = result
            
            # LLM Summarization and Assets
            llm_res = await self._process_with_llm(content)
            mentioned = llm_res.get("assets", self.get_mentioned_assets(content))
            summary = llm_res.get("summary", art["snippet"][:500])

            db_rows.append({
                "source": art["source"],
                "external_id": art["url"],
                "url": art["url"],
                "raw_text": content[:1000],
                "summary": summary,
                "sentiment_score": score_val,
                "symbols": mentioned,
                "published_at": art["published_at"].replace(tzinfo=timezone.utc).isoformat(),
                "metadata": {
                    "sentiment_label": sentiment_label,
                    "confidence": abs(score_val) if score_val else 0.0,
                },
            })

        return db_rows

    async def _process_with_llm(self, text: str) -> dict[str, Any]:
        """Process news text with Gemini LLM to extract assets and summary."""
        keys_str = self._settings.GEMINI_API_KEYS or self._settings.GEMINI_API_KEY
        if not keys_str:
            return {}
        
        keys = [k.strip() for k in keys_str.split(",") if k.strip()]
        if not keys:
            return {}
            
        # Rotate key
        key = random.choice(keys)
        model = self._settings.GEMINI_LLM_MODEL
        
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
        prompt = (
            "You are a financial analyst. Read the following news content and extract:\n"
            "1. 'assets': A list of cryptocurrency symbols mentioned (e.g., ['BTC', 'ETH', 'BNB']). Only use symbols from [BTC, ETH, SOL, ADA, BNB].\n"
            "2. 'summary': A 1-sentence concise summary of the news.\n\n"
            f"News Content: {text}\n\n"
            "Respond strictly in JSON format like: {\"assets\": [], \"summary\": \"\"}"
        )
        
        headers = {"Content-Type": "application/json"}
        data_schema = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": {
                    "type": "OBJECT",
                    "properties": {
                        "assets": {
                            "type": "ARRAY",
                            "items": {"type": "STRING"},
                            "description": "Cryptocurrency symbols from the allowed list."
                        },
                        "summary": {
                            "type": "STRING",
                            "description": "One sentence news summary."
                        }
                    },
                    "required": ["assets", "summary"]
                }
            }
        }
        data_basic = {
            "contents": [{"parts": [{"text": prompt}]}]
        }
        
        try:
            async with httpx.AsyncClient() as client:
                # Try structured JSON output first
                resp = await client.post(url, json=data_schema, headers=headers, timeout=10.0)
                if resp.status_code != 200:
                    logger.warning("Structured output request failed, retrying basic request...")
                    resp = await client.post(url, json=data_basic, headers=headers, timeout=10.0)
                
                if resp.status_code == 200:
                    res_json = resp.json()
                    candidates = res_json.get("candidates", [])
                    if not candidates:
                        logger.warning("Gemini API returned no candidates.")
                        return {}
                    
                    text_content = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                    if not text_content:
                        logger.warning("Gemini API returned empty text.")
                        return {}
                        
                    clean_text = text_content.strip()
                    if clean_text.startswith("```json"):
                        clean_text = clean_text[7:]
                    elif clean_text.startswith("```"):
                        clean_text = clean_text[3:]
                        
                    if clean_text.endswith("```"):
                        clean_text = clean_text[:-3]
                        
                    clean_text = clean_text.strip()
                    
                    try:
                        return json.loads(clean_text)
                    except json.JSONDecodeError as e:
                        logger.warning("Failed to parse Gemini JSON: %s. Using fallback parser...", e)
                        
                        fallback_data = {}
                        assets_match = re.search(r"^\s*(?:\*\s*)?`?assets`?\s*:\s*`?\[(.*?)\]", text_content, re.IGNORECASE | re.MULTILINE)
                        if assets_match:
                            assets_str = assets_match.group(1)
                            symbols = re.findall(r"['\"]?([A-Z]{3,5})['\"]?", assets_str)
                            fallback_data["assets"] = [s for s in symbols if s in ["BTC", "ETH", "SOL", "ADA", "BNB"]]
                        else:
                            fallback_data["assets"] = []
                            
                        summary_match = re.search(r"^\s*(?:\*\s*)?`?summary`?\s*:\s*`?(.*)", text_content, re.IGNORECASE | re.MULTILINE)
                        if summary_match:
                            fallback_data["summary"] = summary_match.group(1).strip("`\"' ")
                        else:
                            fallback_data["summary"] = ""
                            
                        if fallback_data.get("summary") or fallback_data.get("assets") is not None:
                            return fallback_data
                        return {}
                elif resp.status_code == 429:
                    logger.warning("Gemini API rate limit hit (RPM).")
                else:
                    logger.warning("Gemini API returned status %d: %s", resp.status_code, resp.text)
        except Exception as exc:
            logger.warning("Failed to process news with LLM: %s", exc)
            
        return {}

    async def _score_with_finbert(self, text: str) -> tuple[str, float] | None:
        """Call FinBERT via MLClient. Returns (label, score) or None on failure."""
        try:
            res = await self._ml_client.analyze_finbert(FinBertSentimentRequest(text=text[:5000]))
            if res.state == "available" and res.label and res.label != "unknown":
                score_val = 0.0
                if res.score is not None:
                    score_val = float(res.score)
                else:
                    score_val = {"positive": 0.8, "negative": -0.8, "neutral": 0.0}.get(res.label, 0.0)
                return res.label, score_val
            logger.warning("FinBERT returned non-available state: %s", res.state)
            return None
        except Exception as exc:
            logger.warning("FinBERT scoring failed: %s", exc)
            return None

    # ── Frontend mapping ──────────────────────────────────────────

    @staticmethod
    def _map_article_to_frontend(art: dict[str, Any]) -> dict[str, Any]:
        """Map a DB row to the frontend contract."""
        meta = art.get("metadata") or {}
        sentiment_label = meta.get("sentiment_label") or "neutral"
        score_val = art.get("sentiment_score")
        confidence = meta.get("confidence")

        if confidence is None:
            confidence = abs(float(score_val)) if score_val is not None else 0.0

        # Extract title from raw_text (before first period separator)
        raw_text = art.get("raw_text", "")
        title = raw_text.split(". ")[0] if raw_text else art.get("summary", "")

        return {
            "id": str(art["id"]),
            "title": title,
            "snippet": art.get("summary") or "",
            "summary": art.get("summary") or "",
            "source": art.get("source") or "",
            "url": art.get("url") or "",
            "publishedAt": art.get("published_at"),
            "sentiment": sentiment_label,
            "confidence": confidence,
            "mentionedAssets": art.get("symbols") or [],
        }

    # ── Date parsing helpers ──────────────────────────────────────

    @staticmethod
    def _parse_rss_date(date_str: str | None) -> datetime:
        """Parse common RSS pubDate formats."""
        if not date_str:
            return datetime.now(timezone.utc)

        # Try common RFC 822 format: "Mon, 09 Jun 2026 13:00:00 GMT"
        formats = [
            "%a, %d %b %Y %H:%M:%S",
            "%a, %d %b %Y %H:%M:%S %Z",
            "%a, %d %b %Y %H:%M:%S %z",
            "%Y-%m-%dT%H:%M:%S",
            "%Y-%m-%dT%H:%M:%SZ",
        ]

        cleaned = date_str.strip()
        # Strip timezone offset suffixes for the first format
        for tz_suffix in [" GMT", " UTC", " EST", " PST"]:
            if cleaned.endswith(tz_suffix):
                cleaned = cleaned[: -len(tz_suffix)]
                break

        for fmt in formats:
            try:
                parsed = datetime.strptime(cleaned, fmt)
                if parsed.tzinfo is None:
                    parsed = parsed.replace(tzinfo=timezone.utc)
                return parsed
            except ValueError:
                continue

        return datetime.now(timezone.utc)

    @staticmethod
    def _parse_iso_date(date_str: str | None) -> datetime:
        """Parse ISO 8601 date strings."""
        if not date_str:
            return datetime.now(timezone.utc)
        try:
            parsed = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return parsed
        except (ValueError, TypeError):
            return datetime.now(timezone.utc)

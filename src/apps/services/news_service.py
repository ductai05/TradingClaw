"""Service layer for fetching, deduplicating, scoring, and persisting financial news.

Sources:
  - RSS: CoinTelegraph, Yahoo Finance, Blog
  - API: GNews, CryptoPanic, Alpha Vantage, TinyFish (keys in .env)

Labeling: FinBERT ONLY — articles that cannot be scored are skipped.
Retention: Max NEWS_MAX_ARTICLES rows in DB (default 1000). Oldest deleted.
"""

from __future__ import annotations

import logging
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any

import httpx

from src.apps.core.config import Settings, get_settings
from src.apps.repositories.news_repository import NewsRepository
from src.apps.schemas.ml import FinBertSentimentRequest
from src.apps.services.gemini_llm_client import GeminiLLMClient
from src.apps.services.ml_client import MLClient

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

_TINYFISH_MAX_FETCH_BATCH = 10


class NewsService:
    """Service to load, process, score, and query news articles."""

    def __init__(
        self,
        repository: NewsRepository,
        ml_client: MLClient | None = None,
        settings: Settings | None = None,
        gemini_client: GeminiLLMClient | None = None,
    ) -> None:
        self._repository = repository
        self._ml_client = ml_client
        self._settings = settings or get_settings()
        self._gemini_client = gemini_client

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

    @staticmethod
    def _normalize_asset_symbols(values: list[Any]) -> list[str]:
        """Normalize base tickers or pair symbols to TradingClaw symbols."""
        base_to_pair = {
            symbol.removesuffix("USDT"): symbol
            for symbol in SUPPORTED_ASSETS_MAP
            if symbol.endswith("USDT")
        }
        normalized: list[str] = []
        for value in values:
            if not isinstance(value, str):
                continue
            token = value.strip().upper()
            pair = token if token in SUPPORTED_ASSETS_MAP else base_to_pair.get(token)
            if pair and pair not in normalized:
                normalized.append(pair)
        return normalized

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

            tinyfish = await self._fetch_tinyfish_news(client)
            all_articles.extend(tinyfish)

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
            url = (
                "https://cryptopanic.com/api/v1/posts/"
                f"?auth_token={api_key}&currencies=BTC,ETH,SOL,ADA,BNB&public=true"
            )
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
                    pub_date = datetime.strptime(
                        pub_str[:15],
                        "%Y%m%dT%H%M%S",
                    ).replace(tzinfo=timezone.utc)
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

    async def _fetch_tinyfish_news(
        self,
        client: httpx.AsyncClient,
    ) -> list[dict[str, Any]]:
        """Search TinyFish news and fetch clean article text transiently."""
        api_key = self._settings.TINYFISH_API_KEY.strip()
        if not api_key or api_key.startswith("<your-"):
            return []

        candidates: list[dict[str, Any]] = []
        for symbol, keywords in SUPPORTED_ASSETS_MAP.items():
            candidates.extend(
                await self._search_tinyfish_asset_news(
                    client=client,
                    api_key=api_key,
                    symbol=symbol,
                    keywords=keywords,
                )
            )

        unique_candidates: list[dict[str, Any]] = []
        seen_urls: set[str] = set()
        for article in candidates:
            url = article.get("url")
            if not url or url in seen_urls:
                continue
            seen_urls.add(url)
            unique_candidates.append(article)

        if not unique_candidates:
            return []

        new_candidates = await self._deduplicate(unique_candidates)
        if not new_candidates:
            logger.info("TinyFish: all %d search results already exist.", len(unique_candidates))
            return []

        articles = await self._fetch_tinyfish_article_contents(
            client=client,
            api_key=api_key,
            articles=new_candidates,
        )
        logger.info(
            "TinyFish: searched=%d, new=%d, fetched=%d",
            len(unique_candidates),
            len(new_candidates),
            len(articles),
        )
        return articles

    async def _search_tinyfish_asset_news(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        symbol: str,
        keywords: list[str],
    ) -> list[dict[str, Any]]:
        """Run one TinyFish news search for a supported asset."""
        query_terms = " ".join(dict.fromkeys([symbol.removesuffix("USDT"), *keywords]))
        params: dict[str, Any] = {
            "query": f"{query_terms} crypto market price news",
            "purpose": (
                "Find recent financial news relevant to TradingClaw's supported "
                f"asset {symbol} for sentiment analysis."
            ),
            "domain_type": "news",
            "language": self._settings.TINYFISH_NEWS_LANGUAGE,
            "location": self._settings.TINYFISH_NEWS_LOCATION,
            "page": 0,
        }
        if self._settings.TINYFISH_NEWS_RECENCY_MINUTES > 0:
            params["recency_minutes"] = self._settings.TINYFISH_NEWS_RECENCY_MINUTES

        headers = {
            "X-API-Key": api_key,
            "Accept": "application/json",
        }

        try:
            response = await client.get(
                self._settings.TINYFISH_SEARCH_URL,
                params=params,
                headers=headers,
            )
            if response.status_code != 200:
                logger.warning(
                    "TinyFish Search returned status %d for %s",
                    response.status_code,
                    symbol,
                )
                return []

            data = response.json()
            limit = max(1, self._settings.TINYFISH_NEWS_RESULTS_PER_ASSET)
            results = data.get("results", [])
            articles: list[dict[str, Any]] = []
            for item in results[:limit]:
                if not isinstance(item, dict):
                    continue
                title = str(item.get("title") or "").strip()
                url = str(item.get("url") or "").strip()
                if not title or not url.startswith(("http://", "https://")):
                    continue

                snippet = self._compact_text(item.get("snippet"), limit=300)
                source = (
                    str(item.get("publisher") or item.get("site_name") or "TinyFish")
                    .strip()
                    or "TinyFish"
                )
                content_for_assets = f"{title} {snippet}"
                hinted_assets = self._normalize_asset_symbols(
                    [symbol, *self.get_mentioned_assets(content_for_assets)]
                )

                articles.append(
                    {
                        "title": title,
                        "snippet": snippet,
                        "source": source[:120],
                        "url": url,
                        "published_at": self._parse_iso_date(item.get("date")),
                        "content": "",
                        "symbols_hint": hinted_assets,
                    }
                )

            return articles
        except Exception as exc:
            logger.warning("Failed to search TinyFish news for %s: %s", symbol, exc)
            return []

    async def _fetch_tinyfish_article_contents(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        articles: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Fetch clean article bodies from TinyFish without persisting full text."""
        headers = {
            "X-API-Key": api_key,
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        url_to_page: dict[str, dict[str, Any]] = {}
        urls = [article["url"] for article in articles if article.get("url")]

        for start in range(0, len(urls), _TINYFISH_MAX_FETCH_BATCH):
            batch = urls[start : start + _TINYFISH_MAX_FETCH_BATCH]
            payload = {
                "urls": batch,
                "format": "markdown",
                "links": False,
                "image_links": False,
                "ttl": max(0, self._settings.TINYFISH_FETCH_TTL_SECONDS),
                "per_url_timeout_ms": max(1, self._settings.TINYFISH_FETCH_TIMEOUT_MS),
            }
            try:
                response = await client.post(
                    self._settings.TINYFISH_FETCH_URL,
                    json=payload,
                    headers=headers,
                )
                if response.status_code != 200:
                    logger.warning(
                        "TinyFish Fetch returned status %d for a %d-url batch",
                        response.status_code,
                        len(batch),
                    )
                    continue

                data = response.json()
                for item in data.get("results", []):
                    if not isinstance(item, dict):
                        continue
                    original_url = str(item.get("url") or "").strip()
                    if original_url:
                        url_to_page[original_url] = item
                errors = data.get("errors", [])
                if errors:
                    logger.info("TinyFish Fetch skipped %d URL(s).", len(errors))
            except Exception as exc:
                logger.warning("Failed to fetch TinyFish article batch: %s", exc)

        enriched: list[dict[str, Any]] = []
        for article in articles:
            page = url_to_page.get(article["url"])
            if not page:
                enriched.append(article)
                continue

            extracted_text = self._compact_text(page.get("text"), limit=5000)
            description = self._compact_text(page.get("description"), limit=300)
            fetched_title = str(page.get("title") or "").strip()
            published_date = page.get("published_date")

            enriched.append(
                {
                    **article,
                    "title": fetched_title or article["title"],
                    "snippet": description or article["snippet"] or extracted_text[:300],
                    "published_at": (
                        self._parse_iso_date(published_date)
                        if published_date
                        else article["published_at"]
                    ),
                    "content": extracted_text,
                }
            )

        return enriched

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
            stored_excerpt = self._compact_text(
                f"{art['title']}. {art.get('snippet') or ''}",
                limit=1000,
            )
            full_content = self._compact_text(
                f"{art['title']}. {art.get('content') or art.get('snippet') or ''}",
                limit=5000,
            )
            content = full_content or stored_excerpt

            # FinBERT
            result = await self._score_with_finbert(content)
            if result is None:
                continue

            sentiment_label, score_val = result

            # Gemini summarization and asset extraction
            llm_res = await self._process_with_llm(content)
            fallback_assets = [
                *(art.get("symbols_hint") or []),
                *self.get_mentioned_assets(content),
            ]
            mentioned = self._normalize_asset_symbols(
                llm_res.get("assets") or fallback_assets
            )
            summary = llm_res.get("summary") or (art.get("snippet") or "")[:500]

            db_rows.append({
                "source": art["source"],
                "external_id": art["url"],
                "url": art["url"],
                "raw_text": stored_excerpt,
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
        prompt = (
            "You are a financial analyst. Read the following news content and extract:\n"
            "1. 'assets': A list of TradingClaw pair symbols mentioned "
            "(e.g., ['BTCUSDT', 'ETHUSDT', 'BNBUSDT']). Only use symbols "
            "from [BTCUSDT, ETHUSDT, SOLUSDT, ADAUSDT, BNBUSDT].\n"
            "2. 'summary': A 1-sentence concise summary of the news.\n\n"
            f"News Content: {text}\n\n"
            "Respond strictly in JSON format like: {\"assets\": [], \"summary\": \"\"}"
        )
        response_schema = {
            "type": "OBJECT",
            "properties": {
                "assets": {
                    "type": "ARRAY",
                    "items": {"type": "STRING"},
                    "description": "Cryptocurrency symbols from the allowed list.",
                },
                "summary": {
                    "type": "STRING",
                    "description": "One sentence news summary.",
                },
            },
            "required": ["assets", "summary"],
        }

        client = self._gemini_client or GeminiLLMClient(settings=self._settings)
        owns_client = self._gemini_client is None
        try:
            result = await client.generate_json(prompt, response_schema=response_schema)
        finally:
            if owns_client:
                await client.close()
        if result is None:
            return {}

        parsed, _model = result
        assets = parsed.get("assets")
        summary = parsed.get("summary")
        return {
            "assets": self._normalize_asset_symbols(assets if isinstance(assets, list) else []),
            "summary": summary.strip()[:500] if isinstance(summary, str) else "",
        }

    async def _score_with_finbert(self, text: str) -> tuple[str, float] | None:
        """Call FinBERT via MLClient. Returns (label, score) or None on failure."""
        try:
            res = await self._ml_client.analyze_finbert(FinBertSentimentRequest(text=text[:5000]))
            if res.state == "available" and res.label and res.label != "unknown":
                score_val = 0.0
                if res.score is not None:
                    score_val = float(res.score)
                else:
                    score_val = {
                        "positive": 0.8,
                        "negative": -0.8,
                        "neutral": 0.0,
                    }.get(res.label, 0.0)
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
    def _compact_text(value: Any, limit: int) -> str:
        """Collapse whitespace and return a bounded text excerpt."""
        if not isinstance(value, str):
            return ""
        compacted = re.sub(r"\s+", " ", value).strip()
        if len(compacted) <= limit:
            return compacted
        return compacted[:limit].rstrip()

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

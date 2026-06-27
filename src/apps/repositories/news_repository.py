"""Supabase access for ``news_articles``."""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Sequence

import httpx
from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)

# Retry configuration for transient connection errors
_MAX_RETRIES = 3
_RETRY_DELAYS = [0.5, 1.0, 2.0]


class NewsRepository:
    """CRUD operations on the ``news_articles`` table."""

    TABLE = "news_articles"

    def __init__(self, client: Client) -> None:
        self._client = client

    @staticmethod
    async def _execute_with_retry(db_query: Any) -> Any:
        """Execute a Supabase query with retry on transient connection errors."""
        for attempt in range(_MAX_RETRIES):
            try:
                return await asyncio.to_thread(db_query.execute)
            except (
                httpx.RemoteProtocolError,
                httpx.ReadError,
                ConnectionError,
            ) as exc:
                if attempt < _MAX_RETRIES - 1:
                    delay = _RETRY_DELAYS[attempt]
                    logger.warning(
                        "News DB query failed (attempt %d/%d): %s. Retrying in %.1fs...",
                        attempt + 1,
                        _MAX_RETRIES,
                        exc,
                        delay,
                    )
                    await asyncio.sleep(delay)
                else:
                    logger.error(
                        "News DB query failed after %d attempts: %s",
                        _MAX_RETRIES,
                        exc,
                    )
                    raise
        return None  # pragma: no cover

    async def list_news_articles(self, limit: int = 15) -> list[dict]:
        """Fetch latest news articles ordered by published_at desc."""
        try:
            db_query = (
                self._client.table(self.TABLE)
                .select("*")
                .order("published_at", desc=True)
                .limit(limit)
            )
            resp = await self._execute_with_retry(db_query)
            return resp.data or []
        except APIError as exc:
            logger.exception("Failed to query news_articles: %s", exc)
            raise

    async def insert_news_articles(self, articles: list[dict]) -> list[dict]:
        """Insert or update multiple news articles, returning the inserted rows."""
        if not articles:
            return []
        try:
            db_query = (
                self._client.table(self.TABLE)
                .upsert(articles, on_conflict="source,external_id")
            )
            resp = await self._execute_with_retry(db_query)
            return resp.data or []
        except APIError as exc:
            logger.exception("Failed to upsert news_articles: %s", exc)
            raise

    async def get_existing_external_ids(self, source: str, external_ids: Sequence[str]) -> set[str]:
        """Query existing external_ids for a source to prevent duplicates before calling ML endpoints."""
        if not external_ids:
            return set()
        try:
            ids_str = ",".join(f"\"{eid}\"" for eid in external_ids)
            db_query = (
                self._client.table(self.TABLE)
                .select("external_id")
                .eq("source", source)
                .filter("external_id", "in", f"({ids_str})")
            )
            resp = await self._execute_with_retry(db_query)
            return {row["external_id"] for row in (resp.data or [])}
        except Exception as exc:
            logger.warning("Failed to query existing external_ids: %s", exc)
            return set()

    async def count_articles(self) -> int:
        """Return the total count of articles in the table."""
        try:
            db_query = (
                self._client.table(self.TABLE)
                .select("id", count="exact")
                .limit(0)
            )
            resp = await self._execute_with_retry(db_query)
            return resp.count or 0
        except Exception as exc:
            logger.warning("Failed to count news_articles: %s", exc)
            return 0

    async def delete_oldest_beyond(self, max_count: int) -> int:
        """Delete the oldest articles so total count stays <= max_count. Returns deleted count."""
        total = await self.count_articles()
        if total <= max_count:
            return 0

        excess = total - max_count
        try:
            # Fetch IDs of the oldest excess rows
            db_query = (
                self._client.table(self.TABLE)
                .select("id")
                .order("published_at", desc=False)
                .limit(excess)
            )
            resp = await self._execute_with_retry(db_query)
            ids_to_delete = [row["id"] for row in (resp.data or [])]
            if not ids_to_delete:
                return 0

            # Delete them in batch
            delete_query = (
                self._client.table(self.TABLE)
                .delete()
                .in_("id", ids_to_delete)
            )
            del_resp = await self._execute_with_retry(delete_query)
            deleted = len(del_resp.data or []) if del_resp else 0
            logger.info(
                "Retention policy: deleted %d oldest articles (total was %d, max %d)",
                deleted,
                total,
                max_count,
            )
            return deleted
        except Exception as exc:
            logger.warning("Failed to enforce retention policy: %s", exc)
            return 0

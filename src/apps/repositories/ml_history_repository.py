"""Read-only Supabase access for sanitized ML result history."""

from __future__ import annotations

import asyncio
import logging
from base64 import urlsafe_b64decode, urlsafe_b64encode
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable, Mapping
from uuid import UUID

import httpx
from postgrest.exceptions import APIError
from supabase import Client

from src.apps.dependencies.supabase import get_supabase_client

logger = logging.getLogger(__name__)

# Retry configuration for transient connection errors
_MAX_RETRIES = 3
_RETRY_DELAYS = [0.5, 1.0, 2.0]

Clock = Callable[[], datetime]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass(frozen=True)
class MLHistoryQuery:
    """Safe query parameters shared by ML history repository reads."""

    filters: Mapping[str, Any] = field(default_factory=dict)
    visibility: str | None = None
    limit: int = 50
    cursor: str | None = None
    include_expired: bool = False


@dataclass(frozen=True)
class MLHistoryPage:
    """A page of sanitized ML history rows and an opaque cursor."""

    rows: list[dict[str, Any]]
    next_cursor: str | None


class MLHistoryRepository:
    """Read persisted ML history with explicit public and owner-private scope."""

    MODEL_RUNS = "ml_model_runs"
    FORECASTS = "ml_forecasts"
    SENTIMENT = "ml_sentiment_results"
    ANOMALIES = "ml_anomaly_events"

    def __init__(
        self,
        client: Client | None = None,
        *,
        table_rows: Mapping[str, list[dict[str, Any]]] | None = None,
        clock: Clock = _utc_now,
    ) -> None:
        self._client = client
        self._table_rows = table_rows
        self._clock = clock

    async def list_model_runs(
        self,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        return await self._list_rows(
            self.MODEL_RUNS,
            user_id=user_id,
            query=query,
        )

    async def list_forecasts(
        self,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        return await self._list_rows(
            self.FORECASTS,
            user_id=user_id,
            query=query,
        )

    async def list_sentiment(
        self,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        return await self._list_rows(
            self.SENTIMENT,
            user_id=user_id,
            query=query,
        )

    async def list_anomalies(
        self,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        return await self._list_rows(
            self.ANOMALIES,
            user_id=user_id,
            query=query,
        )

    async def _list_rows(
        self,
        table: str,
        *,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        rows = await self._fetch_rows(
            table,
            user_id=user_id,
            query=query,
        )
        return self._filter_sort_page_rows(
            rows,
            user_id=user_id,
            query=query,
        )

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
                        "DB query failed (attempt %d/%d): %s. Retrying in %.1fs...",
                        attempt + 1,
                        _MAX_RETRIES,
                        exc,
                        delay,
                    )
                    await asyncio.sleep(delay)
                else:
                    logger.error(
                        "DB query failed after %d attempts: %s",
                        _MAX_RETRIES,
                        exc,
                    )
                    raise
        return None  # pragma: no cover

    async def _fetch_rows(
        self,
        table: str,
        *,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> list[dict[str, Any]]:
        if self._table_rows is not None:
            return list(self._table_rows.get(table, []))

        client = self._client or get_supabase_client()
        try:
            db_query = client.table(table).select("*")
            db_query = self._apply_scope_query(
                db_query,
                user_id=user_id,
                visibility=query.visibility,
            )
            for key, value in query.filters.items():
                if value is not None:
                    db_query = db_query.eq(key, value)
            fetch_limit = min(max(query.limit + self._cursor_offset(query.cursor) + 1, 1), 500)
            db_query = (
                db_query.order("generated_at", desc=True)
                .order("id", desc=True)
                .limit(fetch_limit)
            )
            response = await self._execute_with_retry(db_query)
            return list(response.data or []) if response else []
        except APIError:
            logger.exception("Failed to list ML history table=%s user_id=%s", table, user_id)
            raise

    @staticmethod
    def _apply_scope_query(
        db_query: Any,
        *,
        user_id: UUID,
        visibility: str | None,
    ) -> Any:
        if visibility == "public_market":
            return db_query.eq("visibility", "public_market").is_("user_id", "null")
        if visibility == "user_private":
            return db_query.eq("visibility", "user_private").eq("user_id", str(user_id))
        return db_query.or_(
            "and(visibility.eq.public_market,user_id.is.null),"
            f"and(visibility.eq.user_private,user_id.eq.{user_id})"
        )

    def _filter_sort_page_rows(
        self,
        rows: list[dict[str, Any]],
        *,
        user_id: UUID,
        query: MLHistoryQuery,
    ) -> MLHistoryPage:
        filtered = [
            row
            for row in rows
            if self._row_visible_to_user(row, user_id, query.visibility)
            and self._row_matches_filters(row, query.filters)
            and (query.include_expired or not self._row_is_expired(row))
        ]
        filtered.sort(
            key=lambda row: (
                self._parse_datetime(row.get("generated_at")),
                str(row.get("id") or ""),
            ),
            reverse=True,
        )
        offset = self._cursor_offset(query.cursor)
        page = filtered[offset : offset + query.limit]
        next_cursor = None
        if offset + query.limit < len(filtered):
            next_cursor = self._encode_cursor(offset + query.limit)
        return MLHistoryPage(rows=page, next_cursor=next_cursor)

    @staticmethod
    def _row_visible_to_user(
        row: Mapping[str, Any],
        user_id: UUID,
        visibility_filter: str | None,
    ) -> bool:
        visibility = row.get("visibility")
        if visibility_filter is not None and visibility != visibility_filter:
            return False
        row_user_id = row.get("user_id")
        if visibility == "public_market":
            return row_user_id is None
        if visibility == "user_private":
            return str(row_user_id) == str(user_id)
        return False

    @staticmethod
    def _row_matches_filters(
        row: Mapping[str, Any],
        filters: Mapping[str, Any],
    ) -> bool:
        for key, value in filters.items():
            if value is None:
                continue
            if str(row.get(key)) != str(value):
                return False
        return True

    def _row_is_expired(self, row: Mapping[str, Any]) -> bool:
        expires_at = self._parse_optional_datetime(row.get("expires_at"))
        if expires_at is None:
            return False
        return expires_at <= self._clock()

    @staticmethod
    def _encode_cursor(offset: int) -> str:
        raw_cursor = f"offset:{offset}".encode()
        return urlsafe_b64encode(raw_cursor).decode().rstrip("=")

    @classmethod
    def _cursor_offset(cls, cursor: str | None) -> int:
        if not cursor:
            return 0
        raw_cursor = cursor
        try:
            padded = cursor + ("=" * (-len(cursor) % 4))
            raw_cursor = urlsafe_b64decode(padded.encode()).decode()
        except Exception:
            raw_cursor = cursor
        if raw_cursor.startswith("offset:"):
            value = raw_cursor.split(":", 1)[1]
        else:
            value = raw_cursor
        try:
            parsed = int(value)
        except ValueError:
            return 0
        return max(parsed, 0)

    @classmethod
    def _parse_datetime(cls, value: Any) -> datetime:
        return cls._parse_optional_datetime(value) or datetime.min.replace(
            tzinfo=timezone.utc
        )

    @staticmethod
    def _parse_optional_datetime(value: Any) -> datetime | None:
        if value is None:
            return None
        if isinstance(value, datetime):
            parsed = value
        else:
            try:
                parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
            except ValueError:
                return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed

"""Supabase access for RiskGuard psychology / emotion logs."""

from __future__ import annotations

import logging
from uuid import UUID

from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)


class PsychologyRepository:
    """Persistence wrapper for ``user_psychology_logs`` (see migration 008)."""

    TABLE = "user_psychology_logs"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def insert_log(
        self,
        user_id: UUID,
        *,
        emotion: str,
        flag: str | None = None,
        order_ids: list[str] | None = None,
        emotion_score: float | None = None,
        overridden: bool = False,
        notes: str | None = None,
    ) -> dict:
        """Insert one psychology log row and return the stored record."""
        payload = {
            "user_id": str(user_id),
            "emotion": emotion,
            "flag": flag,
            "order_ids": order_ids or [],
            "emotion_score": emotion_score,
            "overridden": overridden,
            "notes": notes,
        }
        try:
            query = self._client.table(self.TABLE).insert(payload)
            resp = await _execute(query)
            if resp is None or not resp.data:
                raise RuntimeError("Supabase returned no psychology-log row")
            return resp.data[0]
        except APIError:
            logger.exception("Failed to insert psychology log for user_id=%s", user_id)
            raise

    async def log_flag(
        self,
        user_id: UUID,
        flag: str | None,
        *,
        order_ids: list[str] | None = None,
        overridden: bool = False,
        emotion: str = "neutral",
        emotion_score: float | None = None,
    ) -> dict:
        """Convenience used by RiskGuardAgent to persist a flag event."""
        return await self.insert_log(
            user_id,
            emotion=emotion,
            flag=flag,
            order_ids=order_ids,
            emotion_score=emotion_score,
            overridden=overridden,
        )

    async def latest_emotion(self, user_id: UUID) -> str | None:
        """Return the most recent journal emotion for the user, or None."""
        try:
            query = (
                self._client.table(self.TABLE)
                .select("emotion, created_at")
                .eq("user_id", str(user_id))
                .order("created_at", desc=True)
                .limit(1)
            )
            resp = await _execute(query)
            rows = list(resp.data or []) if resp is not None else []
            return rows[0]["emotion"] if rows else None
        except APIError:
            logger.exception("Failed to read latest emotion for user_id=%s", user_id)
            raise

    async def list_flags(self, user_id: UUID, *, limit: int = 100) -> list[dict]:
        """Return recent flag rows (flag not null), newest first."""
        try:
            query = (
                self._client.table(self.TABLE)
                .select("flag, emotion, emotion_score, overridden, order_ids, created_at")
                .eq("user_id", str(user_id))
                .not_.is_("flag", "null")
                .order("created_at", desc=True)
                .limit(limit)
            )
            resp = await _execute(query)
            return list(resp.data or []) if resp is not None else []
        except APIError:
            logger.exception("Failed to list flags for user_id=%s", user_id)
            raise


async def _execute(query):
    """Run the blocking Supabase call off the event loop (mirrors OrderRepository)."""
    import asyncio

    return await asyncio.to_thread(query.execute)

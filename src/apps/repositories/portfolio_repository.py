"""Read-only Supabase access for dashboard portfolio snapshots."""

from __future__ import annotations

import logging
from uuid import UUID

from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)


class PortfolioRepository:
    """Owner-scoped reads from existing portfolio tables."""

    SNAPSHOTS = "portfolio_snapshots"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def list_snapshots(
        self,
        user_id: UUID,
        *,
        limit: int = 30,
    ) -> list[dict]:
        """Return latest current-user portfolio snapshots, newest first."""
        try:
            response = (
                self._client.table(self.SNAPSHOTS)
                .select("id,user_id,exchange,total_value_usd,payload,created_at")
                .eq("user_id", str(user_id))
                .order("created_at", desc=True)
                .limit(limit)
                .execute()
            )
            return list(response.data or []) if response else []
        except APIError:
            logger.exception(
                "Failed to list portfolio snapshots for user_id=%s",
                user_id,
            )
            raise

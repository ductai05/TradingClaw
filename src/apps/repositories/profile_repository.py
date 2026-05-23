"""Supabase access for ``user_profiles``."""

from __future__ import annotations

import logging
from uuid import UUID

from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)


class ProfileRepository:
    """CRUD operations on the ``user_profiles`` table."""

    TABLE = "user_profiles"

    def __init__(self, client: Client) -> None:
        self._client = client

    async def get_by_user_id(self, user_id: UUID) -> dict | None:
        try:
            resp = (
                self._client.table(self.TABLE)
                .select("*")
                .eq("user_id", str(user_id))
                .maybe_single()
                .execute()
            )

            if resp is None:
                logger.warning("Supabase returned None when fetching profile for user_id=%s", user_id)
                return None

            return resp.data

        except APIError as exc:
            logger.exception("Failed to fetch profile for user_id=%s: %s", user_id, exc)
            raise

    async def create(self, user_id: UUID, data: dict) -> dict:
        payload = {**data, "user_id": str(user_id)}

        try:
            resp = self._client.table(self.TABLE).insert(payload).execute()

            if resp is None or not resp.data:
                raise RuntimeError("Supabase returned no data after creating profile")

            return resp.data[0]

        except APIError as exc:
            logger.exception("Failed to create profile for user_id=%s: %s", user_id, exc)
            raise

    async def update(self, user_id: UUID, data: dict) -> dict | None:
        update_data = {k: v for k, v in data.items() if v is not None}

        if not update_data:
            return await self.get_by_user_id(user_id)

        try:
            resp = (
                self._client.table(self.TABLE)
                .update(update_data)
                .eq("user_id", str(user_id))
                .execute()
            )

            if resp is None or not resp.data:
                return None

            return resp.data[0]

        except APIError as exc:
            logger.exception("Failed to update profile for user_id=%s: %s", user_id, exc)
            raise

    async def delete(self, user_id: UUID) -> bool:
        try:
            resp = (
                self._client.table(self.TABLE)
                .delete()
                .eq("user_id", str(user_id))
                .execute()
            )

            if resp is None:
                return False

            return bool(resp.data)

        except APIError as exc:
            logger.exception("Failed to delete profile for user_id=%s: %s", user_id, exc)
            raise
"""Supabase access for sandbox order history, fills, and status events."""

from __future__ import annotations

import asyncio
import logging
from base64 import urlsafe_b64decode, urlsafe_b64encode
from uuid import UUID

from postgrest.exceptions import APIError
from supabase import Client

logger = logging.getLogger(__name__)


class OrderRepository:
    """Persistence wrapper for current-user sandbox order history."""

    ORDERS = "orders"
    FILLS = "order_fills"
    EVENTS = "order_status_events"

    def __init__(self, client: Client) -> None:
        self._client = client

    @staticmethod
    def _encode_cursor(row: dict) -> str | None:
        created_at = row.get("created_at")
        row_id = row.get("id")
        if not created_at or not row_id:
            return None
        raw_cursor = f"{created_at}|{row_id}".encode()
        return urlsafe_b64encode(raw_cursor).decode().rstrip("=")

    @staticmethod
    def _decode_cursor(cursor: str | None) -> tuple[str, str | None] | None:
        if not cursor:
            return None
        raw_cursor = cursor
        try:
            padded = cursor + ("=" * (-len(cursor) % 4))
            raw_cursor = urlsafe_b64decode(padded.encode()).decode()
        except Exception:
            raw_cursor = cursor
        if "|" not in raw_cursor:
            return raw_cursor, None
        created_at, row_id = raw_cursor.rsplit("|", 1)
        return created_at, row_id or None

    async def get_by_client_order_id(
        self,
        user_id: UUID,
        client_order_id: str,
    ) -> dict | None:
        try:
            query = (
                self._client.table(self.ORDERS)
                .select("*")
                .eq("user_id", str(user_id))
                .eq("idempotency_key", client_order_id)
                .maybe_single()
            )
            resp = await asyncio.to_thread(query.execute)
            if resp is None:
                return None
            return resp.data
        except APIError:
            logger.exception(
                "Failed to fetch order by client id for user_id=%s",
                user_id,
            )
            raise

    async def create_sandbox_order(
        self,
        *,
        user_id: UUID,
        credential_id: UUID | None,
        order_payload: dict,
        fills: list[dict],
        events: list[dict],
    ) -> dict:
        payload = {
            **order_payload,
            "user_id": str(user_id),
            "credential_id": str(credential_id) if credential_id else None,
        }
        try:
            query_order = self._client.table(self.ORDERS).insert(payload)
            resp = await asyncio.to_thread(query_order.execute)
            if resp is None or not resp.data:
                raise RuntimeError("Supabase returned no order row")
            order = resp.data[0]
            order_id = order["id"]

            if fills:
                fill_rows = [
                    {
                        **fill,
                        "order_id": order_id,
                        "user_id": str(user_id),
                    }
                    for fill in fills
                ]
                query_fills = self._client.table(self.FILLS).insert(fill_rows)
                await asyncio.to_thread(query_fills.execute)

            if events:
                event_rows = [
                    {
                        **event,
                        "order_id": order_id,
                        "user_id": str(user_id),
                    }
                    for event in events
                ]
                query_events = self._client.table(self.EVENTS).insert(event_rows)
                await asyncio.to_thread(query_events.execute)

            return await self.get_detail(user_id, UUID(str(order_id))) or order
        except APIError:
            logger.exception("Failed to create sandbox order for user_id=%s", user_id)
            raise

    async def list_orders(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        status: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
    ) -> tuple[list[dict], str | None]:
        try:
            query = (
                self._client.table(self.ORDERS)
                .select("*")
                .eq("user_id", str(user_id))
                .order("created_at", desc=True)
                .order("id", desc=True)
                .limit(limit + 1)
            )
            if symbol:
                query = query.eq("symbol", symbol)
            if status:
                query = query.eq("status", status)
            if cursor:
                decoded = self._decode_cursor(cursor)
                if decoded is not None:
                    cursor_created_at, cursor_id = decoded
                    if cursor_id:
                        query = query.or_(
                            "created_at.lt."
                            f"{cursor_created_at},"
                            "and(created_at.eq."
                            f"{cursor_created_at},id.lt.{cursor_id})"
                        )
                    else:
                        query = query.lt("created_at", cursor_created_at)

            resp = await asyncio.to_thread(query.execute)
            rows = list(resp.data or []) if resp is not None else []
            next_cursor = None
            if len(rows) > limit:
                next_cursor = self._encode_cursor(rows[limit - 1])
                rows = rows[:limit]
            if rows:
                await self._attach_fills(rows, user_id)
            return rows, next_cursor
        except APIError:
            logger.exception("Failed to list orders for user_id=%s", user_id)
            raise

    async def _attach_fills(self, rows: list[dict], user_id: UUID) -> None:
        order_ids = [str(row["id"]) for row in rows if row.get("id")]
        if not order_ids:
            return
        query = (
            self._client.table(self.FILLS)
            .select("*")
            .eq("user_id", str(user_id))
            .in_("order_id", order_ids)
            .order("filled_at", desc=False)
        )
        fills_resp = await asyncio.to_thread(query.execute)
        fills_by_order: dict[str, list[dict]] = {order_id: [] for order_id in order_ids}
        for fill in list(fills_resp.data or []) if fills_resp else []:
            order_id = str(fill.get("order_id") or "")
            if order_id in fills_by_order:
                fills_by_order[order_id].append(fill)
        for row in rows:
            row["fills"] = fills_by_order.get(str(row.get("id")), [])

    async def get_detail(self, user_id: UUID, order_id: UUID) -> dict | None:
        try:
            query_order = (
                self._client.table(self.ORDERS)
                .select("*")
                .eq("user_id", str(user_id))
                .eq("id", str(order_id))
                .maybe_single()
            )
            order_resp = await asyncio.to_thread(query_order.execute)
            if order_resp is None or order_resp.data is None:
                return None

            query_fills = (
                self._client.table(self.FILLS)
                .select("*")
                .eq("user_id", str(user_id))
                .eq("order_id", str(order_id))
                .order("filled_at", desc=False)
            )
            fills_resp = await asyncio.to_thread(query_fills.execute)

            query_events = (
                self._client.table(self.EVENTS)
                .select("*")
                .eq("user_id", str(user_id))
                .eq("order_id", str(order_id))
                .order("created_at", desc=False)
            )
            events_resp = await asyncio.to_thread(query_events.execute)

            return {
                **order_resp.data,
                "fills": list(fills_resp.data or []) if fills_resp else [],
                "events": list(events_resp.data or []) if events_resp else [],
            }
        except APIError:
            logger.exception(
                "Failed to read order detail for user_id=%s order_id=%s",
                user_id,
                order_id,
            )
            raise

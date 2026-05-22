from __future__ import annotations

from uuid import UUID

from app.repositories.smart_orders import SmartOrderEventRepository, SmartOrderRepository
from app.schemas.smart_orders import SmartOrderCreate, SmartOrderStatus, SmartOrderTick, SmartOrderType
from app.services.exceptions import ResourceNotFoundError


class SmartOrderService:
    def __init__(self, orders: SmartOrderRepository, events: SmartOrderEventRepository) -> None:
        self._orders = orders
        self._events = events

    def create_order(self, user_id: UUID, payload: SmartOrderCreate) -> dict:
        data = payload.model_dump(mode="json")
        data["user_id"] = str(user_id)
        data["status"] = SmartOrderStatus.active.value
        data["peak_price"] = payload.trigger_price
        return self._orders.create(data)

    def list_orders(self, user_id: UUID) -> list[dict]:
        return self._orders.list_by_user(str(user_id))

    def get_order(self, user_id: UUID, order_id: UUID) -> dict:
        row = self._orders.get_for_user(str(user_id), str(order_id))
        if not row:
            raise ResourceNotFoundError("Smart order not found.")
        return row

    def evaluate_tick(self, tick: SmartOrderTick) -> list[dict]:
        triggered: list[dict] = []
        for order in self._orders.list_active_by_symbol(tick.symbol):
            should_trigger = self._evaluate(order, tick.price)
            if order["order_type"] == SmartOrderType.trailing_stop.value:
                peak = max(float(order.get("peak_price") or tick.price), tick.price)
                if peak != order.get("peak_price"):
                    order = self._orders.update(order["id"], {"peak_price": peak})
            if should_trigger:
                updated = self._orders.update(order["id"], {"status": SmartOrderStatus.triggered.value})
                event = self._events.create(
                    {
                        "user_id": order["user_id"],
                        "smart_order_id": order["id"],
                        "event_type": "triggered",
                        "payload": {"price": tick.price, "order": updated},
                    }
                )
                triggered.append(event)
        return triggered

    def _evaluate(self, order: dict, price: float) -> bool:
        order_type = order["order_type"]
        side = order.get("side", "sell")
        trigger_price = order.get("trigger_price")
        if order_type == SmartOrderType.price_alert.value and trigger_price is not None:
            return price <= float(trigger_price) if side == "sell" else price >= float(trigger_price)
        if order_type == SmartOrderType.oco.value:
            stop_price = order.get("stop_price")
            limit_price = order.get("limit_price")
            return bool((stop_price and price <= float(stop_price)) or (limit_price and price >= float(limit_price)))
        if order_type == SmartOrderType.trailing_stop.value:
            peak = float(order.get("peak_price") or price)
            trail_percent = float(order.get("trail_percent") or 0)
            return trail_percent > 0 and price <= peak * (1 - trail_percent / 100)
        return False

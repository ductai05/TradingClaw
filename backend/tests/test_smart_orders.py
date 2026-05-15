from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

from app.repositories.smart_orders import SmartOrderEventRepository, SmartOrderRepository
from app.schemas.smart_orders import SmartOrderCreate, SmartOrderTick, SmartOrderType
from app.services.smart_orders import SmartOrderService


class InMemorySmartOrderRepository(SmartOrderRepository):
    def __init__(self) -> None:
        self.rows: dict[str, dict] = {}

    def create(self, payload: dict) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        row = {"id": str(uuid4()), "created_at": now, "updated_at": now, **payload}
        self.rows[row["id"]] = row
        return row

    def list_active_by_symbol(self, symbol: str) -> list[dict]:
        return [row for row in self.rows.values() if row["symbol"] == symbol and row["status"] == "active"]

    def update(self, order_id: str, payload: dict) -> dict:
        self.rows[order_id].update(payload)
        self.rows[order_id]["updated_at"] = datetime.now(timezone.utc).isoformat()
        return self.rows[order_id]


class InMemorySmartOrderEventRepository(SmartOrderEventRepository):
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def create(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.rows.append(row)
        return row


def test_trailing_stop_trigger_persists_peak_and_event() -> None:
    orders = InMemorySmartOrderRepository()
    events = InMemorySmartOrderEventRepository()
    service = SmartOrderService(orders, events)
    user_id = UUID("11111111-1111-1111-1111-111111111111")

    order = service.create_order(
        user_id,
        SmartOrderCreate(symbol="BTCUSDT", order_type=SmartOrderType.trailing_stop, trail_percent=10, trigger_price=100),
    )
    service.evaluate_tick(SmartOrderTick(symbol="BTCUSDT", price=120))
    triggered = service.evaluate_tick(SmartOrderTick(symbol="BTCUSDT", price=107))

    assert orders.rows[order["id"]]["peak_price"] == 120
    assert orders.rows[order["id"]]["status"] == "triggered"
    assert triggered[0]["event_type"] == "triggered"

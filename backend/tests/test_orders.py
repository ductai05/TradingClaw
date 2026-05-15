from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

from app.core.config import Settings
from app.repositories.credentials import ExchangeCredentialRepository
from app.repositories.orders import OrderRepository
from app.repositories.profiles import UserProfileRepository
from app.schemas.orders import ExecutionMode, OrderCreate
from app.services.orders import OrderService


class InMemoryOrderRepository(OrderRepository):
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def create(self, payload: dict) -> dict:
        row = {"id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat(), **payload}
        self.rows.append(row)
        return row

    def get_by_idempotency_key(self, user_id: str, key: str) -> dict | None:
        return next((row for row in self.rows if row["user_id"] == user_id and row["idempotency_key"] == key), None)


class FakeProfiles(UserProfileRepository):
    def __init__(self, state: dict) -> None:
        self.state = state

    def get_by_user_id(self, user_id: str) -> dict:
        return {"user_id": user_id, "user_state": self.state}


class FakeCredentials(ExchangeCredentialRepository):
    def __init__(self) -> None:
        pass

    def get_by_user_and_exchange(self, user_id: str, exchange_name: str) -> dict:
        return {"metadata": {"verified": True, "can_trade": True}}


def test_order_service_rejects_unmet_trigger_and_insufficient_balance() -> None:
    user_id = UUID("11111111-1111-1111-1111-111111111111")
    service = OrderService(
        InMemoryOrderRepository(),
        FakeProfiles({"balances": {"USDT": 10, "BTC": 0}}),
        FakeCredentials(),
        Settings(live_trading_enabled=True),
    )

    unmet = service.place_order(
        user_id,
        OrderCreate(symbol="BTCUSDT", side="buy", quantity=1, current_price=120, trigger_price=100, idempotency_key="unmet-123"),
    )
    insufficient = service.place_order(
        user_id,
        OrderCreate(symbol="BTCUSDT", side="buy", quantity=1, current_price=90, trigger_price=100, idempotency_key="balance-123"),
    )

    assert unmet["status"] == "rejected"
    assert unmet["failure_reason"] == "Order trigger condition is not met."
    assert insufficient["status"] == "rejected"
    assert insufficient["failure_reason"] == "Insufficient quote balance."


def test_live_order_requires_confirmation_and_is_idempotent() -> None:
    user_id = UUID("11111111-1111-1111-1111-111111111111")
    repository = InMemoryOrderRepository()
    service = OrderService(
        repository,
        FakeProfiles({"balances": {"USDT": 10000}}),
        FakeCredentials(),
        Settings(live_trading_enabled=True),
    )
    payload = OrderCreate(
        symbol="BTCUSDT",
        side="buy",
        quantity=1,
        current_price=100,
        mode=ExecutionMode.live,
        user_confirmed=True,
        idempotency_key="live-12345",
    )

    first = service.place_order(user_id, payload)
    second = service.place_order(user_id, payload)

    assert first["status"] == "accepted"
    assert second["id"] == first["id"]

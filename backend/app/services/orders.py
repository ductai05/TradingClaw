from __future__ import annotations

from uuid import UUID

from app.core.config import Settings
from app.repositories.credentials import ExchangeCredentialRepository
from app.repositories.orders import OrderRepository
from app.repositories.profiles import UserProfileRepository
from app.schemas.orders import ExecutionMode, OrderCreate


class OrderService:
    def __init__(
        self,
        repository: OrderRepository,
        profiles: UserProfileRepository,
        credentials: ExchangeCredentialRepository,
        settings: Settings,
    ) -> None:
        self._repository = repository
        self._profiles = profiles
        self._credentials = credentials
        self._settings = settings

    def place_order(self, user_id: UUID, payload: OrderCreate) -> dict:
        existing = self._repository.get_by_idempotency_key(str(user_id), payload.idempotency_key)
        if existing:
            return existing
        failure = self._safety_failure(user_id, payload)
        data = payload.model_dump(mode="json")
        data["user_id"] = str(user_id)
        if failure:
            data.update({"status": "rejected", "failure_reason": failure})
            return self._repository.create(data)
        exchange_order_id = f"paper-{payload.idempotency_key}"
        data.update({"status": "accepted", "exchange_order_id": exchange_order_id})
        return self._repository.create(data)

    def list_orders(self, user_id: UUID) -> list[dict]:
        return self._repository.list_by_user(str(user_id))

    def _safety_failure(self, user_id: UUID, payload: OrderCreate) -> str | None:
        profile = self._profiles.get_by_user_id(str(user_id)) or {}
        state = profile.get("user_state") or {}
        if state.get("trading_locked"):
            return "Trading is locked for this user."
        if state.get("psychology_flags"):
            return "Psychology risk flags block execution."
        if not self._trigger_condition_met(payload):
            return "Order trigger condition is not met."
        balance_failure = self._balance_failure(state, payload)
        if balance_failure:
            return balance_failure
        if payload.mode == ExecutionMode.live:
            if not self._settings.live_trading_enabled:
                return "Live trading is disabled."
            if not payload.user_confirmed:
                return "Live trading requires explicit user confirmation."
            credential = self._credentials.get_by_user_and_exchange(str(user_id), payload.exchange)
            metadata = (credential or {}).get("metadata") or {}
            if not credential or not metadata.get("verified") or not metadata.get("can_trade"):
                return "Live trading requires a verified trading credential."
        return None

    @staticmethod
    def _trigger_condition_met(payload: OrderCreate) -> bool:
        if payload.trigger_price is None or payload.current_price is None:
            return True
        if payload.side == "buy":
            return payload.current_price <= payload.trigger_price
        return payload.current_price >= payload.trigger_price

    @staticmethod
    def _balance_failure(state: dict, payload: OrderCreate) -> str | None:
        balances = state.get("balances") or {}
        if payload.side == "buy":
            quote_asset = str(payload.metadata.get("quote_asset") or "USDT")
            available = float(balances.get(quote_asset) or 0)
            required = payload.quantity * float(payload.price or payload.current_price or payload.trigger_price or 0)
            if required > 0 and available < required:
                return "Insufficient quote balance."
        else:
            base_asset = str(payload.metadata.get("base_asset") or payload.symbol.replace("USDT", ""))
            available = float(balances.get(base_asset) or 0)
            if available < payload.quantity:
                return "Insufficient base balance."
        return None

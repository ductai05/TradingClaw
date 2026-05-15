from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from app.external.interfaces import IExchangeClient
from app.repositories.portfolio import PortfolioRepository
from app.schemas.market_data import MarketDataProvider, MarketTicker


class PortfolioSyncService:
    def __init__(self, repository: PortfolioRepository, exchange_client: IExchangeClient) -> None:
        self._repository = repository
        self._exchange_client = exchange_client

    async def sync_balances(self, user_id: UUID, exchange: str) -> dict[str, Any]:
        account = await self._exchange_client.get_account_info()
        balances = []
        for item in account.get("balances", []):
            free = float(item.get("free") or 0)
            locked = float(item.get("locked") or 0)
            if free == 0 and locked == 0:
                continue
            balances.append(
                self._repository.save_balance(
                    {
                        "user_id": str(user_id),
                        "exchange": exchange,
                        "asset": item.get("asset"),
                        "free": free,
                        "locked": locked,
                        "payload": item,
                    }
                )
            )
        snapshot = self._repository.save_snapshot(
            {
                "user_id": str(user_id),
                "exchange": exchange,
                "payload": {"balances": balances},
            }
        )
        return {"balances": balances, "snapshot": snapshot}

    def save_market_ticker(self, ticker: MarketTicker) -> dict[str, Any]:
        return self._repository.save_market_snapshot(
            {
                "provider": ticker.provider.value,
                "asset_symbol": ticker.symbol,
                "price": ticker.price,
                "payload": ticker.model_dump(mode="json"),
            }
        )

    def cached_ticker(self, provider: MarketDataProvider, symbol: str) -> MarketTicker | None:
        row = self._repository.latest_market_snapshot(provider.value, symbol.strip().upper())
        if not row:
            return None
        payload = row.get("payload") or {}
        payload.setdefault("provider", provider.value)
        payload.setdefault("symbol", row["asset_symbol"])
        payload.setdefault("price", row.get("price"))
        payload.setdefault("fetched_at", row.get("created_at") or datetime.now(timezone.utc).isoformat())
        payload.setdefault("metadata", {})["cached"] = True
        return MarketTicker.model_validate(payload)

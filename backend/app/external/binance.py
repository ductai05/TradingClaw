from __future__ import annotations

from typing import Any

import hashlib
import hmac
import time
from urllib.parse import urlencode

import httpx


class BinanceClient:
    def __init__(
        self,
        base_url: str = "https://api.binance.com",
        timeout_seconds: float = 10.0,
        api_key: str | None = None,
        secret_key: str | None = None,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._api_key = api_key
        self._secret_key = secret_key

    @classmethod
    def from_credentials(cls, api_key: str, secret_key: str) -> "BinanceClient":
        return cls(api_key=api_key, secret_key=secret_key)

    async def _get(self, path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        async with httpx.AsyncClient(
            base_url=self._base_url,
            timeout=self._timeout_seconds,
            headers={"User-Agent": "TradingClaw/0.1"},
        ) as client:
            response = await client.get(path, params=params)
            response.raise_for_status()
            return response.json()

    async def get_exchange_info(self) -> dict[str, Any]:
        return await self._get("/api/v3/exchangeInfo")

    async def get_24hr_ticker(self, symbol: str) -> dict[str, Any]:
        return await self._get("/api/v3/ticker/24hr", {"symbol": symbol.upper()})

    async def get_klines(self, symbol: str, interval: str = "1m", limit: int = 100) -> list[Any]:
        return await self._get(
            "/api/v3/klines",
            {"symbol": symbol.upper(), "interval": interval, "limit": min(max(limit, 1), 1000)},
        )

    async def get_account_info(self) -> dict[str, Any]:
        return await self._signed_get("/api/v3/account")

    async def verify_key_permissions(self) -> dict[str, Any]:
        try:
            account = await self.get_account_info()
        except Exception:
            return {
                "verified": False,
                "can_read": False,
                "can_trade": False,
                "withdrawal_enabled": False,
                "message": "Binance key could not be verified.",
            }
        permissions = account.get("permissions") or []
        can_trade = bool(account.get("canTrade"))
        return {
            "verified": True,
            "can_read": True,
            "can_trade": can_trade,
            "withdrawal_enabled": False,
            "message": "Binance key verified.",
            "permissions": permissions,
        }

    async def _signed_get(self, path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        if not self._api_key or not self._secret_key:
            raise ValueError("Binance API credentials are required.")
        signed_params = dict(params or {})
        signed_params["timestamp"] = int(time.time() * 1000)
        query = urlencode(signed_params)
        signature = hmac.new(self._secret_key.encode(), query.encode(), hashlib.sha256).hexdigest()
        signed_params["signature"] = signature
        async with httpx.AsyncClient(
            base_url=self._base_url,
            timeout=self._timeout_seconds,
            headers={"User-Agent": "TradingClaw/0.1", "X-MBX-APIKEY": self._api_key},
        ) as client:
            response = await client.get(path, params=signed_params)
            response.raise_for_status()
            return response.json()

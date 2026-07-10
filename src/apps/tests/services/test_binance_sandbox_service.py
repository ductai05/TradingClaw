"""Service-layer tests for Binance sandbox behavior."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

import pytest
from pydantic import ValidationError

from src.apps.schemas.binance_sandbox import SandboxCredential, SandboxOrderRequest
from src.apps.services.binance_sandbox_service import (
    BinanceSandboxService,
    SandboxAccountNotConfigured,
    SandboxInsufficientFunds,
    SandboxUnsupportedSymbol,
)
from src.apps.tests.conftest import (
    FakeBinanceSandboxClient,
    FakeOrderRepository,
    USER_A_ID,
    _build_test_settings,
)


class FakeCredentialService:
    def __init__(self, credential: SandboxCredential | None) -> None:
        self.credential = credential

    async def get_decrypted_credential_for_service(
        self,
        user_id: UUID,
        exchange_name: str,
    ) -> SandboxCredential:
        if self.credential is None:
            from fastapi import HTTPException

            raise HTTPException(status_code=404, detail="Credential not found")
        return self.credential


class LowBalanceClient(FakeBinanceSandboxClient):
    async def get_account_balances(self) -> list[dict[str, str]]:
        return [{"asset": "USDT", "free": "1.00", "locked": "0"}]


def _credential() -> SandboxCredential:
    return SandboxCredential(
        user_id=USER_A_ID,
        exchange_name="binance_testnet",
        api_key="test-key",
        secret_key="test-secret",
    )


def _service(client=None, credential=None) -> BinanceSandboxService:
    fake_client = client or FakeBinanceSandboxClient()
    return BinanceSandboxService(
        settings=_build_test_settings(),
        credential_service=FakeCredentialService(credential or _credential()),
        client_factory=lambda api_key="", secret_key="": fake_client,
        order_repository=FakeOrderRepository(),
        clock=lambda: datetime(2026, 5, 29, tzinfo=timezone.utc),
    )


@pytest.mark.asyncio
async def test_get_candles_accepts_btcusdt_and_returns_chronological_candles():
    response = await _service().get_candles(
        symbol="btcusdt",
        interval="1h",
        limit=20,
    )
    assert response.symbol == "BTCUSDT"
    assert response.source == "binance_testnet"
    assert response.candles[0].open_time < response.candles[0].close_time


@pytest.mark.asyncio
async def test_get_candles_rejects_legacy_vnm_before_provider_call():
    client = FakeBinanceSandboxClient()
    with pytest.raises(ValidationError):
        await _service(client).get_candles(symbol="VNM", interval="1h", limit=20)
    assert client.kline_calls == 0


@pytest.mark.asyncio
async def test_get_candles_rejects_symbol_not_in_testnet_allow_list():
    with pytest.raises(SandboxUnsupportedSymbol):
        await _service().get_candles(symbol="ETHBTC", interval="1h", limit=20)


@pytest.mark.asyncio
async def test_get_candles_validates_interval_limit_and_date_range():
    with pytest.raises(ValidationError):
        await _service().get_candles(symbol="BTCUSDT", interval="bad", limit=20)
    with pytest.raises(ValidationError):
        await _service().get_candles(symbol="BTCUSDT", interval="1h", limit=0)
    with pytest.raises(ValidationError):
        await _service().get_candles(
            symbol="BTCUSDT",
            interval="1h",
            start_time=datetime(2026, 1, 2, tzinfo=timezone.utc),
            end_time=datetime(2026, 1, 1, tzinfo=timezone.utc),
            limit=20,
        )


@pytest.mark.asyncio
async def test_get_balances_requires_binance_testnet_credential():
    service = BinanceSandboxService(
        settings=_build_test_settings(),
        credential_service=FakeCredentialService(None),
        client_factory=lambda api_key="", secret_key="": FakeBinanceSandboxClient(),
    )
    with pytest.raises(SandboxAccountNotConfigured):
        await service.get_balances(USER_A_ID)


@pytest.mark.asyncio
async def test_get_balances_returns_sandbox_totals_without_zero_balances():
    response = await _service().get_balances(USER_A_ID)
    assets = {item.asset: item for item in response.balances}
    assert response.account_mode == "sandbox"
    assert assets["BTC"].total == "1.1"
    assert "ZERO" not in assets


def test_market_order_validation_rejects_limit_only_fields():
    with pytest.raises(ValidationError):
        SandboxOrderRequest(
            symbol="BTCUSDT",
            side="BUY",
            type="MARKET",
            quote_order_qty="25",
            price="50000",
        )


def test_limit_order_validation_requires_price_quantity_and_tif():
    with pytest.raises(ValidationError):
        SandboxOrderRequest(
            symbol="BTCUSDT",
            side="BUY",
            type="LIMIT",
            quantity="0.001",
            price="50000",
        )


def test_order_request_rejects_unsafe_extra_fields():
    with pytest.raises(ValidationError):
        SandboxOrderRequest(
            symbol="BTCUSDT",
            side="BUY",
            type="MARKET",
            quote_order_qty="25",
            leverage="10",
        )


@pytest.mark.asyncio
async def test_place_market_order_uses_virtual_funds_and_idempotency():
    client = FakeBinanceSandboxClient()
    service = _service(client)
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="BUY",
        type="MARKET",
        quote_order_qty="25.00",
        client_order_id="repeat-1",
    )
    first = await service.place_order(USER_A_ID, body)
    second = await service.place_order(USER_A_ID, body)
    assert first.client_order_id == "repeat-1"
    assert second == first
    assert len(client.created_orders) == 1


@pytest.mark.asyncio
async def test_create_sandbox_order_is_canonical_order_gateway():
    client = FakeBinanceSandboxClient()
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="SELL",
        type="MARKET",
        quantity="0.001",
        client_order_id="bot-trigger-1",
    )
    order = await _service(client).create_sandbox_order(USER_A_ID, body)
    assert order.client_order_id == "bot-trigger-1"
    assert order.source == "binance_testnet"
    assert client.created_orders[0]["side"] == "SELL"


@pytest.mark.asyncio
async def test_place_limit_order_maps_payload():
    client = FakeBinanceSandboxClient()
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="BUY",
        type="LIMIT",
        quantity="0.001",
        price="50000.00",
        time_in_force="GTC",
        client_order_id="limit-1",
    )
    order = await _service(client).place_order(USER_A_ID, body)
    assert order.source == "binance_testnet"
    assert client.created_orders[0]["timeInForce"] == "GTC"


@pytest.mark.asyncio
async def test_place_order_rejects_insufficient_virtual_funds():
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="BUY",
        type="MARKET",
        quote_order_qty="25.00",
        client_order_id="poor-1",
    )
    with pytest.raises(SandboxInsufficientFunds):
        await _service(LowBalanceClient()).place_order(USER_A_ID, body)


@pytest.mark.asyncio
async def test_live_trading_true_does_not_unlock_live_paths():
    service = BinanceSandboxService(
        settings=_build_test_settings(LIVE_TRADING_ENABLED=True),
        credential_service=FakeCredentialService(_credential()),
        client_factory=lambda api_key="", secret_key="": FakeBinanceSandboxClient(),
        order_repository=FakeOrderRepository(),
    )
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="BUY",
        type="MARKET",
        quote_order_qty="25.00",
        client_order_id="sandbox-only",
    )
    order = await service.place_order(USER_A_ID, body)
    assert order.source == "binance_testnet"


@pytest.mark.asyncio
async def test_get_candles_handles_provider_unavailable():
    from src.apps.external.binance_sandbox_client import BinanceSandboxProviderError
    from src.apps.services.binance_sandbox_service import SandboxProviderUnavailable

    class FailingClient(FakeBinanceSandboxClient):
        async def get_klines(self, **kwargs):
            raise BinanceSandboxProviderError("Binance Testnet unavailable")

        async def get_exchange_symbols(self):
            raise BinanceSandboxProviderError("Binance Testnet unavailable")

    service = _service(FailingClient())
    with pytest.raises(SandboxProviderUnavailable) as exc_info:
        await service.get_candles(symbol="BTCUSDT", interval="1h", limit=20)
    assert "Binance Testnet unavailable" in str(exc_info.value)


@pytest.mark.asyncio
async def test_place_order_rejects_insufficient_base_asset_for_sell():
    body = SandboxOrderRequest(
        symbol="BTCUSDT",
        side="SELL",
        type="MARKET",
        quantity="1.0",
        client_order_id="poor-sell-1",
    )
    class LowBaseBalanceClient(FakeBinanceSandboxClient):
        async def get_account_balances(self) -> list[dict[str, str]]:
            return [{"asset": "BTC", "free": "0.0001", "locked": "0"}]
            
    with pytest.raises(SandboxInsufficientFunds):
        await _service(LowBaseBalanceClient()).place_order(USER_A_ID, body)


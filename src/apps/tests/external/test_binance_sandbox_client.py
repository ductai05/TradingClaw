"""Offline tests for the Binance sandbox python-binance wrapper."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

from src.apps.external.binance_sandbox_client import (
    BinanceSandboxClient,
    BinanceSandboxConfigurationError,
)


class FakePythonBinanceClient:
    API_URL = "https://testnet.binance.vision/api"

    def __init__(self) -> None:
        self.orders: list[dict] = []

    def get_exchange_info(self):
        return {
            "symbols": [
                {"symbol": "BTCUSDT", "status": "TRADING"},
                {"symbol": "HALTEDUSDT", "status": "BREAK"},
            ]
        }

    def get_klines(self, **kwargs):
        assert kwargs["symbol"] == "BTCUSDT"
        return [
            [
                1760000000000,
                "50000.00",
                "51000.00",
                "49000.00",
                "50500.00",
                "12.5",
                1760003599999,
                "0",
                42,
                "0",
                "0",
                "0",
            ]
        ]

    def get_account(self):
        return {
            "balances": [
                {"asset": "USDT", "free": "1000", "locked": "0"},
                {"asset": "BTC", "free": "1", "locked": "0.1"},
            ]
        }

    def create_order(self, **payload):
        self.orders.append(payload)
        return {
            "orderId": 1,
            "clientOrderId": payload["newClientOrderId"],
            "symbol": payload["symbol"],
            "side": payload["side"],
            "type": payload["type"],
            "status": "NEW",
            "price": payload.get("price", "0"),
            "origQty": payload.get("quantity", "0"),
            "executedQty": "0",
            "cummulativeQuoteQty": "0",
            "transactTime": 1760000000000,
            "fills": [],
        }


def _client(fake: FakePythonBinanceClient | None = None) -> BinanceSandboxClient:
    instance = fake or FakePythonBinanceClient()
    return BinanceSandboxClient(
        api_key="key",
        secret_key="secret",
        client_factory=lambda api_key, secret_key, base_url: instance,
    )


@pytest.mark.asyncio
async def test_get_exchange_symbols_filters_trading_symbols():
    symbols = await _client().get_exchange_symbols()
    assert symbols == {"BTCUSDT"}


@pytest.mark.asyncio
async def test_get_klines_success():
    data = await _client().get_klines(symbol="BTCUSDT", interval="1h", limit=1)
    assert data[0][1] == "50000.00"


@pytest.mark.asyncio
async def test_get_account_balances_success():
    data = await _client().get_account_balances()
    assert data[0]["asset"] == "USDT"


@pytest.mark.asyncio
async def test_create_order_maps_payload_to_python_binance():
    fake = FakePythonBinanceClient()
    response = await _client(fake).create_order(
        symbol="BTCUSDT",
        side="BUY",
        type="LIMIT",
        quantity="0.001",
        price="50000.00",
        timeInForce="GTC",
        newClientOrderId="client-1",
    )
    assert response["clientOrderId"] == "client-1"
    assert fake.orders[0]["timeInForce"] == "GTC"


@pytest.mark.parametrize(
    "base_url",
    [
        "",
        "http://testnet.binance.vision",
        "https://api.binance.com",
        "https://stream.binance.com:9443",
        "https://not-testnet.example.com",
    ],
)
def test_non_testnet_base_urls_fail_before_client_creation(base_url):
    with pytest.raises(BinanceSandboxConfigurationError):
        BinanceSandboxClient(base_url=base_url, client_factory=lambda *args: object())


def test_post_init_client_url_guard_rejects_mainnet_resolution():
    class MainnetClient(FakePythonBinanceClient):
        API_URL = "https://api.binance.com/api"

    client = BinanceSandboxClient(
        client_factory=lambda api_key, secret_key, base_url: MainnetClient()
    )
    with pytest.raises(BinanceSandboxConfigurationError):
        client._build_client()


def test_post_init_client_url_guard_rejects_testnet_lookalike_host():
    class LookalikeClient(FakePythonBinanceClient):
        API_URL = "https://testnet.binance.vision.evil/api"

    client = BinanceSandboxClient(
        client_factory=lambda api_key, secret_key, base_url: LookalikeClient()
    )
    with pytest.raises(BinanceSandboxConfigurationError):
        client._build_client()


def test_only_sandbox_wrapper_imports_python_binance():
    paths = [
        path for path in Path("src/apps").rglob("*.py")
        if "tests" not in path.parts
    ]
    offenders = []
    pattern = re.compile(r"^\s*(from\s+binance(\.|\s+import)|import\s+binance(\s|\.))", re.M)
    for path in paths:
        text = path.read_text(encoding="utf-8")
        if pattern.search(text):
            offenders.append(path.as_posix())
    assert offenders == ["src/apps/external/binance_sandbox_client.py"]


def test_build_client_handles_initialization_exception():
    from unittest.mock import patch
    from src.apps.external.binance_sandbox_client import BinanceSandboxProviderError

    client = BinanceSandboxClient(
        api_key="key",
        secret_key="secret",
    )
    with patch("binance.client.Client", side_effect=Exception("Connection refused")):
        with pytest.raises(BinanceSandboxProviderError) as exc_info:
            client._build_client()
        assert "Binance Testnet unavailable" in str(exc_info.value)


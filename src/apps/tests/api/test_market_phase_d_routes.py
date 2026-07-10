"""Route tests for Phase D market backend contracts."""

from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient

from src.apps.api.routes.market_data import _get_service
from src.apps.external.registry import ConnectorRegistry
from src.apps.services.market_data_service import MarketDataService
from src.apps.tests.conftest import FakeExchangeClient


def _market_app(test_app):
    client = FakeExchangeClient()
    registry = ConnectorRegistry()
    registry.register(client.PROVIDER, client)
    registry.register("binance", client)
    service = MarketDataService(registry)
    test_app.dependency_overrides[_get_service] = lambda: service
    return test_app


@pytest.mark.asyncio
async def test_asset_summaries_include_trading_rules_and_funding_state(test_app):
    app = _market_app(test_app)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/v1/market-data/binance/asset-summaries?symbols=BTCUSDT&limit=5"
        )

    assert response.status_code == 200
    data = response.json()
    assert data["provider"] == "binance"
    assert data["assets"][0]["symbol"] == "BTCUSDT"
    assert data["assets"][0]["last_price"] == "50000.00"
    assert data["assets"][0]["trading_rules"]["supported_order_types"] == [
        "MARKET",
        "LIMIT",
    ]
    assert data["assets"][0]["funding"] == {
        "supported": False,
        "state": "unsupported",
        "rate": None,
        "next_funding_time": None,
        "source": None,
    }


@pytest.mark.asyncio
async def test_asset_summaries_filter_by_quote_asset(test_app):
    app = _market_app(test_app)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/v1/market-data/binance/asset-summaries?quote_asset=USDT"
        )

    assert response.status_code == 200
    assert {asset["quote_asset"] for asset in response.json()["assets"]} == {"USDT"}


@pytest.mark.asyncio
async def test_order_book_is_read_only_and_on_demand(test_app):
    app = _market_app(test_app)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/v1/market-data/binance/order-book/BTCUSDT?limit=20"
        )

    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "BTCUSDT"
    assert data["depth"] == 20
    assert data["source"] == "binance_testnet"
    assert data["bids"][0]["price"] == "49999.00"
    assert data["asks"][0]["quantity"] == "0.45"


@pytest.mark.asyncio
async def test_recent_trades_are_read_only_and_include_unknown_side(test_app):
    app = _market_app(test_app)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/v1/market-data/binance/trades/BTCUSDT?limit=10"
        )

    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "BTCUSDT"
    assert data["source"] == "binance_testnet"
    assert data["trades"][0]["side"] in {"buy", "sell", "unknown"}


@pytest.mark.asyncio
async def test_order_book_rejects_invalid_depth(test_app):
    app = _market_app(test_app)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/api/v1/market-data/binance/order-book/BTCUSDT?limit=7"
        )

    assert response.status_code == 422

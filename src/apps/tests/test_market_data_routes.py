"""Unit tests for market data REST routes — 7 tests via ASGI TestClient."""

from __future__ import annotations

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from src.apps.api.routes.market_data import _get_service
from src.apps.external.errors import NotSupported, ProviderNotFound, ProviderUnavailable, SymbolNotFound
from src.apps.services.market_data_service import MarketDataService
from src.apps.external.registry import ConnectorRegistry
from src.apps.tests.conftest import (
    FakeExchangeClient,
    FakeNotSupportedClient,
    FakeUnavailableClient,
    _build_test_settings,
)


# ── Helpers ──────────────────────────────────────────────────────────

def _build_app_with_fake(client_cls=FakeExchangeClient):
    """Create a test app with a fake service override."""
    from src.apps.main import create_app

    app = create_app()
    client = client_cls()
    reg = ConnectorRegistry()
    reg.register(client.PROVIDER, client)
    svc = MarketDataService(reg)

    app.dependency_overrides[_get_service] = lambda: svc
    return app


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_assets_200():
    app = _build_app_with_fake()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/assets")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    assert data[0]["provider"] == "fake"


@pytest.mark.asyncio
async def test_get_ticker_200():
    app = _build_app_with_fake()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/ticker/BTCUSDT")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "BTCUSDT"
    assert data["price"] == "50000.00"


@pytest.mark.asyncio
async def test_get_ohlcv_200():
    app = _build_app_with_fake()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/ohlcv/BTCUSDT?interval=1h&limit=10")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) >= 1
    assert data[0]["open"] == "49000.00"


@pytest.mark.asyncio
async def test_unknown_provider_404():
    app = _build_app_with_fake()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/nonexistent/ticker/BTC")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_not_supported_501():
    app = _build_app_with_fake(FakeNotSupportedClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake-partial/ohlcv/VNM")
    assert resp.status_code == 501


@pytest.mark.asyncio
async def test_symbol_not_found_404():
    """Simulate SymbolNotFound from connector."""
    from src.apps.schemas.market_data import Asset, Ticker, OHLCV

    class SymbolNotFoundClient:
        PROVIDER = "sym-fail"
        async def get_assets(self): return []
        async def get_ticker(self, symbol):
            raise SymbolNotFound(symbol=symbol, provider=self.PROVIDER)
        async def get_ohlcv(self, symbol, interval="1h", limit=24): return []

    app = _build_app_with_fake(SymbolNotFoundClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/sym-fail/ticker/NOSYMBOL")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_provider_unavailable_503():
    app = _build_app_with_fake(FakeUnavailableClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake-unavailable/ticker/BTC")
    assert resp.status_code == 503

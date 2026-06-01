"""Unit tests for market data REST routes via ASGI TestClient."""

from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient

from src.apps.api.routes.market_data import _get_service
from src.apps.external.errors import SymbolNotFound
from src.apps.services.market_data_service import MarketDataService
from src.apps.external.registry import ConnectorRegistry
from src.apps.tests.conftest import (
    FakeExchangeClient,
    FakeNotSupportedClient,
    FakeUnavailableClient,
)


# ── Helpers ──────────────────────────────────────────────────────────

def _build_app_with_fake(app, client_cls=FakeExchangeClient):
    """Create a test app with a fake service override."""
    client = client_cls()
    reg = ConnectorRegistry()
    reg.register(client.PROVIDER, client)
    svc = MarketDataService(reg)

    app.dependency_overrides[_get_service] = lambda: svc
    return app


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_assets_200(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/assets")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    assert data[0]["provider"] == "fake"


@pytest.mark.asyncio
async def test_get_ticker_200(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/ticker/BTCUSDT")
    assert resp.status_code == 200
    data = resp.json()
    assert data["symbol"] == "BTCUSDT"
    assert data["price"] == "50000.00"


@pytest.mark.asyncio
async def test_binance_ticker_uses_registered_client(test_app):
    client = FakeExchangeClient()
    reg = ConnectorRegistry()
    reg.register("binance", client)
    svc = MarketDataService(reg)
    test_app.dependency_overrides[_get_service] = lambda: svc
    transport = ASGITransport(app=test_app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/binance/ticker/BTCUSDT")
    assert resp.status_code == 200
    assert resp.json()["symbol"] == "BTCUSDT"


@pytest.mark.asyncio
async def test_get_ohlcv_200(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/ohlcv/BTCUSDT?interval=1h&limit=10")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) >= 1
    assert data[0]["open"] == "49000.00"


@pytest.mark.asyncio
async def test_market_data_public_without_jwt(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake/ticker/BTCUSDT")
    assert resp.status_code == 200


@pytest.mark.asyncio
@pytest.mark.parametrize("limit", [0, 1001])
async def test_ohlcv_limit_validation(test_app, limit):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get(f"/api/v1/market-data/fake/ohlcv/BTCUSDT?limit={limit}")
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_ohlcv_allows_connector_to_handle_interval(test_app):
    seen = {}

    class RecordingClient(FakeExchangeClient):
        PROVIDER = "recording"

        async def get_ohlcv(self, symbol, interval="1h", limit=24):
            seen["interval"] = interval
            return await super().get_ohlcv(symbol, interval=interval, limit=limit)

    app = _build_app_with_fake(test_app, RecordingClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/recording/ohlcv/BTCUSDT?interval=bad")
    assert resp.status_code == 200
    assert seen["interval"] == "bad"


@pytest.mark.asyncio
async def test_unknown_provider_404(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/nonexistent/ticker/BTC")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_not_supported_501(test_app):
    app = _build_app_with_fake(test_app, FakeNotSupportedClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake-partial/ohlcv/VNM")
    assert resp.status_code == 501


@pytest.mark.asyncio
async def test_symbol_not_found_404(test_app):
    """Simulate SymbolNotFound from connector."""
    class SymbolNotFoundClient:
        PROVIDER = "sym-fail"
        async def get_assets(self): return []
        async def get_ticker(self, symbol):
            raise SymbolNotFound(symbol=symbol, provider=self.PROVIDER)
        async def get_ohlcv(self, symbol, interval="1h", limit=24): return []

    app = _build_app_with_fake(test_app, SymbolNotFoundClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/sym-fail/ticker/NOSYMBOL")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_provider_unavailable_503(test_app):
    app = _build_app_with_fake(test_app, FakeUnavailableClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake-unavailable/ticker/BTC")
    assert resp.status_code == 503


@pytest.mark.asyncio
async def test_assets_provider_unavailable_503(test_app):
    app = _build_app_with_fake(test_app, FakeUnavailableClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/fake-unavailable/assets")
    assert resp.status_code == 503


@pytest.mark.asyncio
async def test_ohlcv_symbol_not_found_404(test_app):
    """Simulate SymbolNotFound from connector for ohlcv."""
    class SymbolNotFoundClient:
        PROVIDER = "sym-fail"
        async def get_assets(self): return []
        async def get_ticker(self, symbol):
            raise SymbolNotFound(symbol=symbol, provider=self.PROVIDER)
        async def get_ohlcv(self, symbol, interval="1h", limit=24):
            raise SymbolNotFound(symbol=symbol, provider=self.PROVIDER)

    app = _build_app_with_fake(test_app, SymbolNotFoundClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/sym-fail/ohlcv/NOSYMBOL")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_legacy_vndirect_paths_are_rejected_without_mock_response(test_app):
    app = _build_app_with_fake(test_app)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/vndirect/ticker/VNM")
    assert resp.status_code == 400
    data = resp.json()
    assert data["detail"]["code"] == "provider_not_supported"


@pytest.mark.asyncio
async def test_legacy_binance_ohlcv_uses_sandbox_service(test_app):
    app = test_app
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/binance/ohlcv/BTCUSDT?interval=1h&limit=5")
    assert resp.status_code == 200
    data = resp.json()
    assert data[0]["provider"] == "binance_testnet"


@pytest.mark.asyncio
async def test_migrated_legacy_paths_do_not_call_vndirect_client(test_app):
    class ExplodingRetiredClient(FakeExchangeClient):
        PROVIDER = "vndirect"

        async def get_ticker(self, symbol):
            raise AssertionError("Retired client must not be called")

    app = _build_app_with_fake(test_app, ExplodingRetiredClient)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        resp = await c.get("/api/v1/market-data/vndirect/ticker/VNM")
    assert resp.status_code == 400

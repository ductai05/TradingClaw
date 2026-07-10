"""Unit tests for MarketDataService — dispatching and error translation."""

from __future__ import annotations

import pytest

from src.apps.external.errors import NotSupported, ProviderNotFound, ProviderUnavailable
from src.apps.external.registry import ConnectorRegistry
from src.apps.services.market_data_service import MarketDataService
from src.apps.tests.conftest import (
    FakeExchangeClient,
    FakeNotSupportedClient,
    FakeUnavailableClient,
)
from src.apps.schemas.binance_sandbox import Candle, CandleResponse


def _build_service(*clients) -> MarketDataService:
    """Build a service with multiple fake clients registered."""
    reg = ConnectorRegistry()
    for c in clients:
        reg.register(c.PROVIDER, c)
    return MarketDataService(reg)


class FakeSandboxCandleService:
    async def get_candles(self, symbol: str, interval: str = "1h", limit: int = 24, **kwargs):
        from datetime import datetime, timezone

        candle = Candle(
            symbol=symbol,
            interval=interval,
            open_time=datetime(2026, 1, 1, tzinfo=timezone.utc),
            close_time=datetime(2026, 1, 1, 0, 59, 59, tzinfo=timezone.utc),
            open="49000.00",
            high="51000.00",
            low="48500.00",
            close="50000.00",
            volume="800.00",
            trade_count=10,
        )
        return CandleResponse(
            symbol=symbol,
            interval=interval,
            retrieved_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
            limit=limit,
            candles=[candle],
        )


class FakeSandboxUnavailableService:
    """Sandbox candle service that always reports the provider as unavailable."""

    async def get_candles(self, symbol: str, interval: str = "1h", limit: int = 24, **kwargs):
        from src.apps.services.binance_sandbox_service import SandboxProviderUnavailable

        raise SandboxProviderUnavailable("Binance Testnet unavailable")


class FakeBinanceRestClient(FakeExchangeClient):
    """Public REST fallback client registered under the 'binance' provider."""

    PROVIDER = "binance"


# ── Core dispatch tests ──────────────────────────────────────────────


@pytest.mark.asyncio
async def test_ohlcv_falls_back_to_rest_when_sandbox_unavailable():
    """If the sandbox provider is unavailable, OHLCV uses the public REST client."""
    reg = ConnectorRegistry()
    reg.register("binance", FakeBinanceRestClient())
    svc = MarketDataService(reg, binance_sandbox_service=FakeSandboxUnavailableService())

    candles = await svc.get_ohlcv("binance", "BTCUSDT", interval="1h", limit=24)

    assert candles, "expected fallback REST candles"
    assert candles[0].symbol == "BTCUSDT"


@pytest.mark.asyncio
async def test_ohlcv_prefers_sandbox_when_available():
    """When the sandbox provider works, OHLCV comes from it (no REST fallback)."""
    reg = ConnectorRegistry()
    svc = MarketDataService(reg, binance_sandbox_service=FakeSandboxCandleService())

    candles = await svc.get_ohlcv("binance", "BTCUSDT", interval="1h", limit=24)

    assert len(candles) == 1
    assert candles[0].close == "50000.00"

@pytest.mark.asyncio
async def test_dispatch_to_fake():
    """Service dispatches get_ticker to the correct provider."""
    svc = _build_service(FakeExchangeClient())
    ticker = await svc.get_ticker("fake", "BTCUSDT")
    assert ticker.provider == "fake"
    assert ticker.symbol == "BTCUSDT"


@pytest.mark.asyncio
async def test_provider_lookup_is_case_insensitive():
    svc = _build_service(FakeExchangeClient())
    ticker = await svc.get_ticker("FAKE", "BTCUSDT")
    assert ticker.provider == "fake"


@pytest.mark.asyncio
async def test_dispatch_to_second_provider():
    """Service dispatches to the correct provider when multiple are registered."""
    client_a = FakeExchangeClient()
    client_a.PROVIDER = "exchange-a"
    client_b = FakeExchangeClient()
    client_b.PROVIDER = "exchange-b"

    reg = ConnectorRegistry()
    reg.register("exchange-a", client_a)
    reg.register("exchange-b", client_b)
    svc = MarketDataService(reg)

    ticker = await svc.get_ticker("exchange-b", "ETHUSDT")
    assert ticker.symbol == "ETHUSDT"


@pytest.mark.asyncio
async def test_unknown_provider():
    """ProviderNotFound raised for unregistered provider."""
    svc = _build_service(FakeExchangeClient())
    with pytest.raises(ProviderNotFound):
        await svc.get_ticker("nonexistent", "BTC")


@pytest.mark.asyncio
async def test_not_supported_bubbles_up():
    """NotSupported from connector propagates through service."""
    svc = _build_service(FakeNotSupportedClient())
    with pytest.raises(NotSupported):
        await svc.get_ohlcv("fake-partial", "VNM")


@pytest.mark.asyncio
async def test_provider_unavailable():
    """ProviderUnavailable from connector propagates through service."""
    svc = _build_service(FakeUnavailableClient())
    with pytest.raises(ProviderUnavailable):
        await svc.get_ticker("fake-unavailable", "BTC")


# ── US3: Extensibility ──────────────────────────────────────────────

@pytest.mark.asyncio
async def test_new_provider_extensibility():
    """A new provider class works without modifying any existing code."""

    class CustomExchangeClient:
        PROVIDER = "test-exchange"
        async def get_assets(self): return []
        async def get_ticker(self, symbol):
            from datetime import datetime, timezone
            from src.apps.schemas.market_data import Ticker
            return Ticker(
                symbol=symbol, provider=self.PROVIDER, price="99",
                volume_24h="1", change_24h_pct="0", high_24h="100",
                low_24h="98", timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
            )
        async def get_ohlcv(self, symbol, interval="1h", limit=24): return []

    svc = _build_service(CustomExchangeClient())
    ticker = await svc.get_ticker("test-exchange", "TEST")
    assert ticker.price == "99"
    assert ticker.provider == "test-exchange"


# ── US4: Edge cases ─────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_ohlcv_with_custom_interval_and_limit():
    seen = {}

    class RecordingClient(FakeExchangeClient):
        PROVIDER = "recording"

        async def get_ohlcv(self, symbol, interval="1h", limit=24):
            seen["symbol"] = symbol
            seen["interval"] = interval
            seen["limit"] = limit
            return await super().get_ohlcv(symbol, interval=interval, limit=limit)

    svc = _build_service(RecordingClient())
    candles = await svc.get_ohlcv("recording", "BTC", interval="4h", limit=10)
    assert len(candles) >= 1  # fake returns 1 candle regardless
    assert seen == {"symbol": "BTC", "interval": "4h", "limit": 10}


@pytest.mark.asyncio
async def test_empty_assets_returns_empty_list():
    """Connector returning empty list works fine."""

    class EmptyClient(FakeExchangeClient):
        PROVIDER = "empty"
        async def get_assets(self): return []

    svc = _build_service(EmptyClient())
    assets = await svc.get_assets("empty")
    assert assets == []


@pytest.mark.asyncio
async def test_legacy_binance_ohlcv_delegates_to_sandbox_service():
    svc = MarketDataService(
        ConnectorRegistry(),
        binance_sandbox_service=FakeSandboxCandleService(),
    )
    candles = await svc.get_ohlcv("binance", "BTCUSDT", interval="1h", limit=5)
    assert len(candles) == 1
    assert candles[0].provider == "binance_testnet"


@pytest.mark.asyncio
async def test_unknown_provider_is_left_to_registry():
    svc = MarketDataService(ConnectorRegistry())
    with pytest.raises(ProviderNotFound):
        await svc.get_ohlcv("unknown-provider", "BTCUSDT", interval="1h", limit=5)

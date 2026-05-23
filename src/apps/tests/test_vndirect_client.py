"""Unit tests for VNDirectClient — all HTTP mocked via httpx.MockTransport."""

from __future__ import annotations

import httpx
import pytest
import pytest_asyncio

from src.apps.external.vndirect_client import VNDirectClient
from src.apps.external.errors import NotSupported, SymbolNotFound


# ── Fixtures ─────────────────────────────────────────────────────────

STOCK_PRICES_RESPONSE = {
    "data": [
        {"code": "VNM", "date": "2026-05-23", "close": 85000, "high": 86000, "low": 84000, "nmVolume": 1500000, "pctChange": 1.2},
        {"code": "FPT", "date": "2026-05-23", "close": 120000, "high": 121000, "low": 119000, "nmVolume": 900000, "pctChange": 0.5},
    ],
    "totalElements": 2,
}

SINGLE_STOCK_RESPONSE = {
    "data": [
        {"code": "VNM", "date": "2026-05-23", "close": 85000, "high": 86000, "low": 84000, "nmVolume": 1500000, "pctChange": 1.2, "basicPrice": 84000},
    ],
    "totalElements": 1,
}


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_assets():
    """Parse stock_prices response into list[Asset]."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json=STOCK_PRICES_RESPONSE)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = VNDirectClient(http, "https://fake")
        assets = await client.get_assets()

    assert len(assets) == 2
    assert assets[0].symbol == "VNM"  # sorted by insertion, but we check presence
    symbols = {a.symbol for a in assets}
    assert "VNM" in symbols
    assert "FPT" in symbols
    assert all(a.provider == "vndirect" for a in assets)
    assert all(a.quote_asset == "VND" for a in assets)


@pytest.mark.asyncio
async def test_get_ticker():
    """Parse single stock data into Ticker."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json=SINGLE_STOCK_RESPONSE)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = VNDirectClient(http, "https://fake")
        ticker = await client.get_ticker("VNM")

    assert ticker.symbol == "VNM"
    assert ticker.price == "85000"
    assert ticker.provider == "vndirect"


@pytest.mark.asyncio
async def test_get_ticker_unknown_symbol():
    """Empty data → SymbolNotFound."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json={"data": [], "totalElements": 0})

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = VNDirectClient(http, "https://fake")
        with pytest.raises(SymbolNotFound) as exc_info:
            await client.get_ticker("NONEXIST")

    assert exc_info.value.provider == "vndirect"


@pytest.mark.asyncio
async def test_get_ohlcv_not_supported():
    """OHLCV raises NotSupported."""
    async with httpx.AsyncClient() as http:
        client = VNDirectClient(http, "https://fake")
        with pytest.raises(NotSupported) as exc_info:
            await client.get_ohlcv("VNM")

    assert exc_info.value.provider == "vndirect"
    assert exc_info.value.operation == "OHLCV"

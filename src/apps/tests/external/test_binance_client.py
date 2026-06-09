"""Unit tests for BinanceClient — all HTTP mocked via httpx.MockTransport."""

from __future__ import annotations


import httpx
import pytest

from src.apps.external.binance_client import BinanceClient
from src.apps.external.errors import ProviderUnavailable, SymbolNotFound


# ── Helpers ──────────────────────────────────────────────────────────

def _make_transport(handler):
    """Build an httpx.MockTransport from a sync handler(request)->response."""
    return httpx.MockTransport(handler)


EXCHANGE_INFO_RESPONSE = {
    "symbols": [
        {
            "symbol": "BTCUSDT",
            "baseAsset": "BTC",
            "quoteAsset": "USDT",
            "status": "TRADING",
            "baseAssetPrecision": 8,
            "quotePrecision": 8,
            "orderTypes": ["MARKET", "LIMIT", "STOP_LOSS"],
            "filters": [
                {"filterType": "LOT_SIZE", "minQty": "0.000001", "stepSize": "0.000001"},
                {"filterType": "PRICE_FILTER", "tickSize": "0.01"},
                {"filterType": "MIN_NOTIONAL", "minNotional": "5"},
            ],
        },
        {"symbol": "ETHUSDT", "baseAsset": "ETH", "quoteAsset": "USDT", "status": "TRADING"},
        {"symbol": "OLDPAIR", "baseAsset": "OLD", "quoteAsset": "USDT", "status": "BREAK"},
    ]
}

TICKER_24HR_RESPONSE = {
    "symbol": "BTCUSDT",
    "lastPrice": "67890.12",
    "volume": "12345.67",
    "priceChangePercent": "2.45",
    "highPrice": "68000.00",
    "lowPrice": "66000.00",
    "closeTime": 1716422400000,  # 2024-05-23 00:00:00 UTC
}

KLINES_RESPONSE = [
    [1716422400000, "67000.00", "68000.00", "66500.00", "67500.00", "1000.00", 1716426000000, "0", 0, "0", "0", "0"],
    [1716426000000, "67500.00", "68500.00", "67000.00", "68000.00", "1200.00", 1716429600000, "0", 0, "0", "0", "0"],
]

TICKER_LIST_RESPONSE = [
    {
        "symbol": "BTCUSDT",
        "lastPrice": "67890.12",
        "volume": "12345.67",
        "priceChangePercent": "2.45",
    },
    {
        "symbol": "ETHUSDT",
        "lastPrice": "3200.00",
        "volume": "123.45",
        "priceChangePercent": "-1.00",
    },
]

ORDER_BOOK_RESPONSE = {
    "lastUpdateId": 123,
    "bids": [["67890.10", "0.5"]],
    "asks": [["67890.20", "0.4"]],
}

TRADES_RESPONSE = [
    {"id": 99, "price": "67890.12", "qty": "0.01", "time": 1716422400000}
]


# ── Tests ────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_assets():
    """Parse exchangeInfo and return only TRADING symbols."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json=EXCHANGE_INFO_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        assets = await client.get_assets()

    assert len(assets) == 2  # BREAK pair excluded
    assert assets[0].symbol == "BTCUSDT"
    assert assets[0].base_asset == "BTC"
    assert assets[0].provider == "binance"


@pytest.mark.asyncio
async def test_get_ticker():
    """Parse 24hr ticker into a normalized Ticker model."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json=TICKER_24HR_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        ticker = await client.get_ticker("BTCUSDT")

    assert ticker.symbol == "BTCUSDT"
    assert ticker.price == "67890.12"
    assert ticker.volume_24h == "12345.67"
    assert ticker.provider == "binance"


@pytest.mark.asyncio
async def test_get_ticker_unknown_symbol():
    """Binance 400 → SymbolNotFound."""

    def handler(request: httpx.Request):
        return httpx.Response(400, json={"code": -1121, "msg": "Invalid symbol."})

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        with pytest.raises(SymbolNotFound) as exc_info:
            await client.get_ticker("NOSYMBOL")

    assert exc_info.value.provider == "binance"


@pytest.mark.asyncio
async def test_get_ohlcv():
    """Parse klines into list[OHLCV]."""

    def handler(request: httpx.Request):
        return httpx.Response(200, json=KLINES_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        candles = await client.get_ohlcv("BTCUSDT", interval="1h", limit=2)

    assert len(candles) == 2
    assert candles[0].open == "67000.00"
    assert candles[1].close == "68000.00"
    assert candles[0].provider == "binance"


@pytest.mark.asyncio
async def test_get_ohlcv_passes_interval_and_limit():
    seen = {}

    def handler(request: httpx.Request):
        seen["params"] = dict(request.url.params)
        return httpx.Response(200, json=KLINES_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        await client.get_ohlcv("BTCUSDT", interval="15m", limit=12)

    assert seen["params"] == {
        "symbol": "BTCUSDT",
        "interval": "15m",
        "limit": "12",
    }


@pytest.mark.asyncio
async def test_get_asset_summaries_includes_rules_and_unsupported_funding():
    def handler(request: httpx.Request):
        if request.url.path.endswith("/exchangeInfo"):
            return httpx.Response(200, json=EXCHANGE_INFO_RESPONSE)
        if request.url.path.endswith("/ticker/24hr"):
            return httpx.Response(200, json=TICKER_LIST_RESPONSE)
        return httpx.Response(404)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://testnet.binance.vision")
        result = await client.get_asset_summaries(symbols=["BTCUSDT"], limit=5)

    assert result.source == "binance_testnet"
    assert len(result.assets) == 1
    asset = result.assets[0]
    assert asset.symbol == "BTCUSDT"
    assert asset.last_price == "67890.12"
    assert asset.trading_rules.min_notional == "5"
    assert asset.trading_rules.supported_order_types == ["MARKET", "LIMIT"]
    assert asset.funding.supported is False
    assert asset.funding.state == "unsupported"
    assert asset.funding.rate is None


@pytest.mark.asyncio
async def test_get_order_book_uses_configured_source_label():
    def handler(request: httpx.Request):
        assert request.url.params["symbol"] == "BTCUSDT"
        assert request.url.params["limit"] == "20"
        return httpx.Response(200, json=ORDER_BOOK_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://api.binance.com")
        result = await client.get_order_book("btcusdt", limit=20)

    assert result.provider == "binance"
    assert result.source == "binance"
    assert result.bids[0].price == "67890.10"
    assert result.asks[0].quantity == "0.4"


@pytest.mark.asyncio
async def test_get_recent_trades_returns_unknown_side():
    def handler(request: httpx.Request):
        assert request.url.params["symbol"] == "BTCUSDT"
        assert request.url.params["limit"] == "10"
        return httpx.Response(200, json=TRADES_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://testnet.binance.vision")
        result = await client.get_recent_trades("btcusdt", limit=10)

    assert result.source == "binance_testnet"
    assert result.trades[0].trade_id == "99"
    assert result.trades[0].side == "unknown"


@pytest.mark.asyncio
async def test_retry_on_server_error(monkeypatch):
    """500 on first attempt → retry → success on second attempt."""
    import src.apps.external.binance_client as mod

    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0)  # no real delay in tests

    call_count = 0

    def handler(request: httpx.Request):
        nonlocal call_count
        call_count += 1
        if call_count == 1:
            return httpx.Response(500, text="Internal Server Error")
        return httpx.Response(200, json=TICKER_24HR_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        ticker = await client.get_ticker("BTCUSDT")

    assert call_count == 2
    assert ticker.price == "67890.12"


@pytest.mark.asyncio
@pytest.mark.parametrize("status_code", [429, 500, 502, 503])
async def test_retry_on_temporary_statuses(status_code, monkeypatch):
    import src.apps.external.binance_client as mod

    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0)
    call_count = 0

    def handler(request: httpx.Request):
        nonlocal call_count
        call_count += 1
        if call_count == 1:
            return httpx.Response(status_code, text="temporary")
        return httpx.Response(200, json=TICKER_24HR_RESPONSE)

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        ticker = await client.get_ticker("BTCUSDT")

    assert call_count == 2
    assert ticker.symbol == "BTCUSDT"


@pytest.mark.asyncio
async def test_provider_unavailable_after_retries(monkeypatch):
    """500 on all 4 attempts (1 + 3 retries) → ProviderUnavailable."""
    import src.apps.external.binance_client as mod

    monkeypatch.setattr(mod, "_BACKOFF_BASE", 0)

    def handler(request: httpx.Request):
        return httpx.Response(500, text="fail")

    transport = _make_transport(handler)
    async with httpx.AsyncClient(transport=transport) as http:
        client = BinanceClient(http, "https://fake")
        with pytest.raises(ProviderUnavailable) as exc_info:
            await client.get_ticker("BTCUSDT")

    assert exc_info.value.provider == "binance"

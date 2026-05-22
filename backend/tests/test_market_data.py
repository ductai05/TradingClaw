from __future__ import annotations

import asyncio

from app.schemas.market_data import MarketDataProvider
from app.services.market_data import MarketDataService


class FakeBinanceClient:
    async def get_exchange_info(self) -> dict:
        return {
            "symbols": [
                {
                    "symbol": "BTCUSDT",
                    "baseAsset": "BTC",
                    "quoteAsset": "USDT",
                    "status": "TRADING",
                    "permissions": ["SPOT"],
                }
            ]
        }

    async def get_24hr_ticker(self, symbol: str) -> dict:
        return {
            "symbol": symbol,
            "lastPrice": "60000.5",
            "openPrice": "59000",
            "highPrice": "61000",
            "lowPrice": "58000",
            "volume": "12.3",
            "priceChangePercent": "2.5",
        }


class FakeVNDirectClient:
    async def get_stocks(self, query: str | None = None, limit: int = 50) -> dict:
        return {
            "data": [
                {
                    "code": "VNM",
                    "companyName": "Vinamilk",
                    "floor": "HOSE",
                    "industryName": "Food",
                    "status": "listed",
                }
            ]
        }

    async def get_latest_price(self, symbol: str) -> dict:
        return {
            "data": [
                {
                    "code": symbol,
                    "close": 70000,
                    "open": 69000,
                    "high": 71000,
                    "low": 68000,
                    "nmVolume": 1000,
                    "pctChange": 1.25,
                    "date": "2026-05-15",
                }
            ]
        }


def test_market_data_service_normalizes_provider_payloads() -> None:
    service = MarketDataService(FakeBinanceClient(), FakeVNDirectClient())

    assets = asyncio.run(service.list_assets(MarketDataProvider.binance, "btc", 10))
    ticker = asyncio.run(service.get_ticker(MarketDataProvider.vndirect, "vnm"))

    assert assets[0].symbol == "BTCUSDT"
    assert assets[0].base_asset == "BTC"
    assert ticker.symbol == "VNM"
    assert ticker.price == 70000
    assert ticker.currency == "VND"

"""Integration tests for real API connections to external providers.
"""

from __future__ import annotations

import os

import httpx
import pytest

from src.apps.external.binance_client import BinanceClient
from src.apps.external.vndirect_client import VNDirectClient

# Real provider checks are opt-in so the default suite is deterministic and
# cannot reach live exchanges during sandbox feature validation.
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        os.getenv("RUN_EXTERNAL_INTEGRATION_TESTS") != "1",
        reason="set RUN_EXTERNAL_INTEGRATION_TESTS=1 to call real providers",
    ),
]


@pytest.mark.asyncio
async def test_binance_real_connection():
    """Verify BinanceClient can fetch and parse a real ticker from Binance API."""
    async with httpx.AsyncClient() as http:
        client = BinanceClient(http, "https://api.binance.com")
        
        ticker = await client.get_ticker("BTCUSDT")
        
        # We only verify structural correctness, as prices are dynamic
        assert ticker.symbol == "BTCUSDT"
        assert ticker.provider == "binance"
        assert float(ticker.price) > 0
        assert ticker.timestamp is not None


@pytest.mark.asyncio
async def test_vndirect_real_connection():
    """Verify VNDirectClient can fetch and parse a real ticker from VNDirect API."""
    async with httpx.AsyncClient() as http:
        client = VNDirectClient(http, "https://finfo-api.vndirect.com.vn")
        
        # Test getting ticker for Vinamilk (VNM)
        ticker = await client.get_ticker("VNM")
        
        # Verify structural correctness
        assert ticker.symbol == "VNM"
        assert ticker.provider == "vndirect"
        assert float(ticker.price) > 0
        assert ticker.timestamp is not None

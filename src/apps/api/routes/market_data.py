"""Market data REST endpoints (Phase 2).

Three public endpoints — no authentication required.
Route handlers catch connector exceptions and return proper HTTP status codes.
"""

from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from starlette.responses import JSONResponse

from src.apps.external.errors import (
    NotSupported,
    ProviderNotFound,
    ProviderUnavailable,
    SymbolNotFound,
)
from src.apps.schemas.market_data import Asset, OHLCV, Ticker
from src.apps.services.market_data_service import MarketDataService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/market-data", tags=["Market Data"])


# ── Dependency ───────────────────────────────────────────────────────

def _get_service(request: Request) -> MarketDataService:
    """Resolve MarketDataService from app state."""
    return request.app.state.market_data_service


def _retired_provider_response(provider: str, operation: str) -> JSONResponse:
    return JSONResponse(
        status_code=410,
        content={
            "code": "provider_retired",
            "message": (
                f"{provider} {operation} is retired for the Binance Testnet "
                "sandbox migration"
            ),
            "provider": provider,
            "replacement": "/api/v1/candles",
            "source": "binance_testnet",
        },
    )


# ── Endpoints ────────────────────────────────────────────────────────

@router.get("/{provider}/assets", response_model=list[Asset])
async def get_assets(
    provider: str,
    service: MarketDataService = Depends(_get_service),
):
    """Return a list of tradable assets from *provider*."""
    if provider.lower() in {"binance", "vndirect"}:
        return _retired_provider_response(provider.lower(), "assets")
    try:
        return await service.get_assets(provider)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.get("/{provider}/ticker/{symbol}", response_model=Ticker)
async def get_ticker(
    provider: str,
    symbol: str,
    service: MarketDataService = Depends(_get_service),
):
    """Return a real-time ticker snapshot for *symbol* on *provider*."""
    if provider.lower() in {"binance", "vndirect"}:
        return _retired_provider_response(provider.lower(), "ticker")
    try:
        return await service.get_ticker(provider, symbol)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except SymbolNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.get("/{provider}/ohlcv/{symbol}", response_model=list[OHLCV])
async def get_ohlcv(
    provider: str,
    symbol: str,
    interval: Annotated[str, Query(description="Kline interval, e.g. 1h")] = "1h",
    limit: Annotated[int, Query(ge=1, le=1000, description="Max candles")] = 24,
    service: MarketDataService = Depends(_get_service),
):
    """Return OHLCV candlestick data for *symbol* on *provider*."""
    if provider.lower() == "vndirect":
        return _retired_provider_response("vndirect", "ohlcv")
    try:
        return await service.get_ohlcv(provider, symbol, interval=interval, limit=limit)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except SymbolNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))

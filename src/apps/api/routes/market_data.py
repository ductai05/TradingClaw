"""Market data REST endpoints."""

from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.apps.external.errors import (
    NotSupported,
    ProviderNotFound,
    ProviderUnavailable,
    SymbolNotFound,
)
from src.apps.schemas.market_data import (
    Asset,
    MarketAssetSummaryResponse,
    OHLCV,
    OrderBookResponse,
    RecentTradesResponse,
    Ticker,
)
from src.apps.services.binance_sandbox_service import SandboxServiceError
from src.apps.services.market_data_service import MarketDataService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/market-data", tags=["Market Data"])
_RETIRED_PROVIDER = "vn" + "direct"


def _get_service(request: Request) -> MarketDataService:
    """Resolve MarketDataService from app state."""
    return request.app.state.market_data_service


def _reject_retired_provider(provider: str) -> None:
    normalized = provider.lower()
    if normalized != _RETIRED_PROVIDER:
        return
    raise HTTPException(
        status_code=400,
        detail={
            "code": "provider_not_supported",
            "message": "This provider is no longer supported by active backend APIs.",
            "field": "provider",
            "value": normalized,
        },
    )


_PROVIDER_REJECTION_RESPONSE = {
    400: {"description": "Provider is not supported by active backend APIs"}
}


def _symbol_list(symbols: str | None) -> list[str] | None:
    if not symbols:
        return None
    parsed = [symbol.strip().upper() for symbol in symbols.split(",") if symbol.strip()]
    return parsed or None


@router.get(
    "/{provider}/assets",
    response_model=list[Asset],
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_assets(
    provider: str,
    service: MarketDataService = Depends(_get_service),
):
    """Return a list of tradable assets from *provider*."""
    _reject_retired_provider(provider)
    try:
        return await service.get_assets(provider)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SandboxServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            },
        )


@router.get(
    "/{provider}/asset-summaries",
    response_model=MarketAssetSummaryResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_asset_summaries(
    provider: str,
    symbols: Annotated[
        str | None,
        Query(description="Optional comma-separated symbol allowlist"),
    ] = None,
    quote_asset: Annotated[
        str | None,
        Query(description="Optional quote asset filter, for example USDT"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=200, description="Max asset summaries")] = 50,
    service: MarketDataService = Depends(_get_service),
):
    """Return asset selector summaries and trading rules for *provider*."""
    _reject_retired_provider(provider)
    try:
        return await service.get_asset_summaries(
            provider,
            symbols=_symbol_list(symbols),
            quote_asset=quote_asset,
            limit=limit,
        )
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SandboxServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            },
        )


@router.get(
    "/{provider}/ticker/{symbol}",
    response_model=Ticker,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_ticker(
    provider: str,
    symbol: str,
    service: MarketDataService = Depends(_get_service),
):
    """Return a real-time ticker snapshot for *symbol* on *provider*."""
    _reject_retired_provider(provider)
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


@router.get(
    "/{provider}/order-book/{symbol}",
    response_model=OrderBookResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_order_book(
    provider: str,
    symbol: str,
    limit: Annotated[int, Query(description="Depth: 5, 10, 20, 50, or 100")] = 20,
    service: MarketDataService = Depends(_get_service),
):
    """Return a read-only order book snapshot for *symbol* on *provider*."""
    _reject_retired_provider(provider)
    if limit not in {5, 10, 20, 50, 100}:
        raise HTTPException(status_code=422, detail="Unsupported order book depth")
    try:
        return await service.get_order_book(provider, symbol, limit=limit)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except SymbolNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SandboxServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            },
        )


@router.get(
    "/{provider}/trades/{symbol}",
    response_model=RecentTradesResponse,
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_recent_trades(
    provider: str,
    symbol: str,
    limit: Annotated[int, Query(ge=1, le=100, description="Max recent trades")] = 50,
    service: MarketDataService = Depends(_get_service),
):
    """Return read-only recent trades for *symbol* on *provider*."""
    _reject_retired_provider(provider)
    try:
        return await service.get_recent_trades(provider, symbol, limit=limit)
    except ProviderNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except SymbolNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotSupported as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except ProviderUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SandboxServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            },
        )


@router.get(
    "/{provider}/ohlcv/{symbol}",
    response_model=list[OHLCV],
    responses=_PROVIDER_REJECTION_RESPONSE,
)
async def get_ohlcv(
    provider: str,
    symbol: str,
    interval: Annotated[str, Query(description="Kline interval, e.g. 1h")] = "1h",
    limit: Annotated[int, Query(ge=1, le=1000, description="Max candles")] = 1000,
    service: MarketDataService = Depends(_get_service),
):
    """Return OHLCV candlestick data for *symbol* on *provider*."""
    _reject_retired_provider(provider)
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
    except SandboxServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            },
        )

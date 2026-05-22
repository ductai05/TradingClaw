from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from httpx import HTTPError

from app.dependencies.services import get_market_data_service
from app.schemas.market_data import MarketAsset, MarketDataProvider, MarketTicker
from app.services.market_data import MarketDataService


router = APIRouter(prefix="/market-data", tags=["market-data"])


@router.get("/{provider}/assets", response_model=list[MarketAsset])
async def list_assets(
    provider: MarketDataProvider,
    service: Annotated[MarketDataService, Depends(get_market_data_service)],
    query: str | None = Query(default=None, max_length=32),
    limit: int = Query(default=50, ge=1, le=100),
) -> list[MarketAsset]:
    try:
        return await service.list_assets(provider, query, limit)
    except HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{provider.value} market data request failed.",
        ) from exc


@router.get("/{provider}/ticker/{symbol}", response_model=MarketTicker)
async def get_ticker(
    provider: MarketDataProvider,
    symbol: str,
    service: Annotated[MarketDataService, Depends(get_market_data_service)],
) -> MarketTicker:
    try:
        return await service.get_ticker(provider, symbol)
    except HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{provider.value} market data request failed.",
        ) from exc


@router.get("/{provider}/ohlcv/{symbol}")
async def get_ohlcv(
    provider: MarketDataProvider,
    symbol: str,
    service: Annotated[MarketDataService, Depends(get_market_data_service)],
    interval: str = Query(default="1m", max_length=8),
    limit: int = Query(default=100, ge=1, le=1000),
) -> dict:
    return await service.get_ohlcv(provider, symbol, interval, limit)

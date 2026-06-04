"""Canonical Binance Testnet sandbox endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import ValidationError
from starlette.responses import JSONResponse

from src.apps.dependencies.auth import get_current_user
from src.apps.schemas.binance_sandbox import (
    ApiError,
    BalanceResponse,
    CandleQuery,
    CandleResponse,
    SandboxOrder,
    SandboxOrderRequest,
    SUPPORTED_KLINE_INTERVALS,
)
from src.apps.services.binance_sandbox_service import (
    BinanceSandboxService,
    SandboxServiceError,
)

router = APIRouter(prefix="", tags=["Binance Sandbox"])


def _get_service(request: Request) -> BinanceSandboxService:
    """Resolve the sandbox service from app state."""
    return request.app.state.binance_sandbox_service


def _json_error(
    status_code: int,
    code: str,
    message: str,
    details: dict[str, Any] | None = None,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=ApiError(code=code, message=message, details=details).model_dump(),
    )


def _service_error(exc: SandboxServiceError) -> JSONResponse:
    return _json_error(exc.status_code, exc.code, exc.message, exc.details)


def _validation_details(exc: ValidationError) -> dict[str, Any]:
    return {
        "errors": [
            {
                "loc": list(error.get("loc", [])),
                "msg": str(error.get("msg", "")),
                "type": str(error.get("type", "")),
            }
            for error in exc.errors()
        ]
    }


@router.get(
    "/candles",
    response_model=CandleResponse,
    summary="Get Binance Testnet candles",
    description=(
        "Returns normalized historical candles from Binance Testnet only. "
        "This endpoint cannot route to live Binance or unsupported legacy providers."
    ),
    responses={
        422: {"model": ApiError, "description": "Validation or unsupported symbol"},
        503: {"model": ApiError, "description": "Binance Testnet unavailable"},
    },
)
async def get_candles(
    symbol: Annotated[str, Query(description="Binance Testnet symbol", examples=["BTCUSDT"])],
    interval: Annotated[
        str,
        Query(
            description="Binance kline interval",
            examples=["1h"],
            enum=list(SUPPORTED_KLINE_INTERVALS),
        ),
    ],
    start_time: Annotated[datetime | None, Query(description="Optional UTC start time")] = None,
    end_time: Annotated[datetime | None, Query(description="Optional UTC end time")] = None,
    limit: Annotated[int, Query(ge=1, le=1000, description="Maximum candles")] = 1000,
    service: BinanceSandboxService = Depends(_get_service),
):
    """Return normalized Binance Testnet candles."""
    try:
        query = CandleQuery(
            symbol=symbol,
            interval=interval,
            start_time=start_time,
            end_time=end_time,
            limit=limit,
        )
        return await service.get_candles(**query.model_dump())
    except ValidationError as exc:
        return _json_error(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "validation_error",
            "Invalid candle request",
            _validation_details(exc),
        )
    except ValueError as exc:
        return _json_error(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "validation_error",
            str(exc),
        )
    except SandboxServiceError as exc:
        return _service_error(exc)


@router.get(
    "/balances",
    response_model=BalanceResponse,
    summary="Get virtual sandbox balances",
    description=(
        "Returns the authenticated user's Binance Testnet virtual balances. "
        "Raw API credentials are never returned."
    ),
    responses={
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Sandbox credential missing"},
        503: {"model": ApiError, "description": "Binance Testnet unavailable"},
    },
)
async def get_balances(
    user_id=Depends(get_current_user),
    service: BinanceSandboxService = Depends(_get_service),
):
    """Return authenticated user's virtual Binance Testnet balances."""
    try:
        return await service.get_balances(user_id)
    except SandboxServiceError as exc:
        return _service_error(exc)


@router.post(
    "/orders",
    status_code=status.HTTP_201_CREATED,
    response_model=SandboxOrder,
    summary="Place virtual sandbox order",
    description=(
        "Places a Binance Testnet Spot Market or Limit order using virtual funds "
        "only. Live, margin, futures, withdrawal, OCO, stop, and leverage fields "
        "are rejected by the request model."
    ),
    responses={
        400: {"model": ApiError, "description": "Unsafe or insufficient-funds request"},
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Sandbox credential missing"},
        422: {"model": ApiError, "description": "Validation error"},
        503: {"model": ApiError, "description": "Binance Testnet unavailable"},
    },
)
async def post_order(
    body: SandboxOrderRequest,
    user_id=Depends(get_current_user),
    service: BinanceSandboxService = Depends(_get_service),
):
    """Place a sandbox-only Market or Limit order."""
    try:
        return await service.create_sandbox_order(user_id, body)
    except SandboxServiceError as exc:
        return _service_error(exc)

"""Canonical Binance Testnet sandbox endpoints."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import ValidationError
from starlette.responses import JSONResponse

from src.apps.agents.risk_guard_agent import RiskGuardAgent
from src.apps.dependencies.auth import get_current_user
from src.apps.services.feature_extractor import FeatureExtractor, OrderAttempt
from src.apps.schemas.binance_sandbox import (
    ApiError,
    BalanceResponse,
    CandleQuery,
    CandleResponse,
    OrderHistoryResponse,
    SandboxOrder,
    SandboxOrderDetail,
    SandboxOrderRequest,
    SUPPORTED_KLINE_INTERVALS,
)
from src.apps.services.binance_sandbox_service import (
    BinanceSandboxService,
    SandboxServiceError,
)

router = APIRouter(prefix="", tags=["Binance Sandbox"])


logger = logging.getLogger(__name__)


def _get_service(request: Request) -> BinanceSandboxService:
    """Resolve the sandbox service from app state."""
    return request.app.state.binance_sandbox_service


class _NullRiskGuard:
    """Fail-open stand-in used when the RiskGuard agent cannot be built.

    Returns a degraded, non-anomalous verdict so a misconfigured dependency
    (e.g. Supabase/ML unavailable) never blocks a placement.
    """

    async def enforce(self, user_id, attempt, confirmed: bool):
        from src.apps.agents.risk_guard_agent import RiskVerdict

        return RiskVerdict(
            is_anomaly=False,
            score=None,
            severity="unknown",
            flag=None,
            reasons=["risk_guard_unavailable"],
            degraded=True,
        )


def _get_risk_guard(request: Request):
    """Resolve (lazily building + caching) the RiskGuard agent from app state.

    Fails open: any construction error yields a null agent that never blocks.
    """
    agent = getattr(request.app.state, "risk_guard_agent", None)
    if agent is not None:
        return agent

    try:
        from src.apps.dependencies.supabase import get_supabase_client
        from src.apps.repositories.order_repository import OrderRepository
        from src.apps.repositories.psychology_repository import PsychologyRepository

        client = get_supabase_client()
        psychology_repo = PsychologyRepository(client)
        extractor = FeatureExtractor(
            order_repo=OrderRepository(client),
            psychology_repo=psychology_repo,
            market_data_service=request.app.state.market_data_service,
        )
        agent = RiskGuardAgent(
            feature_extractor=extractor,
            ml_client=request.app.state.ml_client,
            psychology_repo=psychology_repo,
        )
    except Exception:
        logger.warning("RiskGuard agent unavailable — failing open", exc_info=True)
        agent = _NullRiskGuard()

    request.app.state.risk_guard_agent = agent
    return agent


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


@router.get(
    "/orders",
    response_model=OrderHistoryResponse,
    summary="List sandbox order history",
    description=(
        "Returns the authenticated user's persisted Binance Testnet sandbox "
        "orders, newest first. Raw credentials and provider payloads are never "
        "returned."
    ),
    responses={
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
    },
)
async def list_orders(
    symbol: Annotated[str | None, Query(description="Optional symbol filter")] = None,
    order_status: Annotated[
        str | None,
        Query(alias="status", description="Optional order status filter"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=100, description="Page size")] = 50,
    cursor: Annotated[str | None, Query(description="Opaque pagination cursor")] = None,
    user_id=Depends(get_current_user),
    service: BinanceSandboxService = Depends(_get_service),
) -> OrderHistoryResponse:
    """Return current-user sandbox order history."""
    normalized_symbol = symbol.upper() if symbol else None
    normalized_status = order_status.upper() if order_status else None
    return await service.list_orders(
        user_id,
        symbol=normalized_symbol,
        status=normalized_status,
        limit=limit,
        cursor=cursor,
    )


@router.get(
    "/orders/{order_id}",
    response_model=SandboxOrderDetail,
    summary="Get sandbox order detail",
    description=(
        "Returns one owner-scoped sandbox order with fills and sanitized status "
        "events. Cross-user access returns 404."
    ),
    responses={
        401: {"model": ApiError, "description": "Missing or invalid JWT"},
        404: {"model": ApiError, "description": "Order not found"},
    },
)
async def get_order_detail(
    order_id: UUID,
    user_id=Depends(get_current_user),
    service: BinanceSandboxService = Depends(_get_service),
) -> SandboxOrderDetail:
    """Return one current-user sandbox order."""
    detail = await service.get_order_detail(user_id, order_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return detail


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
    request: Request,
    user_id=Depends(get_current_user),
    service: BinanceSandboxService = Depends(_get_service),
    risk_guard: RiskGuardAgent = Depends(_get_risk_guard),
):
    """Place a sandbox-only Market or Limit order.

    A RiskGuard behavioral pre-check runs first: an anomalous order that is not
    confirmed is blocked with 409 ``RISK_ALERT``; a confirmed override is allowed
    and logged. RiskGuard fails open (never blocks) when the ML service is down.
    """
    attempt = await _build_attempt(body, request)
    if attempt is not None:
        verdict = await risk_guard.enforce(user_id, attempt, confirmed=body.confirmed)
        if verdict.is_anomaly and not body.confirmed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "RISK_ALERT",
                    "flag": verdict.flag,
                    "severity": verdict.severity,
                    "score": verdict.score,
                    "reasons": verdict.reasons,
                },
            )

    try:
        return await service.create_sandbox_order(user_id, body)
    except SandboxServiceError as exc:
        return _service_error(exc)


async def _build_attempt(
    body: SandboxOrderRequest, request: Request
) -> OrderAttempt | None:
    """Assemble an OrderAttempt, resolving mark price when the body omits it.

    Returns None if price cannot be resolved (RiskGuard is then skipped rather
    than blocking a placement on a market-data hiccup — fail-open).
    """
    price = _decimal_or_none(body.price)
    if price is None:
        try:
            ticker = await request.app.state.market_data_service.get_ticker(
                "binance", body.symbol
            )
            price = _decimal_or_none(ticker.price)
        except Exception:
            logger.warning("RiskGuard: mark price unavailable for %s", body.symbol, exc_info=True)
            return None
    if price is None or price <= 0:
        return None

    quantity = _decimal_or_none(body.quantity)
    if quantity is None:
        quote = _decimal_or_none(body.quote_order_qty)
        quantity = (quote / price) if (quote is not None and price > 0) else Decimal("0")

    return OrderAttempt(
        symbol=body.symbol,
        side=body.side.value.lower() if hasattr(body.side, "value") else str(body.side).lower(),
        quantity=quantity,
        price=price,
        now=datetime.now(timezone.utc),
    )


def _decimal_or_none(value: Any) -> Decimal | None:
    if value is None:
        return None
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        return None

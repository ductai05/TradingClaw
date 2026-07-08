"""Business logic for the Binance Testnet sandbox API."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from uuid import UUID, uuid4

from src.apps.core.config import Settings, get_settings
from src.apps.external.binance_sandbox_client import (
    BinanceSandboxClient,
    BinanceSandboxConfigurationError,
    BinanceSandboxProviderError,
)
from src.apps.schemas.binance_sandbox import (
    BINANCE_TESTNET_SOURCE,
    BalanceItem,
    BalanceResponse,
    Candle,
    CandleQuery,
    CandleResponse,
    OrderFill,
    OrderFillRecord,
    OrderHistoryResponse,
    OrderSide,
    OrderStatusEventRecord,
    OrderStatusEventType,
    SandboxCredential,
    SandboxOrder,
    SandboxOrderDetail,
    SandboxOrderRecord,
    SandboxOrderRequest,
    SandboxOrderType,
)

logger = logging.getLogger(__name__)


class SandboxServiceError(Exception):
    """Base class for structured sandbox service errors."""

    status_code = 400
    code = "sandbox_error"

    def __init__(self, message: str, details: dict[str, Any] | None = None) -> None:
        self.message = message
        self.details = details
        super().__init__(message)


class SandboxConfigurationError(SandboxServiceError):
    status_code = 500
    code = "sandbox_configuration_error"


class SandboxProviderUnavailable(SandboxServiceError):
    status_code = 503
    code = "provider_unavailable"


class SandboxUnsupportedSymbol(SandboxServiceError):
    status_code = 422
    code = "unsupported_symbol"


class SandboxAccountNotConfigured(SandboxServiceError):
    status_code = 404
    code = "sandbox_account_not_configured"


class SandboxCredentialDisabled(SandboxServiceError):
    status_code = 409
    code = "sandbox_credential_disabled"


class SandboxInsufficientFunds(SandboxServiceError):
    status_code = 400
    code = "insufficient_virtual_funds"


ClientFactory = Callable[[str, str], Any]
CredentialServiceFactory = Callable[[], Any]
Clock = Callable[[], datetime]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _decimal(value: str | Decimal | int | float | None) -> Decimal:
    try:
        return Decimal(str(value or "0"))
    except (InvalidOperation, ValueError):
        return Decimal("0")


def _decimal_str(value: Decimal) -> str:
    return format(value, "f")


class BinanceSandboxService:
    """User-scoped Binance Testnet use cases."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        credential_service: Any | None = None,
        credential_service_factory: CredentialServiceFactory | None = None,
        client_factory: ClientFactory | None = None,
        order_repository: Any | None = None,
        clock: Clock = _utc_now,
    ) -> None:
        self._settings = settings or get_settings()
        self._credential_service = credential_service
        self._credential_service_factory = credential_service_factory
        self._client_factory = client_factory
        self._order_repository = order_repository
        self._clock = clock
        self._symbol_cache: set[str] | None = None
        self._orders_by_client_id: dict[tuple[str, str], SandboxOrder] = {}

    def _credential_service_instance(self) -> Any:
        if self._credential_service is not None:
            return self._credential_service
        if self._credential_service_factory is not None:
            self._credential_service = self._credential_service_factory()
            return self._credential_service

        from src.apps.dependencies.supabase import get_supabase_client
        from src.apps.repositories.credential_repository import CredentialRepository
        from src.apps.services.credential_service import CredentialService

        self._credential_service = CredentialService(
            CredentialRepository(get_supabase_client()),
            self._settings,
        )
        return self._credential_service

    def _order_repository_instance(self) -> Any:
        if self._order_repository is not None:
            return self._order_repository
        try:
            from src.apps.dependencies.supabase import get_supabase_client
            from src.apps.repositories.order_repository import OrderRepository

            self._order_repository = OrderRepository(get_supabase_client())
            return self._order_repository
        except Exception as exc:
            logger.exception("Sandbox order repository is unavailable")
            raise SandboxConfigurationError(
                "Sandbox order persistence is unavailable"
            ) from exc

    def _client(self, api_key: str = "", secret_key: str = "") -> Any:
        if self._client_factory is not None:
            return self._client_factory(api_key, secret_key)
        try:
            return BinanceSandboxClient(
                api_key=api_key,
                secret_key=secret_key,
                base_url=self._settings.BINANCE_TESTNET_BASE_URL,
            )
        except BinanceSandboxConfigurationError as exc:
            raise SandboxConfigurationError(str(exc)) from exc

    async def _credential(self, user_id: UUID) -> SandboxCredential:
        service = self._credential_service_instance()
        try:
            return await service.get_decrypted_credential_for_service(
                user_id,
                "binance_testnet",
            )
        except Exception as exc:
            status_code = getattr(exc, "status_code", None)
            if status_code == 404:
                raise SandboxAccountNotConfigured(
                    "Binance Testnet credential is not configured"
                ) from exc
            if status_code == 409:
                raise SandboxCredentialDisabled(
                    "Binance Testnet credential is disabled"
                ) from exc
            raise

    async def _ensure_symbol_supported(self, symbol: str, client: Any) -> None:
        if self._symbol_cache is None:
            try:
                self._symbol_cache = await client.get_exchange_symbols()
            except BinanceSandboxProviderError as exc:
                binance_exc = exc.__cause__
                if binance_exc and hasattr(binance_exc, "message"):
                    raise SandboxProviderUnavailable(
                        f"Binance Testnet symbol metadata is unavailable: {binance_exc.message}"
                    ) from exc
                raise SandboxProviderUnavailable(
                    "Binance Testnet symbol metadata is unavailable"
                ) from exc
        if symbol not in self._symbol_cache:
            raise SandboxUnsupportedSymbol(
                f"Symbol {symbol} is not supported by Binance Testnet",
                {"symbol": symbol},
            )

    async def get_candles(
        self,
        *,
        symbol: str,
        interval: str,
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        limit: int = 20,
    ) -> CandleResponse:
        query = CandleQuery(
            symbol=symbol,
            interval=interval,
            start_time=start_time,
            end_time=end_time,
            limit=limit,
        )
        client = self._client()
        try:
            await self._ensure_symbol_supported(query.symbol, client)
            raw_klines = await client.get_klines(
                symbol=query.symbol,
                interval=query.interval,
                start_time=query.start_time,
                end_time=query.end_time,
                limit=query.limit,
            )
        except (BinanceSandboxProviderError, SandboxProviderUnavailable) as exc:
            binance_exc = getattr(exc, "__cause__", None)
            if binance_exc and hasattr(binance_exc, "message"):
                raise SandboxProviderUnavailable(f"Binance Testnet error: {binance_exc.message}") from exc
            raise SandboxProviderUnavailable("Binance Testnet unavailable") from exc

        candles = [
            self._normalize_candle(query.symbol, query.interval, item)
            for item in raw_klines
        ]
        candles.sort(key=lambda item: item.open_time)
        return CandleResponse(
            symbol=query.symbol,
            interval=query.interval,
            retrieved_at=self._clock(),
            limit=query.limit,
            candles=candles,
        )

    def _normalize_candle(self, symbol: str, interval: str, item: list[Any]) -> Candle:
        return Candle(
            symbol=symbol,
            interval=interval,
            open_time=datetime.fromtimestamp(int(item[0]) / 1000, tz=timezone.utc),
            close_time=datetime.fromtimestamp(int(item[6]) / 1000, tz=timezone.utc),
            open=str(item[1]),
            high=str(item[2]),
            low=str(item[3]),
            close=str(item[4]),
            volume=str(item[5]),
            trade_count=int(item[8]),
        )

    async def get_balances(self, user_id: UUID) -> BalanceResponse:
        credential = await self._credential(user_id)
        client = self._client(credential.api_key, credential.secret_key)
        try:
            raw_balances = await client.get_account_balances()
        except BinanceSandboxProviderError as exc:
            binance_exc = exc.__cause__
            if binance_exc and hasattr(binance_exc, "status_code"):
                if binance_exc.status_code == 403:
                    class SandboxInsufficientPermission(SandboxServiceError):
                        status_code = 403
                        code = "insufficient_permission"
                    raise SandboxInsufficientPermission(f"Binance Testnet error: {getattr(binance_exc, 'message', 'Permission denied')}") from exc
                if binance_exc.status_code in (401, 422):
                    class SandboxInvalidCredential(SandboxServiceError):
                        status_code = 401
                        code = "invalid_credential"
                    raise SandboxInvalidCredential(f"Binance Testnet error: {getattr(binance_exc, 'message', 'Invalid credential')}") from exc
                if binance_exc.status_code == 409:
                    class SandboxConflict(SandboxServiceError):
                        status_code = 409
                        code = "conflict"
                    raise SandboxConflict(f"Binance Testnet error: {getattr(binance_exc, 'message', 'Conflict')}") from exc
            if binance_exc and hasattr(binance_exc, "message"):
                raise SandboxProviderUnavailable(f"Binance Testnet error: {binance_exc.message}") from exc
            raise SandboxProviderUnavailable("Binance Testnet is unavailable") from exc
        return self._balance_response(raw_balances)

    def _balance_response(self, raw_balances: list[dict[str, str]]) -> BalanceResponse:
        now = self._clock()
        balances: list[BalanceItem] = []
        for item in raw_balances:
            free = _decimal(item.get("free"))
            locked = _decimal(item.get("locked"))
            total = free + locked
            if total == 0:
                continue
            balances.append(
                BalanceItem(
                    asset=str(item.get("asset", "")).upper(),
                    free=_decimal_str(free),
                    locked=_decimal_str(locked),
                    total=_decimal_str(total),
                    updated_at=now,
                )
            )
        return BalanceResponse(updated_at=now, balances=balances)

    async def place_order(
        self,
        user_id: UUID,
        request: SandboxOrderRequest,
    ) -> SandboxOrder:
        return await self.create_sandbox_order(user_id, request)

    async def create_sandbox_order(
        self,
        user_id: UUID,
        request: SandboxOrderRequest,
    ) -> SandboxOrder:
        credential = await self._credential(user_id)
        client = self._client(credential.api_key, credential.secret_key)
        await self._ensure_symbol_supported(request.symbol, client)

        client_order_id = request.client_order_id or f"sandbox-{uuid4().hex[:20]}"
        cache_key = (str(user_id), client_order_id)
        order_repo = self._order_repository_instance()
        existing = await order_repo.get_by_client_order_id(user_id, client_order_id)
        if existing is not None:
            return self._stored_order_to_sandbox_order(existing)
        if cache_key in self._orders_by_client_id:
            return self._orders_by_client_id[cache_key]

        try:
            raw_balances = await client.get_account_balances()
        except BinanceSandboxProviderError as exc:
            binance_exc = exc.__cause__
            if binance_exc and hasattr(binance_exc, "message"):
                raise SandboxProviderUnavailable(f"Binance Testnet error: {binance_exc.message}") from exc
            raise SandboxProviderUnavailable("Binance Testnet is unavailable") from exc
        self._assert_sufficient_funds(request, raw_balances)
        payload = self._order_payload(request, client_order_id)

        try:
            raw_order = await client.create_order(**payload)
        except BinanceSandboxProviderError as exc:
            binance_exc = exc.__cause__
            if binance_exc and hasattr(binance_exc, "message"):
                raise SandboxProviderUnavailable(f"Binance Testnet error: {binance_exc.message}") from exc
            raise SandboxProviderUnavailable("Binance Testnet is unavailable") from exc

        order = self._normalize_order(raw_order, request, client_order_id)
        self._orders_by_client_id[cache_key] = order
        stored = await order_repo.create_sandbox_order(
            user_id=user_id,
            credential_id=None,
            order_payload=self._order_payload_for_repository(
                request=request,
                order=order,
                submitted_at=order.created_at,
            ),
            fills=self._fills_for_repository(order),
            events=self._events_for_repository(order),
        )
        return self._stored_order_to_sandbox_order(stored)

    def _order_payload(
        self,
        request: SandboxOrderRequest,
        client_order_id: str,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "symbol": request.symbol,
            "side": request.side.value,
            "type": request.type.value,
            "newClientOrderId": client_order_id,
        }
        if request.type is SandboxOrderType.MARKET:
            if request.quantity:
                payload["quantity"] = request.quantity
            if request.quote_order_qty:
                payload["quoteOrderQty"] = request.quote_order_qty
        else:
            payload.update(
                {
                    "quantity": request.quantity,
                    "price": request.price,
                    "timeInForce": request.time_in_force.value,
                }
            )
        return payload

    def _assert_sufficient_funds(
        self,
        request: SandboxOrderRequest,
        raw_balances: list[dict[str, str]],
    ) -> None:
        balances = {
            str(item.get("asset", "")).upper(): _decimal(item.get("free"))
            for item in raw_balances
        }
        base_asset, quote_asset = self._split_symbol(request.symbol)
        if request.side is OrderSide.SELL:
            required = _decimal(request.quantity)
            if balances.get(base_asset, Decimal("0")) < required:
                raise SandboxInsufficientFunds(
                    "Insufficient virtual base-asset balance",
                    {"asset": base_asset},
                )
            return

        required_quote: Decimal | None = None
        if request.quote_order_qty:
            required_quote = _decimal(request.quote_order_qty)
        elif request.price and request.quantity:
            required_quote = _decimal(request.price) * _decimal(request.quantity)

        if required_quote is not None and balances.get(quote_asset, Decimal("0")) < required_quote:
            raise SandboxInsufficientFunds(
                "Insufficient virtual quote-asset balance",
                {"asset": quote_asset},
            )

    def _split_symbol(self, symbol: str) -> tuple[str, str]:
        quote_assets = ("USDT", "FDUSD", "BUSD", "USDC", "BTC", "ETH", "BNB")
        for quote in quote_assets:
            if symbol.endswith(quote) and len(symbol) > len(quote):
                return symbol[: -len(quote)], quote
        return symbol[:-3], symbol[-3:]

    def _normalize_order(
        self,
        raw: dict[str, Any],
        request: SandboxOrderRequest,
        client_order_id: str,
    ) -> SandboxOrder:
        fills = [
            OrderFill(
                price=str(item.get("price", "0")),
                qty=str(item.get("qty", "0")),
                commission=str(item.get("commission", "0")),
                commission_asset=str(item.get("commissionAsset", "")),
                trade_id=str(item.get("tradeId")) if item.get("tradeId") else None,
                filled_at=(
                    datetime.fromtimestamp(int(item["time"]) / 1000, tz=timezone.utc)
                    if item.get("time")
                    else None
                ),
            )
            for item in raw.get("fills", [])
        ]
        created_at = raw.get("transactTime") or raw.get("updateTime") or raw.get("workingTime")
        if created_at is not None:
            timestamp = datetime.fromtimestamp(int(created_at) / 1000, tz=timezone.utc)
        else:
            timestamp = self._clock()
        return SandboxOrder(
            order_id=str(raw.get("orderId", raw.get("order_id", ""))),
            client_order_id=str(raw.get("clientOrderId", client_order_id)),
            symbol=str(raw.get("symbol", request.symbol)),
            side=OrderSide(str(raw.get("side", request.side.value))),
            type=SandboxOrderType(str(raw.get("type", request.type.value))),
            status=str(raw.get("status", "NEW")),
            price=str(raw.get("price", request.price or "0")),
            orig_qty=str(raw.get("origQty", request.quantity or "0")),
            executed_qty=str(raw.get("executedQty", "0")),
            cumulative_quote_qty=str(raw.get("cummulativeQuoteQty", "0")),
            fills=fills,
            virtual_balance_impact={
                "mode": "sandbox",
                "source": BINANCE_TESTNET_SOURCE,
                "available": bool(fills),
            },
            created_at=timestamp,
        )

    def _order_payload_for_repository(
        self,
        *,
        request: SandboxOrderRequest,
        order: SandboxOrder,
        submitted_at: datetime,
    ) -> dict[str, Any]:
        return {
            "exchange": BINANCE_TESTNET_SOURCE,
            "symbol": order.symbol,
            "side": order.side.value,
            "quantity": request.quantity or order.orig_qty or "0",
            "mode": "testnet",
            "order_type": order.type.value.lower(),
            "price": None if order.type is SandboxOrderType.MARKET else order.price,
            "status": order.status,
            "exchange_order_id": order.order_id,
            "idempotency_key": order.client_order_id,
            "metadata": {
                "source": BINANCE_TESTNET_SOURCE,
                "account_mode": "sandbox",
            },
            "source": BINANCE_TESTNET_SOURCE,
            "account_mode": "sandbox",
            "orig_qty": order.orig_qty,
            "executed_qty": order.executed_qty,
            "cumulative_quote_qty": order.cumulative_quote_qty,
            "quote_order_qty": request.quote_order_qty,
            "time_in_force": request.time_in_force.value if request.time_in_force else None,
            "submitted_at": submitted_at.isoformat(),
            "provider_updated_at": order.created_at.isoformat(),
            "created_at": order.created_at.isoformat(),
        }

    def _fills_for_repository(self, order: SandboxOrder) -> list[dict[str, Any]]:
        return [
            {
                "exchange_trade_id": fill.trade_id,
                "price": fill.price,
                "quantity": fill.qty,
                "commission": fill.commission,
                "commission_asset": fill.commission_asset,
                "filled_at": (fill.filled_at or order.created_at).isoformat(),
                "metadata": {},
            }
            for fill in order.fills
        ]

    def _events_for_repository(self, order: SandboxOrder) -> list[dict[str, Any]]:
        terminal_event = self._event_type_for_status(order.status)
        return [
            {
                "event_type": OrderStatusEventType.submitted.value,
                "status": None,
                "error_code": None,
                "message": "Sandbox order submitted.",
                "metadata": {},
                "created_at": order.created_at.isoformat(),
            },
            {
                "event_type": terminal_event.value,
                "status": order.status,
                "error_code": None,
                "message": "Sandbox order status updated.",
                "metadata": {},
                "created_at": order.created_at.isoformat(),
            },
        ]

    def _event_type_for_status(self, status_value: str) -> OrderStatusEventType:
        normalized = status_value.upper()
        if normalized == "FILLED":
            return OrderStatusEventType.filled
        if normalized == "PARTIALLY_FILLED":
            return OrderStatusEventType.partially_filled
        if normalized == "CANCELED":
            return OrderStatusEventType.cancelled
        if normalized in {"REJECTED", "EXPIRED"}:
            return OrderStatusEventType.rejected
        return OrderStatusEventType.accepted

    async def list_orders(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        status: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
    ) -> OrderHistoryResponse:
        order_repo = self._order_repository_instance()
        rows, next_cursor = await order_repo.list_orders(
            user_id,
            symbol=symbol,
            status=status,
            limit=limit,
            cursor=cursor,
        )
        return OrderHistoryResponse(
            orders=[self._stored_order_to_record(row) for row in rows],
            next_cursor=next_cursor,
            limit=limit,
        )

    async def get_order_detail(
        self,
        user_id: UUID,
        order_id: UUID,
    ) -> SandboxOrderDetail | None:
        order_repo = self._order_repository_instance()
        row = await order_repo.get_detail(user_id, order_id)
        if row is None:
            return None
        record = self._stored_order_to_record(row)
        return SandboxOrderDetail(
            **record.model_dump(),
            fills=[self._stored_fill_to_record(fill) for fill in row.get("fills", [])],
            events=[
                self._stored_event_to_record(event)
                for event in row.get("events", [])
            ],
        )

    def _stored_order_to_sandbox_order(self, row: dict[str, Any]) -> SandboxOrder:
        return SandboxOrder(
            order_id=str(row.get("exchange_order_id") or ""),
            client_order_id=str(row.get("idempotency_key") or ""),
            symbol=str(row.get("symbol") or ""),
            side=OrderSide(str(row.get("side") or "BUY")),
            type=SandboxOrderType(str(row.get("order_type") or "MARKET").upper()),
            status=str(row.get("status") or "NEW"),
            price=str(row.get("price") or "0"),
            orig_qty=str(row.get("orig_qty") or row.get("quantity") or "0"),
            executed_qty=str(row.get("executed_qty") or "0"),
            cumulative_quote_qty=str(row.get("cumulative_quote_qty") or "0"),
            fills=[
                OrderFill(
                    price=str(fill.get("price") or "0"),
                    qty=str(fill.get("quantity") or "0"),
                    commission=str(fill.get("commission") or "0"),
                    commission_asset=str(fill.get("commission_asset") or ""),
                    trade_id=fill.get("exchange_trade_id"),
                    filled_at=fill.get("filled_at"),
                )
                for fill in row.get("fills", [])
            ],
            virtual_balance_impact={
                "mode": "sandbox",
                "source": BINANCE_TESTNET_SOURCE,
                "available": bool(row.get("fills", [])),
            },
            created_at=row.get("created_at"),
        )

    def _stored_order_to_record(self, row: dict[str, Any]) -> SandboxOrderRecord:
        fills = row.get("fills", [])
        return SandboxOrderRecord(
            id=UUID(str(row["id"])),
            exchange_order_id=(
                str(row.get("exchange_order_id"))
                if row.get("exchange_order_id") is not None
                else None
            ),
            client_order_id=str(row.get("idempotency_key") or ""),
            symbol=str(row.get("symbol") or ""),
            side=OrderSide(str(row.get("side") or "BUY")),
            type=SandboxOrderType(str(row.get("order_type") or "market").upper()),
            status=str(row.get("status") or "NEW"),
            source=BINANCE_TESTNET_SOURCE,
            account_mode="sandbox",
            price=str(row.get("price") or "0"),
            orig_qty=str(row.get("orig_qty") or row.get("quantity") or "0"),
            executed_qty=str(row.get("executed_qty") or "0"),
            cumulative_quote_qty=str(row.get("cumulative_quote_qty") or "0"),
            fills_count=len(fills),
            created_at=row.get("created_at"),
        )

    def _stored_fill_to_record(self, row: dict[str, Any]) -> OrderFillRecord:
        return OrderFillRecord(
            id=UUID(str(row["id"])),
            order_id=UUID(str(row["order_id"])),
            exchange_trade_id=row.get("exchange_trade_id"),
            price=str(row.get("price") or "0"),
            quantity=str(row.get("quantity") or "0"),
            commission=str(row.get("commission") or "0"),
            commission_asset=row.get("commission_asset"),
            filled_at=row.get("filled_at"),
        )

    def _stored_event_to_record(self, row: dict[str, Any]) -> OrderStatusEventRecord:
        return OrderStatusEventRecord(
            id=UUID(str(row["id"])),
            order_id=UUID(str(row["order_id"])),
            event_type=OrderStatusEventType(str(row["event_type"])),
            status=row.get("status"),
            error_code=row.get("error_code"),
            message=row.get("message"),
            created_at=row.get("created_at"),
        )

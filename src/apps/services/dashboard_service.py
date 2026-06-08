"""Dashboard aggregation service for Phase E0 backend/data readiness."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from uuid import UUID

from src.apps.schemas.binance_sandbox import normalize_binance_symbol
from src.apps.schemas.dashboard import (
    DashboardAlertsResponse,
    DashboardBackendStatusResponse,
    DashboardBotStatusResponse,
    DashboardComponentStatus,
    DashboardCredentialPortfolioSummary,
    DashboardMarketTrendResponse,
    DashboardPortfolioHistoryResponse,
    DashboardPortfolioPoint,
    DashboardPortfolioResponse,
    DashboardRecentActivityResponse,
    DashboardUnavailableFeature,
)
from src.apps.services.binance_sandbox_service import SandboxServiceError

logger = logging.getLogger(__name__)

# Fiat currencies from Binance testnet that have no USDT trading pair.
# Skipping these avoids cascading "Failed to fetch price" warnings and
# prevents the portfolio endpoint from timing out.
_KNOWN_FIAT: frozenset[str] = frozenset({
    "ARS", "AUD", "BDT", "BGN", "BRL", "CAD", "CHF", "CLP", "CNY",
    "COP", "CZK", "DKK", "EGP", "EUR", "GBP", "HKD", "HRK", "HUF",
    "IDR", "ILS", "INR", "ISK", "JPY", "KES", "KRW", "LKR", "MXN",
    "MYR", "NGN", "NOK", "NZD", "PEN", "PHP", "PKR", "PLN", "RON",
    "RUB", "SEK", "SGD", "THB", "TRY", "TWD", "UAH", "VND", "ZAR",
})

SUPPORTED_ASSETS: frozenset[str] = frozenset({
    "BTC", "ETH", "SOL", "ADA", "BNB", "USDT"
})

_PRICE_FETCH_TIMEOUT_SECS = 15.0

Clock = Callable[[], datetime]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _decimal(value: Any) -> Decimal | None:
    if value is None:
        return None
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None
    if not parsed.is_finite():
        return None
    return parsed


def _decimal_str(value: Decimal | None) -> str | None:
    if value is None:
        return None
    return format(value, "f")


def _parse_datetime(val: Any) -> datetime | None:
    if not val:
        return None
    if isinstance(val, datetime):
        return val
    try:
        s = str(val)
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        return datetime.fromisoformat(s)
    except ValueError:
        return None


class DashboardService:
    """Aggregate safe dashboard data from existing backend contracts."""

    def __init__(
        self,
        *,
        portfolio_repository: Any | None,
        market_data_service: Any | None,
        sandbox_service: Any | None,
        simulation_store: Any | None,
        app_state: object,
        clock: Clock = _utc_now,
    ) -> None:
        self._portfolio_repository = portfolio_repository
        self._market_data_service = market_data_service
        self._sandbox_service = sandbox_service
        self._simulation_store = simulation_store
        self._app_state = app_state
        self._clock = clock

    async def get_portfolio(self, user_id: UUID) -> DashboardPortfolioResponse:
        # 1. Fetch credentials configured for the user
        credentials = []
        if self._portfolio_repository is not None:
            try:
                resp = (
                    self._portfolio_repository._client.table("exchange_credentials")
                    .select("exchange_name,connection_status,key_label")
                    .eq("user_id", str(user_id))
                    .execute()
                )
                credentials = resp.data or []
            except Exception:
                logger.exception("Failed to query credentials for user_id=%s", user_id)

        if not credentials:
            return DashboardPortfolioResponse(
                state="unavailable",
                source="portfolio_snapshots",
                unavailable_reason="portfolio_snapshot_writer_missing",
                message="Portfolio value is unavailable because no API credentials are configured.",
            )

        # 2. Fetch recent snapshots (up to 100) to ensure we cover all credentials
        rows = await self._snapshot_rows(user_id, limit=100)
        snapshots_by_exch = {}
        for row in rows:
            exch = row.get("exchange")
            if exch:
                if exch not in snapshots_by_exch:
                    snapshots_by_exch[exch] = []
                snapshots_by_exch[exch].append(row)

        # 3. Build credential summaries
        items = []
        any_available = False
        latest_updated_at = None

        for cred in credentials:
            exchange_name = cred.get("exchange_name")
            if not exchange_name:
                continue

            exch_snapshots = snapshots_by_exch.get(exchange_name, [])
            valid_snapshots = [r for r in exch_snapshots if _decimal(r.get("total_value_usd")) is not None]

            # Dynamically fetch balances and create a snapshot if the credential is connected but snapshots are missing/stale
            if exchange_name == "binance_testnet" and self._sandbox_service is not None and cred.get("connection_status") == "connected":
                latest_dt = _parse_datetime(valid_snapshots[0].get("created_at")) if valid_snapshots else None
                now = self._clock()
                if not valid_snapshots or (latest_dt and (now - latest_dt).total_seconds() > 300):
                    try:
                        balances_resp = await self._sandbox_service.get_balances(user_id)
                        filtered_balances = [
                            b for b in balances_resp.balances
                            if b.asset.upper() in SUPPORTED_ASSETS
                        ]
                        
                        async def fetch_price(b) -> Decimal:
                            total_amt = Decimal(b.total)
                            if total_amt <= 0:
                                return Decimal("0")
                            asset = b.asset
                            if asset in ("USDT", "USD"):
                                return total_amt
                            if asset in _KNOWN_FIAT:
                                return Decimal("0")
                            try:
                                ticker = await asyncio.wait_for(
                                    self._market_data_service.get_ticker("binance", f"{asset}USDT"),
                                    timeout=_PRICE_FETCH_TIMEOUT_SECS,
                                )
                                if ticker and ticker.price is not None:
                                    return total_amt * Decimal(str(ticker.price))
                            except asyncio.TimeoutError:
                                logger.warning("Timeout fetching price for asset %s (>%.1fs)", asset, _PRICE_FETCH_TIMEOUT_SECS)
                            except Exception:
                                logger.warning("Failed to fetch price for asset %s in dashboard portfolio calculation", asset)
                            return Decimal("0")

                        prices = await asyncio.gather(*(fetch_price(b) for b in filtered_balances))
                        total_usd = sum(prices)
                        
                        new_snapshot = {
                            "user_id": str(user_id),
                            "exchange": exchange_name,
                            "total_value_usd": str(total_usd),
                            "payload": {
                                "balances": [
                                    {
                                        "asset": b.asset,
                                        "free": b.free,
                                        "locked": b.locked,
                                        "total": b.total,
                                    }
                                    for b in filtered_balances
                                ]
                            },
                            "created_at": now.isoformat(),
                        }
                        if self._portfolio_repository is not None:
                            self._portfolio_repository._client.table("portfolio_snapshots").insert(new_snapshot).execute()
                        
                        new_row = {
                            "exchange": exchange_name,
                            "total_value_usd": str(total_usd),
                            "created_at": now.isoformat(),
                            "payload": new_snapshot["payload"]
                        }
                        valid_snapshots.insert(0, new_row)
                    except Exception:
                        logger.exception("Failed to dynamically generate portfolio snapshot for %s", exchange_name)

            if not valid_snapshots:
                items.append(
                    DashboardCredentialPortfolioSummary(
                        exchange=exchange_name,
                        key_label=cred.get("key_label"),
                        state="unavailable",
                        unavailable_reason="portfolio_snapshot_writer_missing",
                        message="Portfolio value is unavailable because no current portfolio snapshot exists for this credential.",
                    )
                )
                continue

            any_available = True
            latest = valid_snapshots[0]
            latest_value = _decimal(latest.get("total_value_usd"))
            previous_value = (
                _decimal(valid_snapshots[1].get("total_value_usd"))
                if len(valid_snapshots) > 1
                else None
            )
            absolute_change = (
                latest_value - previous_value
                if latest_value is not None and previous_value is not None
                else None
            )
            percent_change = (
                (absolute_change / previous_value) * Decimal("100")
                if absolute_change is not None and previous_value not in (None, Decimal("0"))
                else None
            )

            # Map the last 7 points for sparkline trend (oldest first)
            trend_points = [
                DashboardPortfolioPoint(
                    id=row.get("id"),
                    timestamp=row.get("created_at"),
                    total_value=_decimal_str(_decimal(row.get("total_value_usd"))) or "0",
                )
                for row in reversed(valid_snapshots[:7])
            ]

            created_at = latest.get("created_at")
            if latest_updated_at is None or (created_at and created_at > latest_updated_at):
                latest_updated_at = created_at

            items.append(
                DashboardCredentialPortfolioSummary(
                    exchange=exchange_name,
                    key_label=cred.get("key_label"),
                    state="available",
                    total_value=_decimal_str(latest_value),
                    absolute_change=_decimal_str(absolute_change),
                    percent_change=_decimal_str(percent_change),
                    last_updated_at=created_at,
                    trend=trend_points,
                )
            )

        state = "available" if any_available else "unavailable"
        return DashboardPortfolioResponse(
            state=state,
            source="portfolio_snapshots",
            items=items,
            last_updated_at=latest_updated_at,
            unavailable_reason=None if any_available else "portfolio_snapshot_writer_missing",
            message=None if any_available else "Portfolio value is unavailable because no snapshots exist.",
        )

    async def get_portfolio_history(
        self,
        user_id: UUID,
        *,
        limit: int = 30,
    ) -> DashboardPortfolioHistoryResponse:
        rows = await self._snapshot_rows(user_id, limit=limit)
        points = [
            DashboardPortfolioPoint(
                id=row.get("id"),
                timestamp=row.get("created_at"),
                total_value=_decimal_str(_decimal(row.get("total_value_usd"))) or "0",
            )
            for row in reversed(rows)
            if _decimal(row.get("total_value_usd")) is not None
        ]
        if not points:
            return DashboardPortfolioHistoryResponse(
                state="unavailable",
                source="portfolio_snapshots",
                unavailable_reason="portfolio_snapshot_writer_missing",
                message=(
                    "Portfolio history is unavailable because the snapshot writer "
                    "has not produced user-owned points."
                ),
            )
        return DashboardPortfolioHistoryResponse(
            state="available",
            source="portfolio_snapshots",
            points=points,
            last_updated_at=points[-1].timestamp,
        )

    async def _snapshot_rows(self, user_id: UUID, *, limit: int) -> list[dict]:
        if self._portfolio_repository is None:
            return []
        try:
            return await self._portfolio_repository.list_snapshots(
                user_id,
                limit=limit,
            )
        except Exception:
            logger.exception(
                "Dashboard portfolio snapshots unavailable for user_id=%s",
                user_id,
            )
            return []

    async def get_market_trend(
        self,
        *,
        symbol: str = "BTCUSDT",
        interval: str = "1h",
        limit: int = 48,
    ) -> DashboardMarketTrendResponse:
        normalized_symbol = normalize_binance_symbol(symbol)
        unsupported = self.unsupported_ai_news_ml()
        if self._market_data_service is None:
            return DashboardMarketTrendResponse(
                state="unavailable",
                symbol=normalized_symbol,
                source="binance_testnet",
                interval=interval,
                unsupported=unsupported,
                unavailable_reason="market_data_service_unavailable",
                message="Market trend is unavailable because market data service is not configured.",
            )

        try:
            ticker = await self._market_data_service.get_ticker("binance", normalized_symbol)
            candles = await self._market_data_service.get_ohlcv(
                "binance",
                normalized_symbol,
                interval=interval,
                limit=limit,
            )
        except Exception:
            logger.exception(
                "Dashboard market trend unavailable for symbol=%s",
                normalized_symbol,
            )
            return DashboardMarketTrendResponse(
                state="unavailable",
                symbol=normalized_symbol,
                source="binance_testnet",
                interval=interval,
                unsupported=unsupported,
                unavailable_reason="market_data_unavailable",
                message="Market trend is unavailable from the Binance Testnet contract.",
            )

        state = "available" if ticker is not None or candles else "empty"
        latest = ticker.timestamp if ticker is not None else None
        if latest is None and candles:
            latest = candles[-1].timestamp
        return DashboardMarketTrendResponse(
            state=state,
            symbol=normalized_symbol,
            source="binance_testnet",
            interval=interval,
            ticker=ticker,
            candles=candles,
            unsupported=unsupported,
            last_updated_at=latest,
        )

    def get_bot_status(self, user_id: UUID) -> DashboardBotStatusResponse:
        now = self._clock()
        summary = (
            self._simulation_store.get_status_summary(user_id)
            if self._simulation_store is not None
            else {"total_simulations": 0, "by_status": {}}
        )
        total = int(summary.get("total_simulations", 0))
        return DashboardBotStatusResponse(
            state="available" if self._simulation_store is not None else "unavailable",
            total_simulations=total,
            by_status=dict(summary.get("by_status", {})),
            message=(
                "Bot status reflects current in-memory simulations only. "
                "It is not durable bot inventory."
            ),
            last_updated_at=now,
        )

    def get_alerts(self, user_id: UUID, *, limit: int = 20) -> DashboardAlertsResponse:
        now = self._clock()
        alerts = (
            self._simulation_store.get_all_alerts(user_id, limit=limit)
            if self._simulation_store is not None
            else []
        )
        total = (
            self._simulation_store.get_alert_total(user_id)
            if self._simulation_store is not None
            else 0
        )
        state = (
            "unavailable"
            if self._simulation_store is None
            else "available"
            if alerts
            else "empty"
        )
        return DashboardAlertsResponse(
            state=state,
            alerts=alerts,
            total=total,
            limit=limit,
            message=(
                "Alerts are simulation/system alerts from the in-memory monitor "
                "contract, not a persistent notification center."
            ),
            last_updated_at=now,
        )

    async def get_recent_activity(
        self,
        user_id: UUID,
        *,
        limit: int = 10,
    ) -> DashboardRecentActivityResponse:
        now = self._clock()
        if self._sandbox_service is None:
            return DashboardRecentActivityResponse(
                state="unavailable",
                orders=[],
                limit=limit,
                unavailable_reason="sandbox_service_unavailable",
                message="Sandbox order activity is unavailable.",
                last_updated_at=now,
            )
        try:
            history = await self._sandbox_service.list_orders(
                user_id,
                limit=limit,
            )
        except SandboxServiceError as exc:
            return DashboardRecentActivityResponse(
                state="unavailable",
                orders=[],
                limit=limit,
                unavailable_reason=exc.code,
                message=exc.message,
                last_updated_at=now,
            )
        except Exception:
            logger.exception(
                "Dashboard recent activity unavailable for user_id=%s",
                user_id,
            )
            return DashboardRecentActivityResponse(
                state="unavailable",
                orders=[],
                limit=limit,
                unavailable_reason="sandbox_order_history_unavailable",
                message="Sandbox order activity is unavailable.",
                last_updated_at=now,
            )
        return DashboardRecentActivityResponse(
            state="available" if history.orders else "empty",
            orders=history.orders,
            next_cursor=history.next_cursor,
            limit=history.limit,
            message=(
                "Recent activity includes Binance Spot Testnet sandbox orders only."
            ),
            last_updated_at=now,
        )

    def get_backend_status(self) -> DashboardBackendStatusResponse:
        now = self._clock()
        raw_components = self._component_health()
        components = [
            DashboardComponentStatus(
                name=name,
                state=self._component_state(state),
                source="monitor_status",
                message=f"{name} is {state}.",
            )
            for name, state in raw_components.items()
        ]
        states = {component.state for component in components}
        if states == {"connected"}:
            overall = "connected"
        elif "connected" in states or "degraded" in states:
            overall = "degraded"
        else:
            overall = "unavailable"
        return DashboardBackendStatusResponse(
            state=overall,
            components=components,
            unsupported=self.unsupported_ai_news_ml(),
            checked_at=now,
        )

    def _component_health(self) -> dict[str, str]:
        return {
            "backend": "healthy",
            "bot_engine": (
                "healthy"
                if getattr(self._app_state, "simulation_store", None) is not None
                else "unavailable"
            ),
            "websocket_manager": (
                "healthy"
                if getattr(self._app_state, "ws_manager", None) is not None
                else "unavailable"
            ),
            "market_data_service": (
                "healthy"
                if getattr(self._app_state, "market_data_service", None) is not None
                else "unavailable"
            ),
            "sandbox_order_service": (
                "healthy"
                if getattr(self._app_state, "binance_sandbox_service", None) is not None
                else "unavailable"
            ),
        }

    @staticmethod
    def _component_state(value: str) -> str:
        if value == "healthy":
            return "connected"
        if value == "unavailable":
            return "unavailable"
        return "degraded"

    @staticmethod
    def unsupported_ai_news_ml() -> dict[str, DashboardUnavailableFeature]:
        return {
            "ai_prediction": DashboardUnavailableFeature(
                reason="phase_f_not_implemented",
                message=(
                    "AI prediction remains unavailable until a backend-mediated "
                    "Phase F ML contract exists."
                ),
            ),
            "news": DashboardUnavailableFeature(
                reason="news_contract_not_implemented",
                message="News is unavailable because no sanitized backend news source exists.",
            ),
            "sentiment": DashboardUnavailableFeature(
                reason="phase_f_not_implemented",
                message=(
                    "Sentiment is unavailable until FinBERT or equivalent backend "
                    "mediation is implemented."
                ),
            ),
            "ml": DashboardUnavailableFeature(
                reason="ml_gateway_not_implemented",
                message="ML gateway data is unavailable in Phase E0.",
            ),
        }

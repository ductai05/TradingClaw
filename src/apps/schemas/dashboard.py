"""Dashboard backend/data preparation contracts for Phase E0."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from src.apps.schemas.binance_sandbox import SandboxOrderRecord
from src.apps.schemas.bot_engine import Alert
from src.apps.schemas.market_data import OHLCV, Ticker


AvailabilityState = Literal["available", "empty", "unavailable", "stale", "degraded"]


class DashboardUnavailableFeature(BaseModel):
    """Explicit unavailable state for unsupported dashboard fields."""

    state: Literal["unavailable"] = "unavailable"
    reason: str
    source: Literal["not_implemented"] = "not_implemented"
    message: str


class DashboardPortfolioPoint(BaseModel):
    """One historical portfolio value point."""

    id: UUID | None = None
    timestamp: datetime
    total_value: str
    base_currency: Literal["USD", "USDT"] = "USD"
    source: Literal["portfolio_snapshots"] = "portfolio_snapshots"


class DashboardCredentialPortfolioSummary(BaseModel):
    """Portfolio summary for a specific credential/exchange."""

    exchange: str
    state: AvailabilityState
    key_label: str | None = None
    base_currency: Literal["USD", "USDT"] = "USD"
    total_value: str | None = None
    absolute_change: str | None = None
    percent_change: str | None = None
    last_updated_at: datetime | None = None
    trend: list[DashboardPortfolioPoint] = Field(default_factory=list)
    unavailable_reason: str | None = None
    message: str | None = None


class DashboardPortfolioResponse(BaseModel):
    """Current portfolio summary for the dashboard."""

    state: AvailabilityState
    source: str
    items: list[DashboardCredentialPortfolioSummary] = Field(default_factory=list)
    last_updated_at: datetime | None = None
    unavailable_reason: str | None = None
    message: str | None = None


class DashboardPortfolioHistoryResponse(BaseModel):
    """Historical portfolio value response."""

    state: AvailabilityState
    source: str
    base_currency: Literal["USD", "USDT"] = "USD"
    points: list[DashboardPortfolioPoint] = Field(default_factory=list)
    last_updated_at: datetime | None = None
    unavailable_reason: str | None = None
    message: str | None = None


class DashboardMarketTrendResponse(BaseModel):
    """BTCUSDT or selected-symbol market trend from real market contracts."""

    state: AvailabilityState
    symbol: str
    provider: Literal["binance"] = "binance"
    source: str
    interval: str
    ticker: Ticker | None = None
    candles: list[OHLCV] = Field(default_factory=list)
    unsupported: dict[str, DashboardUnavailableFeature]
    unavailable_reason: str | None = None
    message: str | None = None
    last_updated_at: datetime | None = None


class DashboardBotStatusResponse(BaseModel):
    """Dashboard bot status based on current in-memory simulations."""

    state: AvailabilityState
    source: Literal["simulation_store"] = "simulation_store"
    mode: Literal["in_memory_simulation"] = "in_memory_simulation"
    durable: bool = False
    total_simulations: int
    by_status: dict[str, int]
    message: str
    last_updated_at: datetime


class DashboardAlertsResponse(BaseModel):
    """Recent simulation/system alerts for the dashboard."""

    state: AvailabilityState
    source: Literal["simulation_store"] = "simulation_store"
    scope: Literal["simulation_system_alerts"] = "simulation_system_alerts"
    durable: bool = False
    alerts: list[Alert] = Field(default_factory=list)
    total: int
    limit: int
    message: str
    last_updated_at: datetime


class DashboardRecentActivityResponse(BaseModel):
    """Recent sandbox order activity for the dashboard."""

    state: AvailabilityState
    source: Literal["binance_testnet"] = "binance_testnet"
    account_mode: Literal["sandbox"] = "sandbox"
    orders: list[SandboxOrderRecord] = Field(default_factory=list)
    next_cursor: str | None = None
    limit: int
    unavailable_reason: str | None = None
    message: str | None = None
    last_updated_at: datetime


class DashboardComponentStatus(BaseModel):
    """One backend component state for dashboard status."""

    name: str
    state: Literal["connected", "degraded", "unavailable"]
    source: str
    message: str


class DashboardBackendStatusResponse(BaseModel):
    """Backend/component status for the dashboard."""

    state: Literal["connected", "degraded", "unavailable"]
    components: list[DashboardComponentStatus]
    unsupported: dict[str, DashboardUnavailableFeature]
    checked_at: datetime

"""Adapter boundary for Kronos price forecasting."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
from typing import Protocol

from src.apps.schemas.signals import KRONOS_TOKENIZER_BASE, ForecastPoint


@dataclass(frozen=True)
class KronosForecast:
    asset_symbol: str
    timeframe: str
    current_price: Decimal
    forecast_price: Decimal
    confidence_score: Decimal
    forecasted_at: datetime
    features: dict[str, Decimal | int | float | str]
    variant: str = KRONOS_TOKENIZER_BASE


class KronosForecastClient(Protocol):
    async def forecast(self, asset_symbol: str, timeframe: str = "1h") -> KronosForecast:
        """Return one forecast snapshot for an asset."""


class KronosClient:
    """Thin skeleton for future Kronos model/runtime integration.

    The production model call is intentionally isolated here. Tests and local
    demos inject deterministic forecasts so no model weights or network calls
    are needed for the default unit-test path.
    """

    variant = KRONOS_TOKENIZER_BASE

    async def forecast(self, asset_symbol: str, timeframe: str = "1h") -> KronosForecast:
        raise RuntimeError("Kronos model runtime is not configured")


def forecast_from_point(
    asset_symbol: str,
    point: ForecastPoint,
    *,
    timeframe: str = "1h",
) -> KronosForecast:
    return KronosForecast(
        asset_symbol=asset_symbol.upper(),
        timeframe=timeframe,
        current_price=point.current_price,
        forecast_price=point.forecast_price,
        confidence_score=point.confidence_score,
        forecasted_at=point.timestamp or datetime.now(timezone.utc),
        features=point.features,
    )

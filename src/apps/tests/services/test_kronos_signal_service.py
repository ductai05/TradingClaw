"""Tests for Kronos forecast-to-signal mapping."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal

import pytest

from src.apps.external.kronos_client import KronosForecast
from src.apps.schemas.signals import SignalDirection
from src.apps.services.kronos_signal_service import (
    KronosSignalService,
    LowConfidenceSignalError,
)


def forecast(**overrides):
    defaults = {
        "asset_symbol": "BTCUSDT",
        "timeframe": "1h",
        "current_price": Decimal("100"),
        "forecast_price": Decimal("103"),
        "confidence_score": Decimal("0.82"),
        "forecasted_at": datetime(2026, 6, 4, tzinfo=timezone.utc),
        "features": {"rsi_14": Decimal("0.44"), "volume_spike": Decimal("0.31")},
    }
    defaults.update(overrides)
    return KronosForecast(**defaults)


def test_generate_buy_signal_with_top_factors():
    service = KronosSignalService()

    signal = service.generate_from_forecast(forecast())

    assert signal.direction == SignalDirection.BUY
    assert signal.asset_symbol == "BTCUSDT"
    assert signal.kronos_variant == "Kronos-Tokenizer-base"
    assert [factor.rank for factor in signal.factors] == [1, 2]
    assert service.list_latest(asset_symbol="btcusdt")[0].id == signal.id


def test_generate_sell_signal():
    service = KronosSignalService()

    signal = service.generate_from_forecast(forecast(forecast_price=Decimal("97")))

    assert signal.direction == SignalDirection.SELL


def test_suppresses_low_confidence_signal():
    service = KronosSignalService(min_confidence=Decimal("0.70"))

    with pytest.raises(LowConfidenceSignalError):
        service.generate_from_forecast(forecast(confidence_score=Decimal("0.40")))

"""Tests for signal explanation fallback and Vietnamese copy."""

from __future__ import annotations

from src.apps.services.signal_explainer_service import (
    FALLBACK_EXPLANATION,
    SignalExplainerService,
)
from src.apps.tests.services.test_kronos_signal_service import forecast
from src.apps.services.kronos_signal_service import KronosSignalService


def test_builds_vietnamese_explanation_from_factors():
    signal = KronosSignalService().generate_from_forecast(forecast())

    explanation = SignalExplainerService().build_explanation(signal)

    assert explanation.language == "vi"
    assert "BTCUSDT" in explanation.explanation
    assert "rsi" in explanation.explanation.lower()
    assert explanation.fallback_used is False


def test_fallback_when_shap_fails():
    signal = KronosSignalService().generate_from_forecast(forecast(), factors=[])

    explanation = SignalExplainerService().build_explanation(signal, shap_failed=True)

    assert explanation.explanation == FALLBACK_EXPLANATION
    assert explanation.fallback_used is True

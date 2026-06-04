"""Tests for sandbox-only signal order previews."""

from __future__ import annotations

from decimal import Decimal

from src.apps.schemas.signals import OrderPreviewRequest
from src.apps.services.kronos_signal_service import KronosSignalService
from src.apps.services.signal_order_service import SignalOrderService
from src.apps.tests.conftest import USER_A_ID, _build_test_settings
from src.apps.tests.services.test_kronos_signal_service import forecast


def test_signal_order_preview_is_sandbox_even_when_live_flag_true():
    settings = _build_test_settings(LIVE_TRADING_ENABLED=True)
    signal_service = KronosSignalService()
    signal = signal_service.generate_from_forecast(forecast(), user_id=USER_A_ID)
    service = SignalOrderService(signal_service, settings)

    preview = service.preview_order(
        signal_id=signal.id,
        user_id=USER_A_ID,
        request=OrderPreviewRequest(quantity=Decimal("0.01")),
    )

    assert preview.mode == "sandbox"
    assert "sandbox-only" in preview.warning
    assert preview.direction == signal.direction

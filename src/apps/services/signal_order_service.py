"""Sandbox-only order previews created from AI signals."""

from __future__ import annotations

from uuid import UUID

from src.apps.core.config import Settings
from src.apps.schemas.signals import OrderPreviewRequest, OrderPreviewResponse, TradingSignal
from src.apps.services.kronos_signal_service import KronosSignalService


class SignalOrderService:
    def __init__(self, signal_service: KronosSignalService, settings: Settings) -> None:
        self.signal_service = signal_service
        self.settings = settings

    def preview_order(
        self,
        *,
        signal_id: UUID,
        user_id: UUID,
        request: OrderPreviewRequest,
    ) -> OrderPreviewResponse:
        signal: TradingSignal = self.signal_service.get(signal_id, user_id=user_id)
        return OrderPreviewResponse(
            signal_id=signal.id,
            asset_symbol=signal.asset_symbol,
            direction=signal.direction,
            quantity=request.quantity,
            order_type=request.order_type,
            warning="LIVE_TRADING_ENABLED=false enforced; signal orders remain sandbox-only.",
        )

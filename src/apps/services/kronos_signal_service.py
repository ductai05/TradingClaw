"""Signal generation and in-memory persistence for Kronos forecasts."""

from __future__ import annotations

import argparse
import asyncio
import logging
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from src.apps.external.kronos_client import KronosForecast
from src.apps.schemas.signals import (
    KRONOS_TOKENIZER_BASE,
    SHAPFactor,
    SignalDirection,
    SignalStatus,
    TradingSignal,
)

logger = logging.getLogger(__name__)


class SignalNotFoundError(Exception):
    pass


class LowConfidenceSignalError(Exception):
    pass


class KronosSignalService:
    def __init__(
        self,
        *,
        min_confidence: Decimal = Decimal("0.55"),
        signal_threshold_pct: Decimal = Decimal("0.01"),
    ) -> None:
        self.min_confidence = min_confidence
        self.signal_threshold_pct = signal_threshold_pct
        self._signals: dict[UUID, TradingSignal] = {}

    def generate_from_forecast(
        self,
        forecast: KronosForecast,
        *,
        user_id: UUID | None = None,
        factors: list[SHAPFactor] | None = None,
    ) -> TradingSignal:
        if forecast.confidence_score < self.min_confidence:
            logger.info(
                "kronos_signal_suppressed asset=%s confidence=%s threshold=%s",
                forecast.asset_symbol,
                forecast.confidence_score,
                self.min_confidence,
            )
            raise LowConfidenceSignalError("Forecast confidence is below signal threshold")

        move_pct = (forecast.forecast_price - forecast.current_price) / forecast.current_price
        if abs(move_pct) < self.signal_threshold_pct:
            raise LowConfidenceSignalError("Forecast move is below signal threshold")

        direction = SignalDirection.BUY if move_pct > 0 else SignalDirection.SELL
        now = datetime.now(timezone.utc)
        signal = TradingSignal(
            id=uuid4(),
            user_id=user_id,
            asset_symbol=forecast.asset_symbol,
            timeframe=forecast.timeframe,
            direction=direction,
            confidence_score=forecast.confidence_score,
            kronos_variant=forecast.variant or KRONOS_TOKENIZER_BASE,
            forecasted_at=forecast.forecasted_at,
            status=SignalStatus.ACTIVE,
            created_at=now,
            updated_at=now,
            factors=factors or self.derive_shap_factors(forecast.features),
        )
        self._signals[signal.id] = signal
        logger.info(
            "kronos_signal_created asset=%s direction=%s confidence=%s factor_count=%s",
            signal.asset_symbol,
            signal.direction,
            signal.confidence_score,
            len(signal.factors),
        )
        return signal

    def derive_shap_factors(
        self,
        features: dict[str, Decimal | int | float | str],
        *,
        top_n: int = 5,
    ) -> list[SHAPFactor]:
        factors: list[tuple[str, Decimal | int | float | str, Decimal]] = []
        for name, value in features.items():
            if isinstance(value, Decimal):
                score = value
            elif isinstance(value, (int, float)):
                score = Decimal(str(value))
            else:
                score = Decimal(str(len(str(value))) or "0") / Decimal("100")
            factors.append((name, value, score))

        factors.sort(key=lambda item: abs(item[2]), reverse=True)
        return [
            SHAPFactor(
                feature_name=name,
                feature_value=str(value),
                shap_value=score,
                rank=index,
            )
            for index, (name, value, score) in enumerate(factors[:top_n], start=1)
        ]

    def list_latest(
        self,
        *,
        asset_symbol: str,
        limit: int = 20,
        user_id: UUID | None = None,
    ) -> list[TradingSignal]:
        normalized = asset_symbol.upper()
        rows = [
            signal
            for signal in self._signals.values()
            if signal.asset_symbol == normalized
            and signal.status == SignalStatus.ACTIVE
            and (signal.user_id is None or signal.user_id == user_id)
        ]
        rows.sort(key=lambda signal: signal.forecasted_at, reverse=True)
        return rows[:limit]

    def get(self, signal_id: UUID, *, user_id: UUID | None = None) -> TradingSignal:
        signal = self._signals.get(signal_id)
        if signal is None or (signal.user_id is not None and signal.user_id != user_id):
            raise SignalNotFoundError("Signal not found")
        return signal

    def seed(self, signal: TradingSignal) -> None:
        self._signals[signal.id] = signal


async def _demo_once(asset: str) -> None:
    print(f"Kronos signal service demo placeholder for {asset}. Configure KronosClient for real inference.")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--asset", default="BTCUSDT")
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    asyncio.run(_demo_once(args.asset))


if __name__ == "__main__":
    main()

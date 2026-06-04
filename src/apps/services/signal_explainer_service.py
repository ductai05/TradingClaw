"""Vietnamese explanation persistence for trading signals."""

from __future__ import annotations

from time import perf_counter
from uuid import UUID

from src.apps.schemas.signals import SignalExplanationResponse, TradingSignal


FALLBACK_EXPLANATION = "Giải thích hiện không khả dụng. Vui lòng thử lại sau."


class SignalExplainerService:
    def __init__(self) -> None:
        self._explanations: dict[UUID, SignalExplanationResponse] = {}

    def build_explanation(
        self,
        signal: TradingSignal,
        *,
        llm_text: str | None = None,
        shap_failed: bool = False,
    ) -> SignalExplanationResponse:
        started = perf_counter()
        factors = signal.factors[:5]
        fallback_used = shap_failed or not factors
        if llm_text:
            text = llm_text.strip()
        elif fallback_used:
            text = FALLBACK_EXPLANATION
        else:
            factor_names = ", ".join(f.feature_name.replace("_", " ") for f in factors[:3])
            text = (
                f"Tín hiệu {signal.direction} cho {signal.asset_symbol} được hỗ trợ bởi "
                f"các yếu tố chính: {factor_names}. Độ tin cậy hiện ở mức "
                f"{signal.confidence_score}."
            )

        if not text:
            text = FALLBACK_EXPLANATION
            fallback_used = True

        response = SignalExplanationResponse(
            signal_id=signal.id,
            explanation=text,
            factors=factors,
            fallback_used=fallback_used,
        )
        self._explanations[signal.id] = response
        _ = perf_counter() - started
        return response

    def get_or_create(self, signal: TradingSignal) -> SignalExplanationResponse:
        return self._explanations.get(signal.id) or self.build_explanation(signal)

    def seed(self, explanation: SignalExplanationResponse) -> None:
        self._explanations[explanation.signal_id] = explanation

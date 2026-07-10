"""Rule-based Phase 3A tutor explanations."""

from __future__ import annotations

from uuid import UUID

from src.apps.schemas.bot_engine import Alert, AlertType, TutorExplanation
from src.apps.services.simulation_store import SimulationStore


VALID_TOPICS = {"trailing_stop", "oco", "alert", "limitations"}


class UnknownTopicError(Exception):
    """Raised when a tutor topic is unsupported."""


class AlertNotFoundError(Exception):
    """Raised when an alert is not visible to the current user."""


class TutorService:
    """Render deterministic explanation templates for Phase 3A."""

    def __init__(self, store: SimulationStore) -> None:
        self._store = store

    def explain(
        self,
        user_id: UUID,
        topic: str,
        alert_id: UUID | None = None,
    ) -> TutorExplanation:
        if topic not in VALID_TOPICS:
            raise UnknownTopicError(
                f"Unknown topic. Available topics: {', '.join(sorted(VALID_TOPICS))}"
            )
        if topic == "trailing_stop":
            return self._explain_trailing_stop()
        if topic == "oco":
            return self._explain_oco()
        if topic == "limitations":
            return self._explain_limitations()
        return self._explain_alert(user_id, alert_id)

    def _explain_trailing_stop(self) -> TutorExplanation:
        return TutorExplanation(
            topic="trailing_stop",
            explanation=(
                "A trailing stop simulation starts from the entry price and tracks the "
                "highest peak price seen in manual ticks. The trailing distance is "
                "subtracted from that peak price to form the trigger threshold. When a "
                "later tick is at or below the threshold, one simulation alert is emitted "
                "and the simulation becomes TRIGGERED."
            ),
        )

    def _explain_oco(self) -> TutorExplanation:
        return TutorExplanation(
            topic="oco",
            explanation=(
                "An OCO simulation watches a take-profit threshold and a stop-loss "
                "threshold at the same time. If the price reaches take-profit, the "
                "take-profit side emits one alert. If the price reaches stop-loss first, "
                "the stop-loss side emits one alert. After either side triggers, the "
                "simulation is terminal, which gives one-cancels-other behavior."
            ),
        )

    def _explain_limitations(self) -> TutorExplanation:
        return TutorExplanation(
            topic="limitations",
            explanation=(
                "Bot simulations remain in-memory and are lost on backend restart. "
                "When sandbox execution is enabled, triggered alerts may submit "
                "Binance Testnet Spot orders through the sandbox service only. Live "
                "trading, margin, futures, withdrawals, and leverage remain unavailable."
            ),
        )

    def _explain_alert(
        self,
        user_id: UUID,
        alert_id: UUID | None,
    ) -> TutorExplanation:
        if alert_id is None:
            raise AlertNotFoundError("Alert not found")
        alert = self._store.get_alert_by_id_for_user(user_id, alert_id)
        if alert is None:
            raise AlertNotFoundError("Alert not found")
        if alert.alert_type == AlertType.TRAILING_STOP_TRIGGERED:
            return self._explain_trailing_alert(alert)
        return self._explain_oco_alert(alert)

    def _explain_trailing_alert(self, alert: Alert) -> TutorExplanation:
        peak_price = alert.metadata["peak_price"]
        trailing_distance = alert.metadata["trailing_distance"]
        threshold = alert.metadata["trigger_threshold"]
        explanation = (
            f"This trailing stop alert triggered because the tick price "
            f"{alert.trigger_price} was at or below the threshold {threshold}. "
            f"That threshold came from peak price {peak_price} minus trailing "
            f"distance {trailing_distance}."
        )
        return TutorExplanation(
            topic="alert",
            explanation=explanation,
            parameters={
                "alert_id": str(alert.alert_id),
                "alert_type": alert.alert_type.value,
                "peak_price": peak_price,
                "trailing_distance": trailing_distance,
                "trigger_threshold": threshold,
                "trigger_price": alert.trigger_price,
            },
        )

    def _explain_oco_alert(self, alert: Alert) -> TutorExplanation:
        side = alert.metadata["triggered_side"]
        explanation = (
            f"This OCO alert triggered on the {side} side at price "
            f"{alert.trigger_price}. The paired threshold is cancelled by the "
            f"terminal simulation state, so only one OCO side can alert."
        )
        return TutorExplanation(
            topic="alert",
            explanation=explanation,
            parameters={
                "alert_id": str(alert.alert_id),
                "alert_type": alert.alert_type.value,
                "triggered_side": side,
                "take_profit_price": alert.metadata["take_profit_price"],
                "stop_loss_price": alert.metadata["stop_loss_price"],
                "trigger_price": alert.trigger_price,
            },
        )

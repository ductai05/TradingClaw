"""RiskGuardAgent — pre-execution behavioral risk gate (arch doc §4.1).

Builds the behavioral feature vector, scores it via the Isolation Forest (through
the ML gateway client), and returns a verdict the order route turns into a 409
alert. The model detects the anomaly; deterministic rules *label* it (fomo /
revenge / behavioral) for the UX. Fails **open** when the ML service is down so
ML downtime never halts trading.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

from src.apps.services.feature_extractor import FeatureExtractor, OrderAttempt
from src.ml.features import FEATURE_ORDER

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RiskVerdict:
    is_anomaly: bool
    score: float | None
    severity: str
    flag: str | None  # 'fomo' | 'revenge' | 'behavioral' | None
    reasons: list[str] = field(default_factory=list)
    degraded: bool = False


class RiskGuardAgent:
    def __init__(self, feature_extractor: FeatureExtractor, ml_client, psychology_repo):
        self._features = feature_extractor
        self._ml = ml_client
        self._psych = psychology_repo

    async def evaluate(self, user_id, attempt: OrderAttempt) -> RiskVerdict:
        vector = await self._features.build(user_id, attempt)
        resp = await self._ml.evaluate_risk_guard(vector)
        if resp.state != "available" or resp.is_anomaly is None:
            # Fail-open: allow the order, flag the event as degraded.
            logger.info("RiskGuard degraded (ml state=%s) — failing open", resp.state)
            return RiskVerdict(
                is_anomaly=False,
                score=None,
                severity="unknown",
                flag=None,
                reasons=["ml_unavailable"],
                degraded=True,
            )
        flag, reasons = self._classify(vector) if resp.is_anomaly else (None, [])
        return RiskVerdict(
            is_anomaly=bool(resp.is_anomaly),
            score=_to_float(resp.anomaly_score),
            severity=resp.severity or "unknown",
            flag=flag,
            reasons=reasons,
            degraded=False,
        )

    async def enforce(self, user_id, attempt: OrderAttempt, confirmed: bool) -> RiskVerdict:
        """Evaluate and, if anomalous, persist a psychology-log flag row.

        The caller blocks with 409 when ``verdict.is_anomaly and not confirmed``;
        a confirmed override still logs the flag (``overridden=True``) for the
        Tutor agent and the Psychology Score.
        """
        verdict = await self.evaluate(user_id, attempt)
        if verdict.is_anomaly:
            try:
                await self._psych.log_flag(
                    user_id,
                    verdict.flag,
                    order_ids=[],
                    overridden=confirmed,
                )
            except Exception:
                logger.warning("RiskGuard: failed to persist flag", exc_info=True)
        return verdict

    @staticmethod
    def _classify(vector: list[float]) -> tuple[str, list[str]]:
        f = dict(zip(FEATURE_ORDER, vector))
        if f["is_buy_after_pump"] == 1.0 or f["price_deviation_pct"] > 2.0:
            return "fomo", ["buying into a pump"]
        if f["time_since_last_trade_sec"] < 120 and f["loss_streak_count"] >= 2:
            return "revenge", ["rapid re-entry after losses"]
        return "behavioral", ["anomalous trading pattern"]


def _to_float(value) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None

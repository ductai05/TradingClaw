"""Shared feature contract for the RiskGuard behavioral anomaly model.

This module is the **single source of truth** for the 9-feature behavioral
vector consumed by the Isolation Forest. Three very different callers import it,
so it carries two hard constraints:

1. **Numpy-free.** The backend ``FeatureExtractor`` / ``RiskGuardAgent`` import
   this at runtime, and the backend CI environment does *not* install
   ``numpy``/``pandas``/``scikit-learn`` (those live only in
   ``src/requirements-ml.txt``). Everything here is plain-Python scalar math.
2. **Frozen contract.** The training generator (``gen_synthetic.py``), the
   evaluation notebook, and the live extractor all compute features with the
   functions below, so the training manifold matches production inference.
   Changing the math invalidates ``isolation_forest.joblib`` and forces a
   regenerate + retrain (see design doc §7).

Callers that need vectorized speed (the generator / notebook) may wrap these
scalar helpers with numpy, but must not change the per-row result.
"""

from __future__ import annotations

from collections.abc import Sequence

# --- constants ---------------------------------------------------------------

#: Journal emotion -> risk score in [0, 1]. Higher = more behaviorally risky.
EMOTION_RISK: dict[str, float] = {
    "greedy": 0.90,
    "frustrated": 0.85,
    "fearful": 0.60,
    "confident": 0.30,
    "neutral": 0.10,
}

#: Default emotion score when the user has no journal entry yet.
DEFAULT_EMOTION_SCORE: float = 0.10

#: 1h price move (%) that counts as a "pump" for the FOMO features.
PUMP_PCT: float = 3.0

#: Number of recent trades in the ``recent_loss_pct`` window.
RECENT_N: int = 5

#: Canonical, ordered feature names. This ordering IS the model input contract;
#: never reorder without retraining.
FEATURE_ORDER: list[str] = [
    "trade_frequency_1h",
    "time_since_last_trade_sec",
    "loss_streak_count",
    "recent_loss_pct",
    "position_size_ratio",
    "price_deviation_pct",
    "recent_emotion_score",
    "is_buy_after_pump",
    "hour_of_day",
]

#: Number of features in the vector.
N_FEATURES: int = len(FEATURE_ORDER)


# --- pure scalar feature math ------------------------------------------------


def emotion_score(emotion: str | None) -> float:
    """Map a journal emotion to its risk score, defaulting when unknown/None."""
    if emotion is None:
        return DEFAULT_EMOTION_SCORE
    return EMOTION_RISK.get(emotion, DEFAULT_EMOTION_SCORE)


def loss_streak(pnls: Sequence[float]) -> float:
    """Count consecutive losing trades at the *end* of the PnL series.

    ``pnls`` is ordered oldest -> newest realized PnL% per closed trade. A trade
    is a loss when its PnL% is strictly negative. Returns the length of the
    trailing run of losses (0 if the most recent trade was not a loss).
    """
    streak = 0
    for pnl in reversed(pnls):
        if pnl < 0:
            streak += 1
        else:
            break
    return float(streak)


def recent_loss_pct(pnls: Sequence[float], n: int = RECENT_N) -> float:
    """Mean realized PnL% over the last ``n`` closed trades (negative = loss).

    Returns 0.0 when there is no history so a cold-start user reads as neutral.
    """
    if not pnls:
        return 0.0
    window = list(pnls)[-n:]
    return float(sum(window) / len(window))


def size_ratio(notional: float, avg_notional: float) -> float:
    """This order's notional relative to the user's rolling average notional.

    Returns 1.0 (neutral) when the average is missing or non-positive, so a
    first trade is never flagged purely on sizing.
    """
    if avg_notional <= 0:
        return 1.0
    return float(notional / avg_notional)


def price_deviation_pct(price: float, vwap: float) -> float:
    """Percent deviation of the order price from the 1h VWAP.

    ``(price - vwap) / vwap * 100``. Returns 0.0 when VWAP is unavailable.
    """
    if vwap <= 0:
        return 0.0
    return float((price - vwap) / vwap * 100.0)


def is_buy_after_pump(side: str, pump_pct_1h: float, pump_threshold: float = PUMP_PCT) -> float:
    """1.0 when a buy order chases a symbol that pumped >= threshold in 1h."""
    return 1.0 if (side.lower() == "buy" and pump_pct_1h >= pump_threshold) else 0.0


def hour_of_day(utc_hour: int) -> float:
    """UTC hour 0-23 as a float (late-night impulsivity proxy)."""
    return float(utc_hour % 24)


def assemble(values: dict[str, float]) -> list[float]:
    """Order a name->value mapping into the canonical feature vector.

    Raises ``KeyError`` if any feature is missing, which is the intended
    fail-loud behavior — a partial vector must never reach the model.
    """
    return [float(values[name]) for name in FEATURE_ORDER]

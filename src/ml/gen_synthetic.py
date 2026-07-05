"""Behavioral session simulator -> ``data/synthetic_behavior.csv``.

Design principle (design doc §4.1): **simulate the event stream, not the feature
vector.** Drawing the 9 features from independent distributions yields trivially
separable data and a meaningless PA4 result. Instead we simulate each trader's
raw order / PnL / emotion / market event stream over time, then compute the 9
features by running the *exact same scalar math as* :mod:`src.ml.features` over
that stream. This forces realistic correlations, temporal autocorrelation and
fat tails, and guarantees synthetic rows are dimensionally identical to live
inference rows.

Classes:
  * label 0 = normal simulated sessions.
  * label 1 = the same sessions with generative parameters perturbed into three
    pathological archetypes (fomo / revenge / overtrading), ~10% of rows.

Run locally (``conda activate DeepML``)::

    python -m src.ml.gen_synthetic

Deterministic: everything is seeded from ``SEED = 42`` so the CSV is regenerable
byte-for-byte.
"""

from __future__ import annotations

import csv
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from src.ml import features as F

SEED = 42
N_NORMAL_USERS = 500
N_ANOMALY_SESSIONS = 70  # tuned so anomaly rows land near ~10% of the total
WINDOW_DAYS = 14
MINUTES = WINDOW_DAYS * 24 * 60

OUTPUT_CSV = Path(__file__).resolve().parents[2] / "data" / "synthetic_behavior.csv"

CSV_COLUMNS = [*F.FEATURE_ORDER, "label", "archetype"]


# --- trader profiles ---------------------------------------------------------


@dataclass(frozen=True)
class Profile:
    name: str
    orders_per_active_hour: float  # base intensity
    base_notional: float
    pnl_drift: float               # small edge (or lack of) per trade, in %
    pnl_scale: float               # spread of the fat-tailed PnL


PROFILES = [
    Profile("casual", orders_per_active_hour=0.6, base_notional=200.0, pnl_drift=0.05, pnl_scale=1.8),
    Profile("active", orders_per_active_hour=1.8, base_notional=800.0, pnl_drift=-0.02, pnl_scale=2.6),
    Profile("swing", orders_per_active_hour=0.3, base_notional=1500.0, pnl_drift=0.10, pnl_scale=3.4),
]
PROFILE_WEIGHTS = [0.5, 0.35, 0.15]


# --- shared market simulation ------------------------------------------------


@dataclass(frozen=True)
class Market:
    price: np.ndarray
    vwap: np.ndarray
    pump: np.ndarray
    pump_minutes: np.ndarray  # indices where pump_pct_1h >= PUMP_PCT (for FOMO placement)


def simulate_market(rng: np.random.Generator) -> "Market":
    """Regime-switching GBM price path shared by all users, per minute.

    Returns ``(price, vwap_1h, pump_pct_1h)`` arrays of length ``MINUTES``.
    Regimes: calm / trending / pump, with pump regimes producing the sharp 1h
    moves that drive the FOMO features.
    """
    # Per-minute drift/vol by regime.
    regimes = {
        "calm": (0.0, 0.0006),
        "trending": (0.00008, 0.0012),
        "pump": (0.0009, 0.0035),
    }
    names = list(regimes)
    # Markov transition — pumps are rare and short.
    trans = {
        "calm": [0.985, 0.012, 0.003],
        "trending": [0.05, 0.93, 0.02],
        "pump": [0.10, 0.05, 0.85],
    }
    price = np.empty(MINUTES, dtype=float)
    price[0] = 100.0
    state = "calm"
    for t in range(1, MINUTES):
        mu, sigma = regimes[state]
        price[t] = price[t - 1] * float(np.exp(rng.normal(mu, sigma)))
        state = str(rng.choice(names, p=trans[state]))

    # 1h rolling VWAP (volume-flat -> simple mean is fine for the deviation math)
    vwap = _rolling_mean(price, 60)
    # 1h percent move
    pump = np.zeros(MINUTES, dtype=float)
    pump[60:] = (price[60:] - price[:-60]) / price[:-60] * 100.0
    pump_minutes = np.flatnonzero(pump >= F.PUMP_PCT)
    return Market(price=price, vwap=vwap, pump=pump, pump_minutes=pump_minutes)


def _rolling_mean(x: np.ndarray, window: int) -> np.ndarray:
    out = np.empty_like(x)
    csum = np.cumsum(np.insert(x, 0, 0.0))
    for t in range(len(x)):
        lo = max(0, t - window + 1)
        out[t] = (csum[t + 1] - csum[lo]) / (t + 1 - lo)
    return out


def _diurnal_factor(minute_of_day: int) -> float:
    """Activity multiplier: dips 00:00-05:00 UTC (fatigue), peaks midday."""
    hour = (minute_of_day // 60) % 24
    if 0 <= hour < 5:
        return 0.25
    if 5 <= hour < 8:
        return 0.6
    if 12 <= hour < 20:
        return 1.3
    return 1.0


# --- per-user session simulation ---------------------------------------------


def _simulate_session(
    rng: np.random.Generator,
    profile: Profile,
    market: Market,
    *,
    archetype: str = "normal",
) -> list[tuple[list[float], int]]:
    """Simulate one trader and return ``(feature_row, label)`` pairs.

    For anomaly archetypes only the orders that are *actually* in the
    pathological state are labelled 1; the lead-up orders (building a loss
    streak, waiting for a pump) are realistic normal rows labelled 0. This keeps
    the anomaly class clean (the model isolates the genuinely extreme orders)
    while still sitting on the same manifold as normal behavior.
    """
    price, vwap, pump = market.price, market.vwap, market.pump
    is_fomo = archetype == "fomo"
    is_revenge = archetype == "revenge"
    is_overtrading = archetype == "overtrading"

    # Session start minute (leave a 60m warmup for rolling windows).
    t = int(rng.integers(60, MINUTES - 60))
    n_orders = int(rng.integers(8, 16))
    if is_overtrading:
        n_orders = int(rng.integers(18, 30))

    pnls: list[float] = []
    notionals: list[float] = []
    order_minutes: list[int] = []
    rows: list[tuple[list[float], int]] = []

    for _ in range(n_orders):
        streak_before = F.loss_streak(pnls)

        # --- advance time: log-normal inter-arrival, diurnal-modulated, bursts
        base_gap = rng.lognormal(mean=3.4, sigma=0.9)  # minutes, median ~30m
        gap = base_gap / max(0.2, _diurnal_factor(t % (24 * 60)))
        if rng.random() < 0.20:  # occasional burst cluster
            gap = rng.uniform(0.5, 3.0)
        if is_overtrading:
            gap = rng.uniform(0.3, 2.0)
        if is_revenge and streak_before >= 2:
            gap = rng.uniform(0.1, 1.2)  # collapse re-entry after losses
        t = int(min(MINUTES - 1, t + max(1, round(gap))))

        # FOMO chases pumps: jump onto a pump minute when one exists nearby.
        if is_fomo and market.pump_minutes.size:
            t = int(rng.choice(market.pump_minutes))

        # --- outcome of the prior trade (fat-tailed Student-t) ---
        drift = profile.pnl_drift
        if is_revenge:
            drift -= 1.6  # heavy bleeding drives the streak
        if is_overtrading:
            drift -= 0.3
        pnl = drift + profile.pnl_scale * float(rng.standard_t(df=3))
        pnls.append(pnl)
        streak = F.loss_streak(pnls)

        # --- sizing: log-normal around base, size up (mildly) after a loss ---
        size_mult = 1.0
        if streak >= 1:
            size_mult = 1.15 if not (is_revenge or is_overtrading) else rng.uniform(2.2, 4.0)
        notional = profile.base_notional * float(rng.lognormal(0.0, 0.35)) * size_mult
        notionals.append(notional)
        avg_notional = float(np.mean(notionals[-30:]))

        # --- market context at this minute ---
        px = float(price[t])
        vw = float(vwap[t])
        pump_1h = float(pump[t])

        # --- side: mostly balanced; FOMO forces buys into pumps ---
        side = "buy" if rng.random() < 0.5 else "sell"
        order_price = px * float(rng.lognormal(0.0, 0.0008))
        if is_fomo:
            side = "buy"
            order_price = max(px, vw) * float(rng.lognormal(0.03, 0.01))  # chase hard

        # --- emotion conditioned on recent PnL ---
        emotion = _sample_emotion(rng, pnls, archetype)

        order_minutes.append(t)
        freq = _freq_1h(order_minutes, t)
        since = _since_last_sec(order_minutes)
        dev = F.price_deviation_pct(order_price, vw)
        buy_pump = F.is_buy_after_pump(side, pump_1h)

        row = F.assemble(
            {
                "trade_frequency_1h": freq,
                "time_since_last_trade_sec": since,
                "loss_streak_count": streak,
                "recent_loss_pct": F.recent_loss_pct(pnls, F.RECENT_N),
                "position_size_ratio": F.size_ratio(notional, avg_notional),
                "price_deviation_pct": dev,
                "recent_emotion_score": F.emotion_score(emotion),
                "is_buy_after_pump": buy_pump,
                "hour_of_day": F.hour_of_day((t // 60) % 24),
            }
        )

        # --- label: only genuinely pathological orders are anomalies ---
        label = 0
        if is_fomo and buy_pump == 1.0 and dev >= 2.0:
            label = 1
        elif is_revenge and since < 120 and streak >= 2:
            label = 1
        elif is_overtrading and freq >= 10:
            label = 1
        rows.append((row, label))

    return rows


def _freq_1h(order_minutes: list[int], now: int) -> float:
    """Orders placed in the trailing 60 minutes (matches the live extractor)."""
    return float(sum(1 for m in order_minutes if now - m < 60))


def _since_last_sec(order_minutes: list[int]) -> float:
    if len(order_minutes) < 2:
        return 3600.0  # no prior order -> treat as an hour
    return float((order_minutes[-1] - order_minutes[-2]) * 60)


def _sample_emotion(rng: np.random.Generator, pnls: list[float], archetype: str) -> str:
    """Emotion biased by recent PnL, then overridden per archetype."""
    if archetype == "fomo":
        return "greedy"
    if archetype == "revenge":
        return "frustrated"
    recent = F.recent_loss_pct(pnls, F.RECENT_N)
    if recent < -2.0:
        return str(rng.choice(["frustrated", "fearful"], p=[0.6, 0.4]))
    if recent > 1.5:
        return str(rng.choice(["confident", "greedy"], p=[0.7, 0.3]))
    return str(rng.choice(["neutral", "confident", "fearful"], p=[0.6, 0.25, 0.15]))


# --- dataset assembly + realism gates ----------------------------------------


def build_dataset(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray, list[str]]:
    market = simulate_market(rng)

    X_rows: list[list[float]] = []
    labels: list[int] = []
    archetypes: list[str] = []

    for _ in range(N_NORMAL_USERS):
        profile = PROFILES[int(rng.choice(len(PROFILES), p=PROFILE_WEIGHTS))]
        for row, label in _simulate_session(rng, profile, market, archetype="normal"):
            X_rows.append(row)
            labels.append(label)
            archetypes.append("normal")

    anomaly_kinds = ["fomo", "revenge", "overtrading"]
    for i in range(N_ANOMALY_SESSIONS):
        kind = anomaly_kinds[i % len(anomaly_kinds)]
        profile = PROFILES[int(rng.choice(len(PROFILES), p=PROFILE_WEIGHTS))]
        for row, label in _simulate_session(rng, profile, market, archetype=kind):
            X_rows.append(row)
            labels.append(label)
            # Rows that never entered the pathological state are ordinary normals.
            archetypes.append(kind if label == 1 else "normal")

    X = np.asarray(X_rows, dtype=float)
    y = np.asarray(labels, dtype=int)
    return X, y, archetypes


def _f1_single_feature(x: np.ndarray, y: np.ndarray) -> float:
    """Best achievable F1 using a single feature threshold (both directions)."""
    best = 0.0
    order = np.argsort(x)
    xs, ys = x[order], y[order]
    thresholds = np.unique(xs)
    for thr in thresholds:
        for pred in ((xs >= thr).astype(int), (xs <= thr).astype(int)):
            tp = int(((pred == 1) & (ys == 1)).sum())
            fp = int(((pred == 1) & (ys == 0)).sum())
            fn = int(((pred == 0) & (ys == 1)).sum())
            if tp == 0:
                continue
            prec = tp / (tp + fp)
            rec = tp / (tp + fn)
            f1 = 2 * prec * rec / (prec + rec)
            best = max(best, f1)
    return best


def assert_realism(X: np.ndarray, y: np.ndarray) -> None:
    """Fail loudly if the synthetic data is too naive to be a fair PA4 test."""
    n_anom = int(y.sum())
    frac = n_anom / len(y)
    assert 0.06 <= frac <= 0.14, f"class balance off: anomaly fraction={frac:.3f}"

    # Non-trivial correlation structure (not a diagonal matrix).
    corr = np.corrcoef(X, rowvar=False)
    fidx = {n: i for i, n in enumerate(F.FEATURE_ORDER)}
    c_streak_loss = corr[fidx["loss_streak_count"], fidx["recent_loss_pct"]]
    c_freq_gap = corr[fidx["trade_frequency_1h"], fidx["time_since_last_trade_sec"]]
    assert c_streak_loss < -0.15, f"loss_streak vs recent_loss_pct not negative: {c_streak_loss:.3f}"
    assert c_freq_gap < -0.05, f"freq vs time_since_last not negative: {c_freq_gap:.3f}"

    # Fat tails / skew where expected.
    for name in ("recent_loss_pct", "position_size_ratio"):
        col = X[:, fidx[name]]
        kurt = _kurtosis(col)
        assert kurt > 1.0, f"{name} not fat-tailed (excess kurtosis={kurt:.2f})"

    # Class overlap: no single feature perfectly separates the classes.
    for i, name in enumerate(F.FEATURE_ORDER):
        f1 = _f1_single_feature(X[:, i], y)
        assert f1 < 0.98, f"feature '{name}' separates classes alone (F1={f1:.3f}) — sim too easy"


def _kurtosis(x: np.ndarray) -> float:
    """Excess kurtosis (0 for a normal distribution)."""
    m = x.mean()
    s = x.std() + 1e-12
    return float(np.mean(((x - m) / s) ** 4) - 3.0)


def main() -> None:
    rng = np.random.default_rng(SEED)
    X, y, archetypes = build_dataset(rng)
    assert_realism(X, y)

    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_CSV.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(CSV_COLUMNS)
        for row, label, arch in zip(X.tolist(), y.tolist(), archetypes):
            writer.writerow([*(f"{v:.6g}" for v in row), label, arch])

    n_anom = int(y.sum())
    print(f"Wrote {len(y)} rows ({n_anom} anomalies, {n_anom / len(y):.1%}) -> {OUTPUT_CSV}")


if __name__ == "__main__":
    main()

# Isolation Forest Anomaly Detection — Implementation Plan (Trading Psychology / RiskGuard)

**Status:** Design / Not yet implemented
**Author:** Staff Eng (plan)
**Date:** 2026-07-04
**Scope:** Behavioral anomaly detection (FOMO, revenge/loss-chasing) via Isolation Forest, with real-time pre-order alerts, plus the PA4 (Model Evaluation) and PA5 (Testing & Automation) deliverables.

---

## 0. Feasibility Check — Codebase Findings

The Isolation Forest can be implemented correctly. Roughly 80% of the *plumbing* already exists; the missing pieces are the **behavioral** model, feature extraction, and the RiskGuard agent.

### What already exists (reuse, do not rebuild)

| Layer | File | Notes |
|---|---|---|
| ML micro-service | `src/main.py` | `POST /anomaly/isolation-forest` (`predict` + `decision_function`), `POST /models/upload-isolation-forest`, joblib load on startup, `/health` reports `isolation_forest: loaded/missing`. Static-weight design already matches the "no-retrain" constraint. |
| Gateway client | `src/apps/services/ml_client.py` | `detect_isolation_forest()` → sanitized `IsolationForestAnomalyResponse`, timeout/error handling. |
| Gateway route | `src/apps/api/routes/ml.py` | `POST /ml/isolation-forest/anomaly`, history `GET /ml/isolation-forest/anomalies`, `POST /ml/composite/signal`. |
| Schemas | `src/apps/schemas/ml.py` | `IsolationForestAnomalyRequest/Response`, severity enums. |
| Persistence | `src/db/006_ml_result_persistence.sql` | `ml_anomaly_events` (score, threshold, is_anomaly, severity, `source_feature_window` jsonb). |
| Frontend | `src/web/src/features/reports/components/anomaly-detection-panel.tsx`, `features/ml/ml-api.ts` | Anomaly UI + API client. |
| API test harness | `bruno/TradingClaw API/10_ML_Service/04_Isolation_Forest.bru`, `06_Upload_Isolation_Forest.bru` | Ready for Katalon/Bruno. |

### Gaps to close (this plan)

1. **No trained model file** — `isolation_forest.joblib` absent → endpoint 503s. Must train on synthetic behavioral data + upload.
2. **Wrong feature domain** — existing `features: List[float]` is market-flavored (symbol/interval). Psychology use needs a **behavioral** feature vector (frequency, loss %, emotion). The `features` array is generic, so the ML endpoint is reusable; we add a **new gateway path** so the two concerns don't collide.
3. **No `FeatureExtractor`** — nothing turns order history + emotion logs into a vector.
4. **No `RiskGuardAgent`** — arch doc §4.1 defines it (locks trade on violation); `binance_sandbox.py:226 post_order` has no pre-check hook.
5. **Emotion logs are client-only** — `journal-storage.ts` uses `localStorage`; the server can't read emotion. Needs a `user_psychology_logs` table + ingest endpoint (arch doc §USER_PSYCHOLOGY_LOGS).
6. **No baseline / eval notebook / dataset** — required for PA4.

### Constraint compliance

- **No retrain on prod:** model is trained once in dev, exported to `isolation_forest.joblib`, uploaded via the existing static-weight endpoint. Runtime only calls `.predict()` / `.decision_function()`. ✅
- **No use of real user data for training:** the privacy constraint bars real *TradingClaw-user* data. It does **not** bar public third-party market/DEX data. So training normal-class statistics on public **Hyperliquid** (Kaggle) + **Binance** candles is compliant and preferred (§4.1 hybrid). Synthetic is still used for labeled anomaly rows + the emotion axis. ✅

---

## 1. Data Schema & Feature Engineering

### 1.1 Behavioral feature vector (model input)

Fixed order, 9 features. This vector is the contract between `FeatureExtractor`, the trained model, and the evaluation notebook.

| Idx | Feature | Type | Definition | Harmful signal |
|---|---|---|---|---|
| 0 | `trade_frequency_1h` | float | Orders placed by user in last 60 min | High → overtrading |
| 1 | `time_since_last_trade_sec` | float | Seconds since previous order | Very low → revenge |
| 2 | `loss_streak_count` | float | Consecutive losing closed trades before this order | High → loss chasing |
| 3 | `recent_loss_pct` | float | Realized PnL % over last N=5 trades (negative = loss) | Very negative → revenge |
| 4 | `position_size_ratio` | float | This order notional / user 30-trade avg notional | High → oversizing after loss |
| 5 | `price_deviation_pct` | float | (order price − 1h VWAP) / 1h VWAP × 100 | High + buy → FOMO (chasing pump) |
| 6 | `recent_emotion_score` | float | Mapped from latest journal emotion, 0–1 (see 1.2) | High → greedy/frustrated |
| 7 | `is_buy_after_pump` | float{0,1} | 1 if side=buy and symbol pumped ≥ `PUMP_PCT` in last 1h | 1 → FOMO |
| 8 | `hour_of_day` | float | UTC hour 0–23 (late-night impulsivity proxy) | 0–4 → fatigue trading |

> **Why these:** they operationalize the arch doc's FOMO ("mua khi RSI>70" ≈ features 5,7) and revenge/loss-chasing (features 1,2,3,4). Unsupervised IF isolates rows where several of these are jointly extreme.

### 1.2 Emotion → score mapping

`journal-storage` emotions map to a risk score:

```python
EMOTION_RISK = {
    "greedy":     0.90,
    "frustrated": 0.85,
    "fearful":    0.60,
    "confident":  0.30,
    "neutral":    0.10,
}
# recent_emotion_score = EMOTION_RISK[latest_entry.emotion] (default 0.10 if none)
```

### 1.3 `FeatureExtractor` service (skeleton)

New file: `src/apps/services/feature_extractor.py`

```python
"""Transforms raw order history + emotion logs into the RiskGuard feature vector."""
from __future__ import annotations
from dataclasses import dataclass
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from typing import Sequence

EMOTION_RISK = {"greedy": 0.90, "frustrated": 0.85, "fearful": 0.60,
                "confident": 0.30, "neutral": 0.10}
PUMP_PCT = 3.0          # % 1h move that counts as a "pump"
RECENT_N = 5            # trades in recent_loss_pct window

FEATURE_ORDER = [
    "trade_frequency_1h", "time_since_last_trade_sec", "loss_streak_count",
    "recent_loss_pct", "position_size_ratio", "price_deviation_pct",
    "recent_emotion_score", "is_buy_after_pump", "hour_of_day",
]

@dataclass(frozen=True)
class OrderAttempt:
    symbol: str
    side: str            # "buy" | "sell"
    quantity: Decimal
    price: Decimal       # intended fill / limit / current market price
    now: datetime

class FeatureExtractor:
    def __init__(self, order_repo, psychology_repo, market_data_service):
        self._orders = order_repo
        self._psych = psychology_repo
        self._market = market_data_service

    async def build(self, user_id, attempt: OrderAttempt) -> list[float]:
        history = await self._orders.list_recent(user_id, limit=30)
        vwap_1h, pump_pct_1h = await self._market_context(attempt.symbol, attempt.now)
        emotion = await self._psych.latest_emotion(user_id)

        f = {
            "trade_frequency_1h":        self._freq_1h(history, attempt.now),
            "time_since_last_trade_sec": self._since_last(history, attempt.now),
            "loss_streak_count":         self._loss_streak(history),
            "recent_loss_pct":           self._recent_loss_pct(history, RECENT_N),
            "position_size_ratio":       self._size_ratio(attempt, history),
            "price_deviation_pct":       self._price_dev(attempt.price, vwap_1h),
            "recent_emotion_score":      EMOTION_RISK.get(emotion, 0.10),
            "is_buy_after_pump":         1.0 if (attempt.side == "buy"
                                                 and pump_pct_1h >= PUMP_PCT) else 0.0,
            "hour_of_day":               float(attempt.now.astimezone(timezone.utc).hour),
        }
        return [float(f[name]) for name in FEATURE_ORDER]

    # --- private helpers: pure functions, unit-tested independently ---
    def _freq_1h(self, history, now) -> float: ...
    def _since_last(self, history, now) -> float: ...
    def _loss_streak(self, history) -> float: ...
    def _recent_loss_pct(self, history, n) -> float: ...
    def _size_ratio(self, attempt, history) -> float: ...
    def _price_dev(self, price, vwap) -> float: ...
    async def _market_context(self, symbol, now) -> tuple[float, float]: ...
```

> Keep the helpers **pure and deterministic** — the evaluation notebook re-implements the same math on synthetic rows, so the two must agree. Put shared constants (`EMOTION_RISK`, `PUMP_PCT`, `FEATURE_ORDER`) in one module and import from both.

### 1.4 New persistence — `user_psychology_logs`

New migration `src/db/008_user_psychology_logs.sql` (arch doc §USER_PSYCHOLOGY_LOGS):

```sql
create table if not exists public.user_psychology_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  emotion text not null check (emotion in
    ('greedy','frustrated','fearful','confident','neutral')),
  flag text,                              -- 'fomo' | 'revenge' | null
  order_ids uuid[] not null default '{}', -- orders this flag references
  emotion_score numeric,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists user_psychology_logs_user_idx
  on public.user_psychology_logs (user_id, created_at desc);
```

Add ingest so the frontend journal can sync emotion to the server:
`POST /psychology/logs` (persist emotion) and `GET /psychology/score` (see PA5 use-case 2). Repository `src/apps/repositories/psychology_repository.py` with `latest_emotion(user_id)` and `list_flags(user_id)`.

---

## 2. Architecture & Data Flow

### 2.1 Sequence diagram — Place Order with Anomaly Alert

```
User        Web UI            API (/binance/sandbox/orders)      RiskGuardAgent      FeatureExtractor   ML Gateway (/ml/risk-guard/evaluate)   ML svc (/anomaly/isolation-forest)
 |            |                        |                              |                    |                        |                                   |
 |  submit    |                        |                              |                    |                        |                                   |
 |----------->| POST /orders           |                              |                    |                        |                                   |
 |            |  (confirmed=false)     |                              |                    |                        |                                   |
 |            |----------------------->|  pre_execute_check(user,body)|                    |                        |                                   |
 |            |                        |----------------------------->| build(user,attempt)|                        |                                   |
 |            |                        |                              |------------------->| feature vector [9]     |                                   |
 |            |                        |                              |<-------------------|                        |                                   |
 |            |                        |                              | detect(features) ------------------------->|  POST features                    |
 |            |                        |                              |                    |                        |----- predict/decision_function -->|
 |            |                        |                              |                    |                        |<---- is_anomaly, score -----------|
 |            |                        |                              |<-------------------------------------------|  {is_anomaly,score,severity}      |
 |            |                        |  if anomaly & !confirmed:     | classify FOMO/revenge, persist log        |                                   |
 |            |                        |<--- 409 RISK_ALERT + reasons -|                    |                        |                                   |
 |            |<-- 409 {alert, flag} --|                              |                    |                        |                                   |
 |<- modal ---|  "High-risk order. Confirm?"                          |                    |                        |                                   |
 |  confirm   |                        |                              |                    |                        |                                   |
 |----------->| POST /orders           |                              |                    |                        |                                   |
 |            |  (confirmed=true)      |                              |                    |                        |                                   |
 |            |----------------------->| pre_execute_check → allow (confirmed override, logged)                    |                                   |
 |            |                        |--- create_sandbox_order ----> execute normally                            |                                   |
 |            |<-- 201 order ----------|                              |                    |                        |                                   |
```

**Alert-logic rules (RiskGuardAgent):**
- `is_anomaly == True` AND `confirmed == False` → **block** with HTTP `409` + machine-readable `flag`.
- `flag` classification (post-hoc, for UX; model gives the anomaly, rules label it):
  - `revenge` if `time_since_last_trade_sec` low AND `loss_streak_count ≥ 2`.
  - `fomo` if `is_buy_after_pump == 1` OR `price_deviation_pct` high on a buy.
  - else `behavioral`.
- `confirmed == True` → allow, but persist a `user_psychology_logs` row (`flag`, `order_ids`) for the Tutor agent and the Psychology Score.
- Model unavailable/timeout (`state != available`) → **fail-open** (allow order, no block) so ML downtime never halts trading; log a degraded event.

---

## 3. Code Structure & Implementation (Skeleton)

### 3.1 Files to create / modify

**Create**
- `src/apps/services/feature_extractor.py` — §1.3
- `src/apps/agents/risk_guard_agent.py` — §3.4
- `src/apps/repositories/psychology_repository.py`
- `src/apps/api/routes/psychology.py` — `POST /psychology/logs`, `GET /psychology/score`
- `src/db/008_user_psychology_logs.sql` — §1.4
- `src/ml/train_isolation_forest.py` — trains + exports `isolation_forest.joblib` (§4)
- `src/ml/baseline.py` — Z-score baseline (§3.5)
- `src/ml/features.py` — shared `FEATURE_ORDER`, `EMOTION_RISK`, feature math (imported by extractor + notebook)
- `src/ml/prep_real_data.py` — ETL: reduce Hyperliquid (Kaggle) + Binance klines into the 9-feature normal-class rows (§4.1)
- `notebooks/evaluate_model.ipynb` — §4
- `data/synthetic_behavior.csv` — §4 (blended: real normal + synthetic anomaly)

**Modify**
- `src/apps/schemas/ml.py` — add `RiskGuardEvaluateRequest/Response`.
- `src/apps/services/ml_client.py` — add `evaluate_risk_guard()` (thin wrapper over the existing `/anomaly/isolation-forest` call, reusing `_post_json`).
- `src/apps/api/routes/ml.py` — add `POST /ml/risk-guard/evaluate` (feature-vector-in, verdict-out; testable directly by Katalon).
- `src/apps/api/routes/binance_sandbox.py` — inject RiskGuard pre-check into `post_order` (§3.4); add `confirmed: bool = False` to `SandboxOrderRequest`.
- `src/web/src/features/market/components/order-panel.tsx` — confirm-modal on `409 RISK_ALERT`; add test IDs (§5).

### 3.2 Model init (already in `src/main.py`, no change)

```python
# src/main.py (existing) — static weights, no retrain
ISOLATION_FOREST_PATH = os.path.join(MODELS_DIR, "isolation_forest.joblib")
def init_isolation_forest():
    global isolation_forest_model
    if os.path.exists(ISOLATION_FOREST_PATH):
        isolation_forest_model = joblib.load(ISOLATION_FOREST_PATH)   # load once on startup
```

Ship `isolation_forest.joblib` by either (a) `COPY` into `Dockerfile.ml` under `/app/models/`, or (b) upload post-deploy via `POST /models/upload-isolation-forest` (bruno `06_Upload_Isolation_Forest.bru`). Prefer (a) for reproducible static packaging.

### 3.3 `predict_anomaly` (already in `src/main.py`, no change)

```python
@app.post("/anomaly/isolation-forest")
async def predict_anomaly(request: AnomalyRequest, api_key=Security(get_api_key)):
    features_np = np.array(request.features).reshape(1, -1)
    prediction = isolation_forest_model.predict(features_np)[0]      # -1 anomaly, 1 normal
    is_anomaly = 1 if prediction == -1 else 0
    score = float(isolation_forest_model.decision_function(features_np)[0])
    return {"is_anomaly": is_anomaly, "score": score}
```

> Optional enhancement (for the `severity` field the gateway already parses): also return `severity` = `high` if `score < -0.15`, `medium` if `< -0.05`, else `low`. The gateway falls back to `high` when `is_anomaly` and severity absent, so this is non-breaking.

### 3.4 `RiskGuardAgent` (new)

`src/apps/agents/risk_guard_agent.py`

```python
"""RiskGuardAgent — pre-execution behavioral risk gate (arch doc §4.1)."""
from __future__ import annotations
from dataclasses import dataclass

@dataclass(frozen=True)
class RiskVerdict:
    is_anomaly: bool
    score: float | None
    severity: str
    flag: str | None          # 'fomo' | 'revenge' | 'behavioral' | None
    reasons: list[str]
    degraded: bool            # True when ML unavailable → fail-open

class RiskGuardAgent:
    def __init__(self, feature_extractor, ml_client, psychology_repo):
        self._features = feature_extractor
        self._ml = ml_client
        self._psych = psychology_repo

    async def evaluate(self, user_id, attempt) -> RiskVerdict:
        vector = await self._features.build(user_id, attempt)
        resp = await self._ml.evaluate_risk_guard(vector)     # wraps /anomaly/isolation-forest
        if resp.state != "available":
            return RiskVerdict(False, None, "unknown", None, ["ml_unavailable"], degraded=True)
        flag, reasons = self._classify(vector, resp)
        return RiskVerdict(bool(resp.is_anomaly), _to_float(resp.anomaly_score),
                           resp.severity, flag, reasons, degraded=False)

    async def enforce(self, user_id, attempt, confirmed: bool) -> RiskVerdict:
        verdict = await self.evaluate(user_id, attempt)
        if verdict.is_anomaly:
            await self._psych.log_flag(user_id, verdict.flag,
                                       order_ids=[], overridden=confirmed)
        return verdict   # caller blocks with 409 if verdict.is_anomaly and not confirmed

    @staticmethod
    def _classify(vector, resp) -> tuple[str, list[str]]:
        f = dict(zip(FEATURE_ORDER, vector))
        reasons = []
        if f["is_buy_after_pump"] == 1.0 or f["price_deviation_pct"] > 2.0:
            reasons.append("buying into a pump")
            return "fomo", reasons
        if f["time_since_last_trade_sec"] < 120 and f["loss_streak_count"] >= 2:
            reasons.append("rapid re-entry after losses")
            return "revenge", reasons
        return "behavioral", ["anomalous trading pattern"]
```

Order-route integration (`binance_sandbox.py post_order`):

```python
async def post_order(body: SandboxOrderRequest, user_id=Depends(get_current_user),
                     service: BinanceSandboxService = Depends(_get_service),
                     risk_guard: RiskGuardAgent = Depends(_get_risk_guard)):
    attempt = OrderAttempt(symbol=body.symbol, side=body.side, quantity=body.quantity,
                           price=body.price or await service.mark_price(body.symbol),
                           now=datetime.now(timezone.utc))
    verdict = await risk_guard.enforce(user_id, attempt, confirmed=body.confirmed)
    if verdict.is_anomaly and not body.confirmed:
        raise HTTPException(status_code=409, detail={
            "code": "RISK_ALERT", "flag": verdict.flag, "severity": verdict.severity,
            "score": verdict.score, "reasons": verdict.reasons,
        })
    return await service.create_sandbox_order(user_id, body)
```

### 3.5 Baseline model — Z-score (PA4 comparison, **required**)

`src/ml/baseline.py`

```python
"""Statistical baseline for PA4 comparison: per-feature Z-score anomaly detector."""
from __future__ import annotations
import numpy as np

class ZScoreBaseline:
    """Flags a row anomalous if any feature's |z| exceeds `threshold`.
    Fit on the same 'normal' training set as the Isolation Forest for a fair compare."""
    def __init__(self, threshold: float = 3.0):
        self.threshold = threshold
        self.mean_: np.ndarray | None = None
        self.std_: np.ndarray | None = None

    def fit(self, X: np.ndarray) -> "ZScoreBaseline":
        self.mean_ = X.mean(axis=0)
        self.std_ = X.std(axis=0) + 1e-9
        return self

    def predict(self, X: np.ndarray) -> np.ndarray:
        z = np.abs((X - self.mean_) / self.std_)
        return np.where(z.max(axis=1) > self.threshold, -1, 1)  # -1 anomaly (sklearn convention)

    def score_samples(self, X: np.ndarray) -> np.ndarray:
        z = np.abs((X - self.mean_) / self.std_)
        return -z.max(axis=1)   # lower = more anomalous, mirrors decision_function sign
```

> A second, even simpler baseline (pure rule threshold: `trade_frequency_1h > 8 OR loss_streak_count > 3`) is worth including as a third column — it shows the IF beats naive hand-tuned rules, which is the pedagogical point of PA4.

---

## 4. Evaluation Plan (PA4)

### 4.1 Dataset & experimental setup — **hybrid (real base + synthetic anomaly)**

Isolation Forest is **unsupervised**: the fitted model needs NO labels; only the eval test set needs labels (§4.3 F1/FPR gate). This splits the data into two sourcing tracks, and lets real public data replace the *normal-class* generation while synthetic is confined to *labeled anomaly injection*.

- **Normal-class base statistics — REAL public data (no user data, free, no key):**
  - **Hyperliquid** "Historical Trade Data" (Kaggle, `pradeepjswl/historical-trade-data`): real per-account `account`, `side`, `leverage`, `closedPnL`, `timestamp`. Derive real distributions for features idx 0–4: `trade_frequency_1h`, `time_since_last_trade_sec`, `loss_streak_count`, `recent_loss_pct`, `position_size_ratio` (group by `account`, order by `timestamp`).
  - **Binance** klines `GET https://data-api.binance.vision/api/v3/klines` (public, no key): real candles → real 1h VWAP + pump detection for features idx 5, 7: `price_deviation_pct`, `is_buy_after_pump`. Replaces simulated VWAP/pump math.
  - `recent_emotion_score` (idx 6): no public dataset links trades to an emotion journal (checked — none exist). Stays synthetic via the `EMOTION_RISK` constant (§1.2); benign rows draw neutral/confident. Cheap — a 5-line dict, not a generator.
  - `hour_of_day` (idx 8): real from Hyperliquid `timestamp`.
- **Anomaly-class — SYNTHETIC labeled injection (real data has no FOMO/revenge ground-truth labels; nobody tagged real rows):** inject a few hundred labeled rows in three archetypes so per-class metrics are interpretable:
    - **FOMO:** `is_buy_after_pump=1`, high `price_deviation_pct`, emotion `greedy`.
    - **Revenge:** low `time_since_last_trade_sec`, `loss_streak_count≥2`, negative `recent_loss_pct`, emotion `frustrated`, high `position_size_ratio`.
    - **Overtrading:** high `trade_frequency_1h`, late `hour_of_day`.
- **Assembled set** (`data/synthetic_behavior.csv`, still the §4 deliverable, now blended): ~90% real normal-derived rows / ~10% synthetic anomaly, matching real trading imbalance. `gen_synthetic.py` shrinks to anomaly-only injection + a small ETL step (`prep_real_data.py`) that reduces Hyperliquid+Binance into the 9-feature normal rows.

> **Why hybrid vs full-synthetic:** grounds normal-class variance/correlation in real markets — cuts guesswork tuning cycles and lowers the risk that unrealistic synthetic variance fails the arch-doc gate (F1 > 0.70, FPR < 5%). $ cost identical (both free); the win is engineering hours + model realism. Full synthetic replacement is **not** possible — eval labels have no real ground truth — so anomaly rows stay synthetic.

- **Secondary (optional, market-anomaly angle):** `TommyKwok/binance-top50-main` (HF) for a volume-spike/price-jump sanity check. Superseded for the primary pipeline by the live Binance klines endpoint above; not required for the psychology metric.

**Mock CSV structure** — `data/synthetic_behavior.csv`:

```csv
trade_frequency_1h,time_since_last_trade_sec,loss_streak_count,recent_loss_pct,position_size_ratio,price_deviation_pct,recent_emotion_score,is_buy_after_pump,hour_of_day,label,archetype
1,3600,0,1.2,1.0,0.3,0.10,0,14,0,normal
2,1800,0,-0.5,1.1,0.6,0.30,0,10,0,normal
9,45,3,-8.4,2.7,0.2,0.85,0,2,1,revenge
1,120,0,0.0,1.0,4.5,0.90,1,21,1,fomo
12,30,1,-2.1,1.3,0.9,0.60,0,3,1,overtrading
```
(`label`: 1 = anomaly / harmful, 0 = normal. `archetype` for per-class breakdown only.)

### 4.2 Performance metrics

- **accuracy, precision, recall, F1** (report both per-class and the anomaly-class F1; anomaly-class F1 is the headline vs the arch doc threshold **F1 > 0.70**).
- **FPR** (arch doc threshold **< 5%**) — cost of false alarms; a false block annoys a trading user.
- **Latency** (arch doc threshold **< 50 ms**) — time `predict()` + `decision_function()` per row.
- **Business cost** — weighted confusion cost:
  `cost = C_FN · FN + C_FP · FP`, with `C_FN = 10` (missed harmful trade → user loses money) and `C_FP = 1` (false alarm → mild friction). Report total and per-model; lower wins.

### 4.3 `evaluate_model.ipynb` structure

```
notebooks/evaluate_model.ipynb
 1. Setup           import sklearn, pandas, numpy, matplotlib, seaborn, time; from src.ml.features import FEATURE_ORDER; from src.ml.baseline import ZScoreBaseline
 2. Load data       df = pd.read_csv("data/synthetic_behavior.csv"); X = df[FEATURE_ORDER]; y = df["label"]
                    train/test split — fit unsupervised models on NORMAL-only train, evaluate on mixed test
 3. Train models    IsolationForest(n_estimators=200, contamination=0.10, random_state=42).fit(X_train_normal)
                    ZScoreBaseline(threshold=3.0).fit(X_train_normal)
                    rule_baseline (vectorized threshold function)
 4. Predict         map sklearn (-1/1) → (1/0) anomaly labels for all three models
 5. Metrics table   precision_recall_fscore_support, accuracy, FPR = FP/(FP+TN),
                    business_cost = 10*FN + 1*FP, latency via time.perf_counter loop (mean ms/row)
 6. Charts          - confusion matrix (seaborn heatmap) per model
                    - grouped bar: Precision/Recall/F1 across the 3 models
                    - business-cost bar
                    - anomaly-score histogram (IF decision_function, normal vs anomaly)
 7. Export          write results_table.csv + PNGs to docs/evaluation/isolation-forest/
                    export the fitted IF: joblib.dump(if_model, "src/main models/isolation_forest.joblib")
 8. Threshold gate  assert anomaly-class F1 > 0.70 and FPR < 0.05  (fail the cell if not met)
```

**Comparison table (shape to fill in the notebook + report):**

| Model | Precision | Recall | F1 (anomaly) | FPR | Business cost | Latency (ms) |
|---|---|---|---|---|---|---|
| Rule threshold (baseline 1) | … | … | … | … | … | … |
| Z-score (baseline 2) | … | … | … | … | … | … |
| **Isolation Forest** | … | … | **… (>0.70)** | **… (<0.05)** | … | … (<50) |

### 4.4 Environment setup (report this in PA4)

- **Machine:** the dev laptop used (e.g., CPU model, cores, RAM, OS = Windows 10). IF is CPU-only; no GPU needed.
- **Tools:** Python 3.12, `scikit-learn`, `numpy`, `pandas`, `matplotlib`, `seaborn`, `joblib`, Jupyter. Pin versions in `requirements-ml.txt` (already present) + a `requirements-eval.txt` for notebook-only deps.
- **Repro:** `random_state=42` everywhere; commit `synthetic_behavior.csv` + the anomaly generator `src/ml/gen_synthetic.py` + the real-data ETL `src/ml/prep_real_data.py`. Pin the Kaggle dataset slug/version (`pradeepjswl/historical-trade-data`) and the Binance klines query params (symbol/interval/time range) in the ETL so the real base is reproducible. Cache raw pulls under `data/raw/` (git-ignored); commit only the reduced blended CSV.

### 4.5 Result reports & Model Evaluation Document location

- Tables + figures exported to **`docs/evaluation/isolation-forest/`** (`results_table.csv`, `confusion_matrix_if.png`, `metrics_bar.png`, `business_cost.png`).
- The filled **Model Evaluation Template** document → **`docs/document/SE4AI Model Evaluation - Isolation Forest.docx`** (mirrors the existing `docs/document/` convention). Cross-link it from `docs/backend/architecture/ml-models.md`.

---

## 5. Testing & Verification Plan (PA4 + PA5)

### 5.1 Katalon-friendly hooks

**Backend endpoints** (direct API testing, no UI needed):
- `POST /ml/risk-guard/evaluate` — body `{ "features": [9 floats] }` → `{ is_anomaly, score, severity, flag }`. Deterministic; ideal Katalon Web Service test object.
- `POST /binance/sandbox/orders` with `confirmed:false` → expect `409 {code:"RISK_ALERT"}` on a FOMO vector; `confirmed:true` → `201`.
- `GET /psychology/score` → psychology score for use-case 2.

**Frontend test IDs** (add to `order-panel.tsx` and the alert modal):
- `data-testid="order-submit-btn"`
- `data-testid="risk-alert-modal"`
- `data-testid="risk-alert-flag"` (text: `FOMO` / `Revenge`)
- `data-testid="risk-alert-confirm-btn"`, `data-testid="risk-alert-cancel-btn"`
- `data-testid="psychology-score-value"` on the psychology/report panel

### 5.2 Test data for automation

- **Deterministic fixture vectors** in `bruno/` + a Katalon data file (CSV) with known-label rows drawn from §4.1 archetypes, e.g.:
  - `fomo_vector` = `[1,120,0,0.0,1.0,4.5,0.90,1,21]` → expect `is_anomaly:1, flag:"fomo"`.
  - `revenge_vector` = `[9,45,3,-8.4,2.7,0.2,0.85,0,2]` → expect `is_anomaly:1, flag:"revenge"`.
  - `normal_vector` = `[1,3600,0,1.2,1.0,0.3,0.10,0,14]` → expect `is_anomaly:0`.
- Seed a test user with a scripted order history via the sandbox API so the `FeatureExtractor` produces the target vectors end-to-end (integration path).

### 5.3 Test Plan — 2 use-cases, ≥2 scenarios each

**Use-case A: Place Order with Anomaly Alert**

| ID | Scenario | Steps | Pass criteria |
|---|---|---|---|
| A1 | FOMO detected, user cancels | Seed pump + greedy emotion; submit buy | `409 RISK_ALERT`, modal shows `FOMO`, order NOT created |
| A2 | FOMO detected, user confirms | As A1, click confirm | 2nd request `confirmed:true` → `201`; `user_psychology_logs` row written with `overridden` |
| A3 | Revenge trade detected | Seed 3-loss streak, rapid re-entry; submit | `409`, flag `revenge` |
| A4 | Normal order passes | Neutral emotion, low frequency; submit | `201` directly, NO modal |
| A5 | ML service down → fail-open | Stop ML svc; submit risky order | `201` (degraded), no block, degraded event logged |

**Use-case B: View Psychology Score**

| ID | Scenario | Steps | Pass criteria |
|---|---|---|---|
| B1 | Score reflects clean history | Fresh user, all normal trades | `GET /psychology/score` high (e.g. ≥ 80), `psychology-score-value` rendered |
| B2 | Score drops after flags | Trigger A1/A3 flags | Score lower than B1; flag list includes `fomo`,`revenge` |
| B3 | Empty state | New user, no journal/orders | Score = neutral default, no crash |
| B4 | Score API auth | Call without JWT | `401` |

### 5.4 Verify FOMO caught / Normal passes (acceptance)

- **FOMO caught:** integration test drives `fomo_vector` through `/ml/risk-guard/evaluate` → `is_anomaly:1`; and the full order path returns `409` with `flag:"fomo"`. Unit test asserts `_classify` returns `fomo` for that vector.
- **Normal passes:** `normal_vector` → `is_anomaly:0`; order path returns `201` with no modal. Regression: 30 sampled normal fixtures must yield FPR < 5% (mirrors the PA4 gate at test time).

---

## 6. Task Segmentation by Milestone (PA4 then PA5)

> Fill in your actual PA4 / PA5 due dates. Ordering assumes PA4 (model + evaluation) lands before PA5 (testing + automation).

### Phase 1 — Feature & data foundation (pre-PA4)
1. `src/ml/features.py` (shared constants + math).
2. `src/ml/prep_real_data.py` — pull Hyperliquid (Kaggle) + Binance klines, reduce to 9-feature normal rows (§4.1).
3. `src/ml/gen_synthetic.py` — anomaly-only injection (FOMO/revenge/overtrading) + emotion axis; blend with real normal rows → `data/synthetic_behavior.csv`.
4. `src/ml/baseline.py` (Z-score + rule).
5. Migration `008_user_psychology_logs.sql` + `psychology_repository.py`.

### Phase 2 — Model & Evaluation (**PA4 deliverable**)
6. `notebooks/evaluate_model.ipynb` → metrics table + charts + confusion matrices.
7. Train + export `isolation_forest.joblib`; verify F1 > 0.70, FPR < 5%, latency < 50 ms.
8. Export figures to `docs/evaluation/isolation-forest/`; fill Model Evaluation doc in `docs/document/`.
9. Upload model to ML svc (`06_Upload_Isolation_Forest.bru`) or `COPY` into `Dockerfile.ml`.

### Phase 3 — Runtime integration (bridge)
10. `FeatureExtractor` service + unit tests for each helper.
11. `RiskGuardAgent` + `evaluate_risk_guard()` client wrapper + `POST /ml/risk-guard/evaluate`.
12. Wire pre-check into `binance_sandbox.py post_order`; add `confirmed` field.
13. `POST /psychology/logs`, `GET /psychology/score`; sync journal emotion from frontend.

### Phase 4 — UI & Automation (**PA5 deliverable**)
14. `order-panel.tsx` confirm-modal + `data-testid` hooks; psychology score panel.
15. Bruno requests for the new endpoints; Katalon data files (fixture vectors).
16. Katalon test suites for Use-cases A & B (test cases A1–A5, B1–B4).
17. CI: run pytest (feature/agent/route) in `backend.yml`; document Katalon run in `docs/testing/test-plan.md`.

---

## 7. Risks & Notes

- **Emotion data availability:** if journal stays client-only, `recent_emotion_score` degrades to the default 0.10 server-side. Phase 3 step 13 (emotion sync) is what makes the emotion feature real — until then the model still works on the 8 behavioral features.
- **Cold-start users:** with < 5 trades, history-derived features are weak. Return `severity:"low"` and prefer fail-open; don't block a user's first trades.
- **Static-weight fidelity:** the exact `isolation_forest.joblib` evaluated in the notebook must be the artifact deployed — hash it and record the hash in the eval doc for traceability (no retrain, ever, per arch §6.1).
- **Real-data feature alignment (hybrid, §4.1):** Hyperliquid/Binance give real *market/order* fields but NOT TradingClaw's exact schema — the ETL (`prep_real_data.py`) must map their fields onto `FEATURE_ORDER` using the *same* pure math as `src/ml/features.py`, or real vs synthetic rows won't be comparable. `recent_emotion_score` has no real source → synthetic even in "normal" rows; document this as the one non-real axis in the eval doc. Pin the Kaggle version + Binance query so the base is reproducible.
- **Two anomaly concerns share one endpoint:** the ML `/anomaly/isolation-forest` is generic (`features: List[float]`). Keep the *behavioral* model as its own joblib if you also want a *market* IF later — load them under distinct paths and route via distinct gateway endpoints.

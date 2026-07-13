# Model Evaluation

This document describes how the four models used in TradingClaw are evaluated, the exact
data sources each evaluation consumes, how to download that data, and how to reproduce every
result yourself.

The Isolation Forest evaluation is a Jupyter notebook under [`notebooks/`](../../notebooks/);
the other three are standalone scripts under [`eval_workspace/`](../../eval_workspace/).
Generated metrics, tables, and figures are written under [`docs/evaluation/`](.) — one
subfolder per model (`isolation-forest/`, `finbert/`, `kronos/`, `llama/`).

| Model | Task | Dataset | Provider / access | API key |
| --- | --- | --- | --- | --- |
| **Isolation Forest** (`isolation_forest.joblib`) | Behavioral anomaly detection | Synthetic behavior CSV | Generated locally (no network) | none |
| **FinBERT** (`ProsusAI/finbert`) | Financial sentiment (3-class) | Financial PhraseBank | Hugging Face Datasets | none |
| **Kronos** (`NeoQuasar/Kronos-base`) | K-line / OHLCV forecasting | Binance klines (BTC/ETH/SOL) | Binance public REST API | none |
| **Llama** (`llama-3.1-8b-instant`) | Financial QA + explainability | FinQA | Groq API + Hugging Face Datasets | `GROQ_API_KEY` |

---

## Prerequisites

Use the conda `DeepML` environment (the notebook kernel and the ML source both assume it):

```bash
conda activate DeepML
```

The Isolation Forest evaluation uses the ML + plotting deps:

```bash
pip install -r src/requirements-ml.txt      # scikit-learn, numpy, pandas, joblib
pip install -r requirements-eval.txt        # matplotlib, seaborn, jupyter, nbconvert, python-docx
```

The FinBERT / Kronos / Llama scripts additionally need:

```bash
pip install datasets transformers torch nltk requests huggingface_hub
```

Verify the environment:

```bash
python eval_workspace/_depcheck.py
```

The `eval_workspace/` scripts are run **from the repository root**. They cache Hugging Face
downloads in `./.hf_cache` (set via `HF_HOME`) and are git-ignored.

---

## 1. Isolation Forest — Behavioral anomaly detection

**Notebook:** [`notebooks/evaluate_model.ipynb`](../../notebooks/evaluate_model.ipynb)
**Outputs:** [`docs/evaluation/isolation-forest/`](isolation-forest/)

### Data source

**Synthetic behavior dataset** — [`data/synthetic_behavior.csv`](../../data/synthetic_behavior.csv).
This is **not** an external download: it is generated locally and deterministically (seed 42)
by [`src/ml/gen_synthetic.py`](../../src/ml/gen_synthetic.py), which simulates the raw
order / PnL / emotion / market event stream of 500 normal traders + 70 pathological sessions
over a 14-day window, then computes the 9-feature vector with the *exact same scalar math* as
production ([`src/ml/features.py`](../../src/ml/features.py)). Simulating the event stream
(not the feature vector directly) is deliberate — it forces realistic correlations, temporal
autocorrelation, and fat tails, so the anomaly problem is non-trivial.

- **Origin:** self-generated, offline. No network, no API key, no third-party dataset or license.
- **Size:** ~6,834 rows, ~10.5% anomalies.
- **Labels:** `0` = normal, `1` = anomalous.
- **Archetypes** (`archetype` column): `normal` (~6,117), `fomo` (~265), `overtrading` (~346),
  `revenge` (~106). The three anomalous archetypes are the normal simulation with generative
  parameters perturbed into pathological patterns.

**Schema** — 11 columns (9 features + label + archetype), one row per behavioral snapshot:

| Column | Type | Meaning |
| --- | --- | --- |
| `trade_frequency_1h` | int | Trades placed in the trailing 1 hour |
| `time_since_last_trade_sec` | int | Seconds since the previous trade |
| `loss_streak_count` | int | Consecutive losing trades ending at "now" |
| `recent_loss_pct` | float | Mean realized PnL% over the last 5 closed trades (negative = loss) |
| `position_size_ratio` | float | This order's notional ÷ user's rolling average notional |
| `price_deviation_pct` | float | Order price deviation from 1h VWAP, in % |
| `recent_emotion_score` | float | Journal emotion mapped to risk in [0,1] (greedy 0.90 … neutral 0.10) |
| `is_buy_after_pump` | 0/1 | 1 = a buy chasing a symbol that pumped ≥ 3% in 1h |
| `hour_of_day` | int | UTC hour 0–23 (late-night impulsivity proxy) |
| `label` | 0/1 | 0 = normal, 1 = anomalous (ground truth) |
| `archetype` | str | `normal` / `fomo` / `overtrading` / `revenge` |

The 9 feature columns are the frozen model-input contract (`FEATURE_ORDER` in
[`src/ml/features.py`](../../src/ml/features.py)) — the order is part of the contract and
must not change without retraining. Baselines the model must beat live in
[`src/ml/baseline.py`](../../src/ml/baseline.py) (`ZScoreBaseline`, `rule_baseline`).

### How to "download"

Nothing to download — regenerate the dataset locally:

```bash
conda activate DeepML
python -m src.ml.gen_synthetic      # writes data/synthetic_behavior.csv (deterministic)
```

The generator runs a built-in `assert_realism()` check and fails if class balance,
correlations, or class separability are unrealistic.

### Run

Open [`notebooks/evaluate_model.ipynb`](../../notebooks/evaluate_model.ipynb) with the
`DeepML` kernel and run all cells (or `jupyter nbconvert --to notebook --execute`). It trains
`IsolationForest(n_estimators=200, contamination=0.05, random_state=42)`, compares against the
z-score and rule baselines on a 30% stratified test split, and exports the deployable model to
`src/models/isolation_forest.joblib`. Gate: anomaly-class F1 > 0.70, FPR < 0.05, latency
< 50 ms. Produces: `results_table.csv`, `confusion_matrix_if.png`, `metrics_bar.png`,
`business_cost.png`, `score_histogram.png`.

---

## 2. FinBERT — Financial sentiment

**Script:** [`eval_workspace/finbert_eval.py`](../../eval_workspace/finbert_eval.py)
**Outputs:** [`docs/evaluation/finbert/`](finbert/)

### Data source

**Financial PhraseBank** (Malo et al., 2014) — finance-news sentences from LexisNexis,
hand-labeled for sentiment by 16 annotators with finance backgrounds.

- **Primary source:** Hugging Face dataset [`takala/financial_phrasebank`](https://huggingface.co/datasets/takala/financial_phrasebank).
- **Fallback mirror** (script-free parquet, used automatically if the primary fails):
  [`descartes100/enhanced-financial-phrasebank`](https://huggingface.co/datasets/descartes100/enhanced-financial-phrasebank).
- **Config used:** `sentences_50agree` (sentences where ≥50% of annotators agree). The dataset
  ships four agreement-level configs — `sentences_50agree` (~4,846 rows), `sentences_66agree`
  (~4,217), `sentences_75agree` (~3,453), `sentences_allagree` (~2,264). Only `sentences_50agree`
  is loaded here.
- **License:** CC BY-NC-SA 3.0 (research / non-commercial).
- **Model weights under test:** [`ProsusAI/finbert`](https://huggingface.co/ProsusAI/finbert)
  (BERT fine-tuned on PhraseBank; note its native label order is positive/negative/neutral and
  the script remaps it to negative/neutral/positive).
- **Baselines (no download):** Majority class, TF-IDF + Logistic Regression (trained on the
  train split), VADER (NLTK `vader_lexicon`, auto-downloaded on first run).

**Schema** — one row per sentence:

| Field | Type | Meaning |
| --- | --- | --- |
| `sentence` | str | The finance-news sentence |
| `label` | ClassLabel | `0` = negative, `1` = neutral, `2` = positive |

Split: the script does its own 80/20 stratified split (seed 42) — the dataset itself ships a
single `train` split only.

### How to download

No manual step. The dataset and model are fetched automatically by `datasets.load_dataset`
and `transformers.from_pretrained` on first run. The exact copy used is saved to
[`docs/evaluation/finbert/phrasebank_used.csv`](finbert/phrasebank_used.csv) for
reproducibility.

If `takala/financial_phrasebank` fails to load (it ships a loading script requiring
`trust_remote_code`), the script falls back to the mirror automatically. To pre-download
manually:

```python
from datasets import load_dataset
load_dataset("takala/financial_phrasebank", "sentences_50agree", trust_remote_code=True)
```

### Run

```bash
python eval_workspace/finbert_eval.py
```

Produces: `results_table.csv`, `finbert_classification_report.txt`, `macro_f1_bar.png`,
`confusion_matrix_finbert.png`, `finbert_per_class.png`. 80/20 stratified split, seed 42.
Metric: macro-F1 (target 0.80).

---

## 3. Kronos — K-line forecasting

**Script:** [`eval_workspace/kronos_eval.py`](../../eval_workspace/kronos_eval.py)
**Outputs:** [`docs/evaluation/kronos/`](kronos/)

### Data source

**Binance klines (candlesticks)** — live OHLCV bars pulled from the Binance public market-data
REST API. This is the only evaluation whose data is **not archived** — it is fetched fresh
each run, so it is not deterministic across days.

- **Endpoint:** `GET /api/v3/klines`, tried in order against three hosts:
  `https://data-api.binance.vision`, `https://api.binance.com`, `https://api1.binance.com`.
- **Query:** `symbol` ∈ {`BTCUSDT`, `ETHUSDT`, `SOLUSDT`}, `interval=1h`, `limit=1000`
  (1,000 hourly bars per symbol ≈ 42 days of history ending "now").
- **Auth:** none — public market-data endpoint, **no API key**.
- **Model code:** [`shiyu-coder/Kronos`](https://github.com/shiyu-coder/Kronos) (cloned locally into `eval_workspace/Kronos`).
- **Model weights:** [`NeoQuasar/Kronos-Tokenizer-base`](https://huggingface.co/NeoQuasar/Kronos-Tokenizer-base)
  and [`NeoQuasar/Kronos-base`](https://huggingface.co/NeoQuasar/Kronos-base) (Hugging Face, auto).

**Response schema** — each kline is a 12-element array; the script keeps the fields below and
casts them to float:

| Index | Raw field | Used as |
| --- | --- | --- |
| 0 | Open time (ms) | `timestamps` |
| 1 | Open | `open` |
| 2 | High | `high` |
| 3 | Low | `low` |
| 4 | Close | `close` |
| 5 | Volume | `volume` |
| 7 | Quote asset volume | `amount` |
| 6, 8–11 | Close time, trade count, taker volumes, ignore | discarded |

> **Note:** the Binance API is geo-blocked in some regions. If all three hosts fail, run from
> an allowed region or via a proxy. `data-api.binance.vision` is the most widely reachable.

### How to download

The model **code** is not vendored (it is git-ignored). Clone it into `eval_workspace/Kronos`
before running:

```bash
git clone https://github.com/shiyu-coder/Kronos.git eval_workspace/Kronos
```

Model **weights** and market **data** download automatically at runtime (weights from Hugging
Face, klines from Binance). Smoke test the full path first:

```bash
python eval_workspace/kronos_smoke.py   # fetches 500 BTC bars + loads model + 1 forecast
```

### Run

```bash
python eval_workspace/kronos_eval.py
```

30 rolling windows per symbol, lookback 256 bars, 8-step horizon, 3 samples per forecast,
CPU. Produces: `results_table.csv`, `summary.json`, `mda_bar.png`,
`kronos_forecast_example.png`. Metric: Mean Directional Accuracy (target 0.60, random 0.50),
benchmarked against momentum and always-up baselines.

---

## 4. Llama — Financial QA & explainability

**Script:** [`eval_workspace/llama_eval.py`](../../eval_workspace/llama_eval.py)
**Outputs:** [`docs/evaluation/llama/`](llama/)

### Data source

**FinQA** (Chen et al., EMNLP 2021) — numerical question-answering over S&P 500 earnings
reports; each item pairs a hybrid context (narrative text + a financial table) with a question
whose answer requires multi-step numerical reasoning.

- **Source:** Hugging Face dataset [`dreamerdeo/finqa`](https://huggingface.co/datasets/dreamerdeo/finqa).
- **Split used:** `test` (~1,147 items; the full dataset is ~8,281 QA pairs split
  train ~6,251 / dev ~883 / test ~1,147). The script samples **25 items** from the test split
  with seed 42.
- **License:** MIT.
- **Inference provider:** **Groq API** (`https://api.groq.com/openai/v1/chat/completions`),
  OpenAI-compatible chat-completions. Requires a free `GROQ_API_KEY`.
- **Models:**
  - Target under test: `llama-3.1-8b-instant`
  - Baseline: `meta-llama/llama-4-scout-17b-16e-instruct`
  - Judge (LLM-as-a-Judge): `llama-3.3-70b-versatile`

**Item fields used** by the evaluation:

| Field | Type | Meaning |
| --- | --- | --- |
| `pre_text` | list[str] | Narrative text before the table |
| `table` | list[list[str]] | The financial table (rows of cells) |
| `post_text` | list[str] | Narrative text after the table |
| `question` | str | The question to answer |
| `answer` | str | Gold final answer (numeric; graded within ±2%) |
| `gold_evidence` | list[str] | Supporting facts, given to the judge as reference |

### How to download

FinQA downloads automatically via `datasets.load_dataset`. The Groq key must be set as an
environment variable — get a free key at <https://console.groq.com/keys>:

```bash
# Linux / macOS
export GROQ_API_KEY="gsk_..."
# Windows PowerShell
$env:GROQ_API_KEY = "gsk_..."
```

Smoke test connectivity and model availability first:

```bash
python eval_workspace/groq_smoke.py
```

### Run

```bash
python eval_workspace/llama_eval.py
```

For each item, the target and baseline models answer; the judge scores **Faithfulness** (1–5,
target 3.5) and **Clarity** (1–5, target 4.0); final numeric answers are graded for accuracy
(±2%). Produces: `results_table.csv`, `summary.json`, `records_*.json`,
`faith_clarity_bar.png`, `target_score_dist.png`, `answer_accuracy.png`.

---

## Reproducing everything

```bash
# from repo root
conda activate DeepML
pip install -r src/requirements-ml.txt -r requirements-eval.txt
pip install datasets transformers torch nltk requests huggingface_hub
git clone https://github.com/shiyu-coder/Kronos.git eval_workspace/Kronos
export GROQ_API_KEY="gsk_..."          # PowerShell: $env:GROQ_API_KEY="gsk_..."

python -m src.ml.gen_synthetic         # regenerate Isolation Forest dataset
# then run notebooks/evaluate_model.ipynb (DeepML kernel) for Isolation Forest
python eval_workspace/finbert_eval.py  # ~ minutes, CPU
python eval_workspace/kronos_eval.py   # ~ minutes, CPU, needs internet to Binance
python eval_workspace/llama_eval.py    # ~ minutes, needs GROQ_API_KEY
```

Results are written under `docs/evaluation/<model>/`. Isolation Forest and FinBERT are fully
deterministic (fixed seed + static/synthetic dataset); Kronos and Llama depend on live data /
hosted models and will vary between runs.

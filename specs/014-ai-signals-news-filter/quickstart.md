# Quickstart: AI Signals & News Filtering (Spec 014)

## 1) Prerequisites

- Python 3.12+ backend environment ready
- Optional isolated Python 3.10+ environment or container for Kronos if its dependencies conflict with the backend venv
- Backend dependencies installed
- Supabase/PostgreSQL available
- Valid `.env` with `LIVE_TRADING_ENABLED=false`
- Real provider configuration for market data, Kronos model assets, backend LLM provider, and news/social sources
- Frontend configured with `VITE_API_URL`, `VITE_WS_URL`, `VITE_ENABLE_MOCKS=false`, and an authenticated session flow

## 2) Configure Real Provider Environment

The exact secret values belong in `.env` or deployment secrets, never in source,
docs, frontend `VITE_*` variables, or test fixtures.

```env
LIVE_TRADING_ENABLED=false
AI_DEMO_DATA_ENABLED=false
VITE_ENABLE_MOCKS=false

# Read-only market data for AI inference
MARKET_DATA_PROVIDER=binance_spot_public
BINANCE_MARKET_DATA_BASE_URL=https://api.binance.com

# Kronos local runtime
KRONOS_RUNTIME=local
KRONOS_REPO_PATH=<absolute-path-to-cloned-Kronos-repo>
KRONOS_TOKENIZER_ID=NeoQuasar/Kronos-Tokenizer-base
KRONOS_MODEL_ID=NeoQuasar/Kronos-small
KRONOS_DEVICE=auto
KRONOS_MAX_CONTEXT=512
KRONOS_PRED_LEN=24
KRONOS_SIGNAL_MIN_CONFIDENCE=0.55
KRONOS_SIGNAL_THRESHOLD_PCT=0.01

# Backend-only LLM provider
LLM_DEFAULT_PROVIDER=<groq|openrouter|gemini|openai>
GROQ_API_KEY=<server-only-if-used>
OPENROUTER_API_KEY=<server-only-if-used>
GEMINI_API_KEY=<server-only-if-used>
OPENAI_API_KEY=<server-only-if-used>

# News/social providers
VIETSTOCK_RSS_URL=https://en.vietstock.vn/rss
REUTERS_PROVIDER=lseg
LSEG_API_KEY=<server-only-if-used>
LSEG_API_SECRET=<server-only-if-used>
X_BEARER_TOKEN=<server-only-if-used>
REDDIT_CLIENT_ID=<server-only-if-used>
REDDIT_CLIENT_SECRET=<server-only-if-used>
REDDIT_USER_AGENT=TradingClaw/014-ai-signals-news-filter
NEWS_DAILY_CRON_HOUR=6
NEWS_DAILY_CRON_MINUTE=0
NEWS_CRAWL_MAX_ITEMS_PER_SOURCE=50
```

## 3) Prepare Kronos Locally

```bash
# Clone outside src/apps to keep TradingClaw code ownership clean.
git clone https://github.com/shiyu-coder/Kronos.git ../Kronos
cd ../Kronos

# Use an isolated environment if the backend venv has dependency conflicts.
python -m venv .venv-kronos
source .venv-kronos/bin/activate
pip install -r requirements.txt

# Optional smoke import from the Kronos README pattern.
python - <<'PY'
from model import Kronos, KronosTokenizer, KronosPredictor
tokenizer = KronosTokenizer.from_pretrained("NeoQuasar/Kronos-Tokenizer-base")
model = Kronos.from_pretrained("NeoQuasar/Kronos-small")
predictor = KronosPredictor(model, tokenizer, max_context=512)
print("Kronos runtime ready:", type(predictor).__name__)
PY
```

Kronos input must be a pandas DataFrame with `open`, `high`, `low`, `close`,
and optional `volume`/`amount`, plus historical and future timestamp series.
Keep lookback at or below 512 for the selected tokenizer/model path.

## 4) Run Backend

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

## 5) Apply Database Migration

```bash
psql "$DATABASE_URL" -f src/db/005_signals_news_pipeline.sql
```

## 6) Run Real-Provider Pipelines

These runs must use configured real providers. Do not pass fixture, seed, mock,
or demo flags for acceptance/demo validation.

```bash
python -m src.apps.services.kronos_signal_service --asset BTCUSDT --timeframe 1h --once
python -m src.apps.services.news_summary_service --summary-type DAILY --once
```

## 7) Validate API Contracts

```bash
# list recent real-provider signals
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/signals?asset_symbol=BTCUSDT&limit=5" | python -m json.tool

# get explanation
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/signals/<signal_id>/explanation" | python -m json.tool

# preview sandbox order
curl -X POST -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"quantity":0.01,"order_type":"MARKET"}' \
  "http://localhost:8000/api/v1/signals/<signal_id>/order-preview" | python -m json.tool

# latest real-provider summary
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/news/summaries/latest?summary_type=DAILY" | python -m json.tool
```

Expected:

- signal records include `source_provider`, `source_timestamp`, `ingested_at`, and `source_mode=LIVE_PROVIDER`
- news summary items include source attribution and canonical provider identifiers/URLs
- unavailable or stale providers return limited/unavailable states instead of demo content
- order preview returns sandbox-only warning and never submits a live exchange order

## 8) Run Tests

Default tests remain offline and deterministic:

```bash
python -m pytest src/apps/tests/services/test_kronos_signal_service.py -v
python -m pytest src/apps/tests/services/test_signal_explainer_service.py -v
python -m pytest src/apps/tests/services/test_news_crawler_service.py -v
python -m pytest src/apps/tests/services/test_news_dedup_service.py -v
python -m pytest src/apps/tests/services/test_news_summary_service.py -v
python -m pytest src/apps/tests/api/test_signal_routes.py -v
python -m pytest src/apps/tests/api/test_news_routes.py -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

Opt-in real-provider checks:

```bash
RUN_PROVIDER_CONTRACT_TESTS=1 python -m pytest src/apps/tests/integration/test_signal_provider_contract.py -v
RUN_PROVIDER_CONTRACT_TESTS=1 python -m pytest src/apps/tests/integration/test_news_provider_contract.py -v
```

Skipped provider-contract tests do not satisfy acceptance/demo validation.

Frontend:

```bash
cd src/web
npm test -- --run src/features/dashboard/dashboard-api.test.ts src/features/dashboard/components/dashboard-chart-card.test.tsx src/features/dashboard/components/signal-explanation-panel.test.tsx src/features/dashboard/components/signal-order-dialog.test.tsx src/features/dashboard/components/morning-briefing-card.test.tsx
npm run build
```

## 9) Frontend Verification

```bash
cd src/web
npm install
npm run dev
```

Manual checks:

- Dashboard renders BUY/SELL signal markers only from real provider-sourced market data
- Signal cards show source attribution/freshness
- "Why?" panel returns Vietnamese explanation or fallback copy
- Order preview shows sandbox mode warning
- Morning briefing shows 1-5 deduplicated real provider items with source attribution, sentiment, and fact score
- Spike summary appears in Dashboard feed when a spike run is available
- Mock/demo/fixture content is not published in normal runtime mode

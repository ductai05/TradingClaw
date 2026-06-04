# Quickstart: AI Signals & News Filtering (Spec 014)

## 1) Prerequisites
- Python 3.12+ environment ready
- Backend dependencies installed
- Valid `.env` with `LIVE_TRADING_ENABLED=false`
- Frontend configured with `VITE_API_URL` and authenticated session flow

## 2) Run backend

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

## 3) Apply database migration

```bash
# after implementation adds migration file
psql "$DATABASE_URL" -f src/db/005_signals_news_pipeline.sql
```

## 4) Trigger local signal/news pipelines

```bash
# local demo entry points; production inference/crawlers use configured adapters
python -m src.apps.services.kronos_signal_service --asset BTCUSDT --once
python -m src.apps.services.news_summary_service --summary-type DAILY --once
```

## 5) Validate API contracts

```bash
# list recent signals
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/signals?asset_symbol=BTCUSDT&limit=5"

# get explanation
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/signals/<signal_id>/explanation"

# preview sandbox order
curl -X POST -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"quantity":0.01,"order_type":"MARKET"}' \
  "http://localhost:8000/api/v1/signals/<signal_id>/order-preview"

# latest summary
curl -H "Authorization: Bearer ${JWT}" \
  "http://localhost:8000/api/v1/news/summaries/latest?summary_type=DAILY"
```

## 6) Run tests

```bash
python -m pytest src/apps/tests/test_signal_services.py -v
python -m pytest src/apps/tests/test_signal_routes.py -v
python -m pytest src/apps/tests/test_news_pipeline.py -v
python -m pytest src/apps/tests/test_news_routes.py -v
python -m pytest src/apps/tests/services/test_kronos_signal_service.py -v
python -m pytest src/apps/tests/api/test_signal_routes.py -v

cd src/web
npm test -- --run src/features/dashboard/dashboard-api.test.ts src/features/dashboard/components/dashboard-chart-card.test.tsx src/features/dashboard/components/signal-explanation-panel.test.tsx src/features/dashboard/components/signal-order-dialog.test.tsx src/features/dashboard/components/morning-briefing-card.test.tsx
npm run build
```

## 7) Frontend verification

```bash
cd src/web
npm install
npm run dev
```

Manual checks:
- Dashboard renders BUY/SELL signal markers
- "Why?" panel returns Vietnamese explanation
- Order preview shows sandbox mode warning
- Morning briefing shows 3-5 deduplicated items with sentiment/fact score
- Spike summary appears in Dashboard feed (no Telegram/push behavior)

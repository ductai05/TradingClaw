# TradingClaw

SE4AI-TradingClaw: AI agents analyze stock markets and financial transactions.

Contributors:

- Đinh Đức Tài - 23122013
- Đinh Đức Anh Khoa - 23122001
- Nguyễn Lê Hoàng Trung - 23122004
- Mai Đức Minh Huy - 23122008
- Lê Hoàng Minh Huy - 230122033

Course: CSC10011 - Software Engineering for Artificial Intelligence, AI23@HCMUS, VNUHCM

## Model Evaluation

TradingClaw uses four models: **Isolation Forest** (behavioral anomaly detection), **FinBERT**
(financial sentiment), **Kronos** (K-line forecasting), and **Llama** (financial QA &
explainability). You can reproduce every evaluation yourself — data sources, download
instructions, and per-model run commands are documented in
[docs/evaluation/EVALUATION.md](docs/evaluation/EVALUATION.md).

Quick start (from the repository root):

```bash
# 1. Install dependencies (conda DeepML env is assumed)
conda activate DeepML
pip install -r src/requirements-ml.txt -r requirements-eval.txt
pip install datasets transformers torch nltk requests huggingface_hub

# 2. Kronos model code (git-ignored, must be cloned)
git clone https://github.com/shiyu-coder/Kronos.git eval_workspace/Kronos

# 3. Groq API key for the Llama evaluation (free: https://console.groq.com/keys)
export GROQ_API_KEY="gsk_..."          # PowerShell: $env:GROQ_API_KEY="gsk_..."

# 4. Run each evaluation
python -m src.ml.gen_synthetic         # regenerate the Isolation Forest dataset...
#   ...then run notebooks/evaluate_model.ipynb with the DeepML kernel
python eval_workspace/finbert_eval.py  # Financial PhraseBank sentiment
python eval_workspace/kronos_eval.py   # Binance BTC/ETH/SOL forecasting
python eval_workspace/llama_eval.py    # FinQA question answering
```

The Isolation Forest dataset is synthetic and generated locally (no network). Datasets
(Financial PhraseBank, FinQA) and model weights download automatically on first run. Binance
klines are fetched live and require internet access (the API is geo-blocked in some regions).
Results — tables, metrics, and figures — are written under `docs/evaluation/<model>/`. See
[docs/evaluation/EVALUATION.md](docs/evaluation/EVALUATION.md) for full details, metric
definitions, and targets.

## Architecture: Web Frontend

The TradingClaw web application (`src/web`) is the Vite React client for the local FastAPI backend. Normal development uses the shared API client, the shared WebSocket client, and browser-safe `VITE_*` runtime configuration. MSW remains available only for explicit mock-mode visual checks and deterministic tests.

Feature 011 closes out the backend-connected premium UI across auth, dashboard,
market, bot simulation, credentials/settings, and profile workflows. Runtime
success states now come from the FastAPI API contracts through the shared API
client, market streaming goes through the shared WebSocket client, and
responsive Playwright evidence is stored under `output/playwright/011-*`.

### Tech Stack

- **Framework**: Vite, React & TypeScript
- **Styling**: Tailwind CSS v4, `shadcn/ui` for primitives
- **Routing**: React Router v6
- **State**: TanStack Query v5 (server state), Zustand (UI state)
- **Auth**: Supabase browser client SDK with custom local/session storage adapters
- **API Mocking**: MSW v2 for explicit mock mode and offline tests
- **Data Validation**: Zod
- **Networking**: Axios client
- **Charts**: TradingView Lightweight Charts

### Getting Started

```bash
# Navigate to the web frontend directory
cd src/web

# Install dependencies
npm install

# Start the development server against the local backend
npm run dev

# Optional deterministic mock mode
npm run dev -- --mode mock
```

### Module Structure overview

- `src/web/src/features`: Domain-specific components, hooks, and API interactions (dashboard, bots, market, journal).
- `src/web/src/components`: Reusable shared UI components and shadcn generic elements.
- `src/web/src/lib`: Shared API and WebSocket clients.
- `src/web/src/mocks`: Local browser MSW initialization mapping to domain handlers to supply realistic API responses.
- `src/web/src/layouts`: Responsive wrapper frameworks encompassing Navigation elements and Shells.

Frontend constitution rules:

- Frontend application code must live under `src/web/src/`.
- Supabase keys, API URLs, WebSocket URLs, and browser-exposed secrets must come from `VITE_*` environment variables.
- Missing `VITE_API_URL`, `VITE_WS_URL`, `VITE_SUPABASE_URL`, or `VITE_SUPABASE_ANON_KEY` now fails fast instead of using source-code endpoint fallbacks.
- Auth tokens must not be logged to the console in production builds.
- UI must use the established shadcn/ui, Radix UI, and TailwindCSS component stack.
- API calls must go through the shared API client with explicit loading and error states.
- WebSocket streaming must go through `src/web/src/lib/websocket-client.ts`.
- Frontend tests must mock Supabase Auth, HTTP requests, and WebSocket connections locally.

## Backend

FastAPI backend code lives under `src/apps`. Database scripts and migrations live under `src/db`. Do not add new backend code under `backend/app`, and do not add database scripts under `backend/migrations`.

Backend source-of-truth documentation lives under `docs/backend`. Legacy backend docs under `docs/backend-legacy` are historical reference only.

Trading safety and secret handling rules:

- `LIVE_TRADING_ENABLED=false` is the default.
- Real trading is disabled unless a dedicated future feature adds and verifies the required guard chain.
- Raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, and tokens must not appear in responses, logs, source code, docs, demos, or collections.
- Every backend feature needs unit tests, FastAPI/OpenAPI documentation for HTTP endpoints, backend docs updates, and a demo or minimal runnable example.

Smoke test commands:

```bash
python -m pytest src/apps/tests/ -v
python -c "from src.apps.main import app; print(len(app.routes))"
uvicorn src.apps.main:app --reload
```

Apply SQL files from `src/db` to Supabase before using persistence-backed APIs.

Current market-data smoke checks:

```bash
curl http://127.0.0.1:8000/api/v1/market-data/binance/assets
curl http://127.0.0.1:8000/api/v1/market-data/binance/ticker/BTCUSDT
curl http://127.0.0.1:8000/api/v1/market-data/binance/ohlcv/BTCUSDT
wscat -c ws://127.0.0.1:8000/ws/market/BTCUSDT
```

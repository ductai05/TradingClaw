# TradingClaw

SE4AI-TradingClaw: AI agents analyze stock markets and financial transactions.

Contributors:

- Đinh Đức Tài - 23122013
- Đinh Đức Anh Khoa - 23122001
- Nguyễn Lê Hoàng Trung - 23122004
- Mai Đức Minh Huy - 23122008
- Lê Hoàng Minh Huy - 230122033

Course: CSC10011 - Software Engineering for Artificial Intelligence, AI23@HCMUS, VNUHCM

## Architecture: Web Frontend

The TradingClaw web application (`src/web`) acts as a realistic clickable prototype that currently uses mocked data via Mock Service Worker (MSW). It focuses on high performance and clean SaaS data density.

### Tech Stack

- **Framework**: Vite, React & TypeScript
- **Styling**: Tailwind CSS v4, `shadcn/ui` for primitives
- **Routing**: React Router v6
- **State**: TanStack Query v5 (server state), Zustand (UI state)
- **API Mocking**: MSW v2 (network-level interception, easily swappable with real backend)
- **Data Validation**: Zod
- **Networking**: Axios client
- **Charts**: TradingView Lightweight Charts

### Getting Started

```bash
# Navigate to the web frontend directory
cd src/web

# Install dependencies
npm install

# Start the development server (uses MSW mock handlers)
npm run dev
```

### Module Structure overview

- `src/features`: Domain-specific components, hooks, and API interactions (dashboard, bots, market, journal).
- `src/components`: Reusable shared UI components and shadcn generic elements.
- `src/mocks`: Local browser MSW initialization mapping to domain handlers to supply realistic API responses.
- `src/layouts`: Responsive wrapper frameworks encompassing Navigation elements and Shells.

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

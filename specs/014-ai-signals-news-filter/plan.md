# Implementation Plan: AI Trading Signals & Market Noise Filtering

**Branch**: `014-ai-signals-news-filter` | **Date**: 2026-06-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-ai-signals-news-filter/spec.md`

## Summary

Implement Spec 014 as a real-provider AI signal and news pipeline. The runtime path must fetch real market/news data from configured APIs, run local Kronos inference for BUY/SELL forecasts, compute and explain signal factors, publish Dashboard-ready news summaries, and reject mock/demo/fixture content outside explicitly marked test/demo environments. Unit tests remain offline and deterministic, but acceptance/demo validation must prove real provider data can populate the signal and news flows.

The plan intentionally identifies the implementation competencies needed before coding: Kronos local ML runtime, financial market-data ingestion, official/licensed news and social APIs, XAI/SHAP, LLM summarization, Supabase persistence, FastAPI contracts, frontend Dashboard states, security, and provider-contract testing.

## Technical Context

**Language/Version**: Python 3.12+ for TradingClaw backend; Kronos upstream requires Python 3.10+ and may need an isolated optional ML environment if dependency versions conflict; TypeScript + React + Vite for frontend.

**Primary Dependencies**: FastAPI, Pydantic, httpx, PostgreSQL/Supabase, pytest, pytest-cov, React Query/shared API client, shadcn/ui, Radix UI, TailwindCSS; optional ML dependencies for Kronos include PyTorch, pandas, Hugging Face model loading, and the Kronos repository dependencies; optional XAI dependency is SHAP or a model-agnostic perturbation explainer.

**Storage**: Supabase PostgreSQL through `src/db/005_signals_news_pipeline.sql`, expanded to persist source metadata, source mode, provider run state, signal snapshots, SHAP factors, explanations, news items, clusters, and summaries.

**Testing**: Offline pytest unit/route/OpenAPI tests with fakes; frontend Vitest/RTL tests; provider-contract/integration tests clearly marked and skipped when credentials are absent; real-provider demo validation is required before acceptance and cannot be satisfied by skipped integration tests.

**Target Platform**: Full-stack local and deployment runtime: FastAPI service under `src/apps`, Supabase/PostgreSQL persistence under `src/db`, Dashboard frontend under `src/web/src`.

**Project Type**: Full-stack web application feature with scheduled backend jobs, external provider adapters, persisted API contracts, and Dashboard UI.

**Performance Goals**:
- Dashboard signal visible within 10 seconds when a fresh signal snapshot exists.
- Explanation panel returns within 5 seconds for 95% of normal requests.
- Daily news summary available by 6:30 AM server time.
- Spike summary available within 5 minutes after spike detection completes.
- Kronos local inference path must expose latency metrics and support a small-model first path suitable for one-asset validation.

**Constraints**:
- `LIVE_TRADING_ENABLED=false` remains the default and does not permit live order execution.
- Signal order action remains sandbox/paper-trade preview only.
- Runtime and acceptance/demo validation must use real provider-sourced market/news data.
- Mock/demo/fixture data is allowed only in unit tests or explicitly marked test/demo environments.
- `AI_DEMO_DATA_ENABLED` must default to `false` or be ignored for normal runtime publication.
- Live Dashboard publication must include provider name, source timestamp, ingestion timestamp, and source mode.
- Provider credentials and API secrets must come from backend environment/deployment secrets only.
- Frontend must use `VITE_*` for browser-safe config and must not expose backend provider keys.
- Provider outages, stale data, rate limits, and missing credentials produce unavailable/limited-data states instead of fabricated content.

**Scale/Scope**:
- One initial supported crypto asset path: `BTCUSDT`, extensible to configured symbols.
- Kronos lookback should not exceed the model context window for the selected model/tokenizer.
- Daily news pipeline targets 100+ real news/social items from at least four configured sources.
- Summary output remains 1-5 items with source attribution, sentiment, fact score, and Vietnamese summary.

**Trading Safety**: Feature is forecast, explanation, news, and sandbox-preview scoped. It does not place live orders, decrypt live exchange credentials, or treat read-only public market-data access as trading permission.

**Secret Handling**: No raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, provider tokens, signed URLs, prompts, or completions appear in responses, logs, docs, demos, browser state, or fixtures. Logs may include provider name, status, latency, item counts, and masked error classes.

**FastAPI/OpenAPI Contract**:
- Existing read endpoints remain: `GET /api/v1/signals`, `GET /api/v1/signals/{signal_id}/explanation`, `POST /api/v1/signals/{signal_id}/order-preview`, `GET /api/v1/news/summaries/latest`.
- Response models must include live source metadata: provider, source timestamp, ingested timestamp, source mode, canonical URL/source item ID where applicable.
- Error models must document `DATA_PROVIDER_UNAVAILABLE`, `STALE_PROVIDER_DATA`, `NO_LIVE_DATA`, `SIGNAL_NOT_FOUND`, and `SANDBOX_ONLY`.
- OpenAPI examples must cover success, empty state, partial provider failure, stale provider data, and unavailable provider.

**Frontend Discipline**: Dashboard code stays under `src/web/src`; all API calls go through the shared API client; `VITE_ENABLE_MOCKS=false` for real-provider validation; loading, error, empty, stale-data, partial-data, and retry states are required; auth tokens are not logged in production builds; UI uses shadcn/ui, Radix UI, and TailwindCSS.

## Implementation Competencies

| Competency | Why It Is Needed | Concrete Responsibilities |
| --- | --- | --- |
| Kronos local ML runtime | Spec requires Kronos `Kronos-Tokenizer-base` forecasts from real market data. | Prepare local Kronos install, load tokenizer/model from Hugging Face, map OHLCV to Kronos input frames, manage CPU/GPU device selection, expose inference latency/error metrics. |
| Financial market-data APIs | Kronos input must come from real provider candles, not seed data. | Use read-only Binance Spot public OHLCV for inference; keep Binance Testnet/sandbox order paths separate; validate timestamps, intervals, freshness, and source metadata. |
| Provider adapter design | External sources differ in auth, pagination, rate limits, and schemas. | Implement adapters under `src/apps/external/`, normalize provider payloads, retry safely, persist provider-run status, and avoid provider-specific logic in route handlers. |
| News and social APIs | News summaries require Vietstock, Reuters, X, and Reddit real feeds. | Use Vietstock RSS, licensed Reuters/LSEG or Reuters Connect API access, X API v2 recent search, and Reddit OAuth/listing/search where permitted; handle missing credentials as provider unavailable. |
| XAI/SHAP | Signal trust depends on explaining top contributing factors. | Define stable feature vector from market/news inputs, compute top factors with a model-agnostic method where direct transformer SHAP is impractical, persist factors, and hide raw internals from beginner-facing text. |
| LLM summarization | Vietnamese signal explanations and news summaries require text generation. | Use backend-only configured LLM provider adapter, enforce timeouts/cost logging, summarize from sanitized inputs, and provide deterministic fallback copy. |
| Supabase persistence | In-memory state cannot satisfy real Dashboard publication and auditability. | Add/adjust SQL under `src/db`, repositories under `src/apps/repositories`, RLS/user-scope rules, indexes for latest signal/news reads, and migration tests. |
| FastAPI contracts | Frontend and validation rely on stable API schemas. | Update Pydantic models, route tests, OpenAPI examples, and error contracts for source metadata and provider states. |
| Frontend Dashboard UX | Users must understand real/unavailable/partial data states. | Render source attribution, freshness, stale/unavailable warnings, no-demo-data states, explanation panel, and sandbox-only order preview through shared API client. |
| Security and compliance | Provider secrets and trading boundaries are high-risk. | Keep credentials server-side, mask logs, audit no raw secrets, keep `LIVE_TRADING_ENABLED=false`, and prevent mock/demo data from masquerading as live. |
| Provider-contract testing | Unit tests cannot prove real data availability. | Add opt-in integration tests and demo commands that verify real providers can produce at least one signal and one news summary without exposing secrets. |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | New adapters, repositories, services, routes, schedulers, and tests stay under `src/apps`. |
| Database scripts under `src/db` | PASS | Spec 014 migration remains under `src/db/005_signals_news_pipeline.sql`; no `backend/migrations`. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Feature is read-only market/news data plus sandbox-only order preview; no live execution path. |
| No raw secrets exposed | PASS | Provider credentials remain backend env/deployment secrets and are masked in logs/docs/tests. |
| Frontend code under `src/web/src` | PASS | Dashboard API/client/UI updates stay under `src/web/src`. |
| Frontend config from `VITE_*` env vars | PASS | Browser config uses `VITE_API_URL`, `VITE_WS_URL`, and `VITE_ENABLE_MOCKS`; provider keys are backend-only. |
| No production auth token logging | PASS | Existing discipline retained; add tests/audit for signal/news dashboard paths. |
| Frontend uses shared API client | PASS | Signal/news calls route through feature wrappers backed by shared client. |
| Frontend uses established UI library | PASS | shadcn/ui, Radix UI, and TailwindCSS remain required. |
| Unit tests planned | PASS | Offline unit, route, service, source-mode guard, and security tests planned. |
| FastAPI OpenAPI docs planned | PASS | Contracts updated for source metadata and provider-state errors. |
| Docs update planned | PASS | Backend docs, environment docs, testing strategy, demo guide, and feature quickstart are updated. |
| Demo or minimal runnable example planned | PASS | Quickstart includes local Kronos setup and real-provider validation commands. |

Post-design re-check: PASS. No constitution violations are introduced by the updated design.

## Project Structure

### Documentation (this feature)

```text
specs/014-ai-signals-news-filter/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- signals-news.openapi.yaml
`-- tasks.md
```

### Source Code (repository root)

```text
src/apps/
|-- api/routes/
|   |-- signals.py
|   `-- news.py
|-- schemas/
|   |-- signals.py
|   `-- news.py
|-- repositories/
|   |-- signal_repository.py       # planned
|   `-- news_repository.py         # planned
|-- services/
|   |-- kronos_signal_service.py
|   |-- signal_explainer_service.py
|   |-- signal_order_service.py
|   |-- news_crawler_service.py
|   |-- news_dedup_service.py
|   |-- news_summary_service.py
|   `-- news_scheduler_service.py
|-- external/
|   |-- kronos_client.py
|   |-- news_sources/
|   |   |-- vietstock_rss.py        # planned
|   |   |-- reuters_lseg.py         # planned, licensed
|   |   |-- x_recent_search.py      # planned
|   |   `-- reddit_oauth.py        # planned
|   `-- market_data_sources/
|       `-- binance_spot_public.py # planned/read-only or existing BinanceClient extension
`-- tests/
    |-- services/
    |-- api/
    |-- integration/               # opt-in provider-contract tests
    `-- security/

src/db/
`-- 005_signals_news_pipeline.sql

src/web/src/
|-- features/dashboard/
|   |-- signals-api.ts
|   |-- news-summary-api.ts
|   `-- components/
`-- lib/api-contracts.ts

docs/backend/
|-- api/endpoints.md
|-- architecture/overview.md
|-- deployment/environment-variables.md
|-- testing/testing-strategy.md
`-- testing/demo-guide.md
```

**Structure Decision**: Keep runtime logic isolated behind service and adapter boundaries. Route handlers only authenticate, validate, and delegate. Provider adapters own external API details. Services own source-mode guards and publication rules. Repositories own persistence. Frontend feature modules own Dashboard rendering through the shared API client.

## Complexity Tracking

No constitution gate violations. Complexity tracking is not required.

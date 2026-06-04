# Implementation Plan: AI Trading Signals & Market Noise Filtering

**Branch**: `014-ai-signals-news-filter` | **Date**: 2026-06-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-ai-signals-news-filter/spec.md`

## Summary

Implement a full-stack feature that generates BUY/SELL signals using the Kronos `Kronos-Tokenizer-base` model, explains each signal in Vietnamese with SHAP + LLM reasoning, and produces Dashboard-first daily/ad-hoc news summaries with deduplication, sentiment scoring, and fact scoring. The implementation adds backend APIs, scheduler-driven pipelines, and frontend dashboard integrations while preserving sandbox-only trading behavior and strict secret hygiene.

## Technical Context

**Language/Version**: Python 3.12+ (backend), TypeScript + React + Vite (frontend)

**Primary Dependencies**: FastAPI, Pydantic, APScheduler (or equivalent scheduler), PostgreSQL/Supabase, pytest, React Query, shared frontend `api-client`, shadcn/ui + Radix UI + TailwindCSS

**Storage**: Supabase PostgreSQL for persisted signals, SHAP summaries, crawled news, deduplicated news clusters, and daily/ad-hoc summary snapshots

**Testing**: pytest unit tests and route tests, OpenAPI schema assertions, frontend Vitest/RTL tests for Dashboard signal and explanation flows

**Target Platform**: Backend API service (`src/apps`) + frontend web app (`src/web/src`)

**Project Type**: Full-stack web application feature (backend + frontend + scheduled background jobs)

**Performance Goals**:
- Signal visible within 10 seconds of dashboard open (SC-001)
- Explanation panel served within 5 seconds for 95% requests (SC-002)
- Daily summary ready by 6:30 AM (SC-003)
- Ad-hoc spike summary visible within 5 minutes (SC-005)

**Constraints**:
- `LIVE_TRADING_ENABLED=false` default must remain unchanged
- Order placement from signal panel must remain sandbox/paper-trade only
- No raw secret exposure in code, logs, responses, docs, demos, or test fixtures
- Frontend calls must go through shared API client and use `VITE_*` configuration
- Telegram/push notifications are explicitly out of scope

**Scale/Scope**:
- 100+ news items/day from 4+ sources
- 3-5 curated summary items per daily/ad-hoc digest
- Asset-level signal lifecycle with SHAP explanation snapshots
- One new feature vertical across backend APIs, scheduler workers, and dashboard UI

**Trading Safety**: Feature is simulation/sandbox-scoped. Signal-driven order intents are permitted only via existing guarded sandbox flow. Live trading scope is excluded.

**Secret Handling**: No exchange credentials, API keys, JWT secrets, Fernet keys, or provider secrets are exposed. Sensitive values remain in env vars and encrypted stores only.

**FastAPI/OpenAPI Contract**:
- Add signal retrieval, signal explanation, and news summary endpoints with explicit request/response/error models
- Add auth requirements to all protected routes
- Add examples for success, empty-state, and failure responses

**Frontend Discipline**: Dashboard UI work remains under `src/web/src`, uses shared API client, loads runtime endpoints from `VITE_*`, and provides explicit loading/error/empty states with shadcn/ui components.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | New APIs, services, schedulers, and schemas stay under `src/apps` |
| Database scripts under `src/db` | PASS | New SQL migration planned under `src/db` (next sequence) |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Feature is forecast/explanation/news only; no live order path added |
| No raw secrets exposed | PASS | Env-only secret handling and masked logging enforced in scope |
| Frontend code under `src/web/src` | PASS | Dashboard updates stay under existing frontend root |
| Frontend config from `VITE_*` env vars | PASS | No hardcoded API or WS URLs |
| No production auth token logging | PASS | Existing auth discipline retained |
| Frontend uses shared API client | PASS | New dashboard calls route through `src/web/src/lib/api-client.ts` |
| Frontend uses established UI library | PASS | shadcn/ui + Radix + Tailwind retained |
| Unit tests planned | PASS | Backend and frontend test additions included |
| FastAPI OpenAPI docs planned | PASS | New endpoints and models added with OpenAPI examples |
| Docs update planned | PASS | Backend docs and feature quickstart updates included |
| Demo or minimal runnable example planned | PASS | Quickstart includes runnable local + API flow |

Post-design re-check: PASS (no constitutional violations introduced by Phase 1 outputs).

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
|   |-- signals.py                 # NEW
|   `-- news.py                    # NEW
|-- schemas/
|   |-- signals.py                 # NEW
|   `-- news.py                    # NEW
|-- services/
|   |-- kronos_signal_service.py   # NEW
|   |-- signal_explainer_service.py# NEW
|   |-- news_crawler_service.py    # NEW
|   |-- news_dedup_service.py      # NEW
|   `-- news_summary_service.py    # NEW
|-- external/
|   |-- kronos_client.py           # NEW
|   `-- news_sources/              # NEW adapters
`-- tests/
    |-- test_signal_routes.py      # NEW
    |-- test_signal_services.py    # NEW
    |-- test_news_routes.py        # NEW
    `-- test_news_pipeline.py      # NEW

src/db/
`-- 005_signals_news_pipeline.sql  # NEW

src/web/src/
|-- features/dashboard/
|   |-- signals-api.ts             # NEW
|   |-- news-summary-api.ts        # NEW
|   `-- components/                # updated cards/panels
`-- lib/api-contracts.ts           # updated endpoint constants

docs/backend/
|-- api/endpoints.md
|-- architecture/overview.md
|-- testing/demo-guide.md
`-- testing/testing-strategy.md
```

**Structure Decision**: Keep feature isolated by introducing dedicated signal/news backend modules and dashboard API adapters while reusing existing auth, shared API client, and existing sandbox order path.

### Implementation File Targets Confirmed

- Backend API routes: `src/apps/api/routes/signals.py`, `src/apps/api/routes/news.py`
- Backend schemas/services/adapters: `src/apps/schemas/`, `src/apps/services/`, `src/apps/external/`
- Database migration: `src/db/005_signals_news_pipeline.sql`
- Frontend API/UI: `src/web/src/features/dashboard/` and `src/web/src/lib/api-contracts.ts`
- Documentation: `docs/backend/api/endpoints.md`, `docs/backend/architecture/overview.md`, `docs/backend/testing/testing-strategy.md`, `docs/backend/testing/demo-guide.md`

## Complexity Tracking

No constitution gate violations. Complexity tracking not required.

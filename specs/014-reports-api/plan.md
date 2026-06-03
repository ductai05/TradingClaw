# Implementation Plan: Reports API Integration

**Branch**: `tier2/reports-api` | **Date**: 2026-06-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-reports-api/spec.md`

**Note**: `.specify/scripts/powershell/setup-plan.ps1 -Json` was run with `SPECIFY_FEATURE_DIRECTORY` pinned to this directory because the mandated branch name `tier2/reports-api` does not match the numbered Spec Kit branch pattern. The script created this plan path but could not copy the template because of bracketed path handling, so this file manually follows `.specify/templates/plan-template.md`.

## Summary

Replace the Reports page mock-only flow with report-specific React Query hooks that consume existing backend market data, monitor alerts, and bot simulation APIs through the shared frontend API client. Keep existing demo data as an explicit `VITE_USE_MOCK_DATA=true` fallback, add per-panel loading, error, empty, unauthorized, and malformed-response states, add the required period selector, and document the integration in the existing UI layout appendix.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite 8

**Primary Dependencies**: React, TanStack React Query, Axios shared API client, Zod, lightweight-charts, shadcn/ui, Radix-style UI components, TailwindCSS, lucide-react

**Storage**: N/A for new storage. Uses existing backend sources only. No database changes.

**Testing**: Vitest with jsdom, React Testing Library, shared API adapter test utilities, frontend build gate.

**Target Platform**: Frontend Reports page at `/reports`.

**Project Type**: Frontend application change inside a full-stack web application.

**Performance Goals**: Reports panels render fallback or state UI immediately, and controlled API responses render mapped data within 2 seconds in local browser verification.

**Constraints**: Do not redesign the Reports visual style beyond state handling and period selector. Do not modify Bots, Alerts, Journal, Settings, Credentials flow, or LLM Settings unless a shared type or client fix is strictly necessary. No backend code, database migrations, credential decryption, or trading execution behavior.

**Scale/Scope**: One Reports route with four panels: forecast, sentiment, anomaly detection, and signal history. Data volume remains small for local report views, with candle limits driven by selected period.

**Trading Safety**: `LIVE_TRADING_ENABLED=false` remains the default. This is read-only reporting scope and does not add simulation, sandbox, paper-trading, live-trading, or order execution behavior.

**Secret Handling**: No raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, or tokens are exposed in source, responses, logs, docs, demos, or collections. Frontend runtime values use `VITE_*` only.

**FastAPI/OpenAPI Contract**: No new HTTP endpoints are added. Existing contracts consumed by the frontend are:

- `GET /api/v1/market-data/binance/ohlcv/{symbol}`
- `GET /api/v1/monitor/alerts`
- `GET /api/v1/bots/simulations`

**Frontend Discipline**: Application code stays under `src/web/src/`. API configuration comes from `VITE_API_URL`; mock selection uses `VITE_USE_MOCK_DATA`. API calls go through `api` or `apiClient` from `src/web/src/lib/api-client.ts`. UI uses existing shadcn/ui, Radix-style, TailwindCSS, shared loading, empty, and error components. Auth tokens are not logged.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend code planned |
| Database scripts under `src/db` | N/A | No database scripts or migrations |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Reporting feature does not read or modify trading flags |
| No raw secrets exposed | PASS | Uses shared API client and `VITE_*`; no secrets in examples |
| Frontend code under `src/web/src` | PASS | New code will live under `src/web/src/features/reports` and existing shared frontend files only if needed |
| Frontend config from `VITE_*` env vars | PASS | Adds `VITE_USE_MOCK_DATA` typing and usage |
| No production auth token logging | PASS | No token logging planned |
| Frontend uses shared API client | PASS | Report hooks call shared client or existing API helpers using shared client |
| Frontend uses established UI library | PASS | Uses existing card, skeleton, empty, error, select/dropdown, and Tailwind patterns |
| Unit tests planned | PASS | Frontend unit tests cover mappers, hooks, and page states |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP contract changes |
| Docs update planned | PASS | Update `docs/design/ui-layout.md` Appendix A/B only |
| Demo or minimal runnable example planned | PASS | `quickstart.md` and Browser verification cover mock and real-mode behavior |

## Project Structure

### Documentation (this feature)

```text
specs/014-reports-api/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- reports-api.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/web/src/features/reports/
|-- api/
|   |-- reports-api.ts
|   |-- reports-api.test.ts
|   |-- use-report-data.ts
|   `-- use-report-data.test.tsx
|-- components/
|   |-- price-forecast-chart.tsx
|   |-- sentiment-timeline.tsx
|   |-- anomaly-detection-panel.tsx
|   |-- signal-history-table.tsx
|   `-- period-selector.tsx
|-- index.tsx
|-- reports-mock-data.ts
`-- types.ts

src/web/src/vite-env.d.ts
docs/design/ui-layout.md
```

**Structure Decision**: Add a Reports-local `api/` folder for API calls, mappers, query hooks, and tests. Keep existing report components and visual structure, passing data and state into them instead of importing mocks directly. Reuse existing backend contracts and shared API client.

## Phase 0: Research Summary

Research is captured in [research.md](research.md). All technical unknowns are resolved:

- Existing market, alert, and bot APIs are sufficient.
- No sentiment API exists, so real mode uses a graceful empty state.
- `VITE_USE_MOCK_DATA=true` explicitly activates demo fallback.
- Malformed backend responses are treated as panel errors through Zod parsing.

## Phase 1: Design and Contracts Summary

Design artifacts:

- [data-model.md](data-model.md)
- [contracts/reports-api.md](contracts/reports-api.md)
- [quickstart.md](quickstart.md)

## Constitution Check After Design

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend code |
| Database scripts under `src/db` | N/A | No database changes |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading execution path |
| No raw secrets exposed | PASS | No secret examples or token logging |
| Frontend code under `src/web/src` | PASS | Planned files stay under approved root |
| Frontend config from `VITE_*` env vars | PASS | `VITE_USE_MOCK_DATA` and existing `VITE_API_URL` only |
| No production auth token logging | PASS | No logging added |
| Frontend uses shared API client | PASS | Contracts call through existing API client |
| Frontend uses established UI library | PASS | Existing UI stack retained |
| Unit tests planned | PASS | Mapper, hook, component, and page tests planned |
| FastAPI OpenAPI docs planned | N/A | Existing endpoints only |
| Docs update planned | PASS | UI layout appendix update planned |
| Demo or minimal runnable example planned | PASS | Quickstart and Browser verification planned |

## Complexity Tracking

No constitution violations.

# Implementation Plan: Full-Stack API Integration

**Feature Branch**: `009-fullstack-api-integration` | **Final Merge Target**: `develop` | **Date**: 2026-06-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/009-fullstack-api-integration/spec.md`

## Summary

Develop the integration work on `009-fullstack-api-integration`, prepare `develop` as the final unified merge target, and replace frontend mock-backed data access with real backend API and WebSocket contracts for dashboard, market, bot simulation, and alerts workflows. The implementation keeps backend code under `src/apps`, database files under `src/db`, frontend application code under `src/web/src`, preserves MSW handlers for explicit test or storybook-style use, and verifies the integrated local application with backend tests and the frontend build.

## Technical Context

**Language/Version**: Python 3.12+ for the backend. TypeScript with React and Vite for the frontend.

**Primary Dependencies**: FastAPI, Pydantic, pytest, pytest-asyncio, httpx, React, Vite, TypeScript, TanStack Query, Axios, MSW, Zod, lightweight-charts.

**Storage**: Existing Supabase PostgreSQL and existing in-memory simulation state only. No database schema change is planned for this integration feature.

**Testing**: Backend pytest suite, backend CORS and OpenAPI checks if backend behavior changes, frontend TypeScript production build, MSW mode checks, and local full-stack smoke verification with backend on port 8000 and frontend on port 5173.

**Target Platform**: Local full-stack development checkout with FastAPI backend and Vite frontend running together.

**Project Type**: Full-stack web application integration.

**Performance Goals**:

- Dashboard, alerts, and market read states must leave loading state within 10 seconds when the backend is reachable or unreachable.
- Market stream should display either a ticker update or disconnected state within 5 seconds of opening a supported symbol.
- Frontend production build must complete without TypeScript errors.
- Backend test suite must remain green after merge and any backend adjustments.

**Constraints**:

- Integration work is developed on `009-fullstack-api-integration`; `develop` is the final target branch for the completed unified merge.
- Merge strategy must incorporate backend first, then frontend, and preserve `develop` as the final merge target.
- Backend application code remains under `src/apps`; database files remain under `src/db`; frontend application code remains under `src/web/src`.
- No `backend/app` or `backend/migrations` directories may be recreated.
- No raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, provider tokens, prompts, completions, or signed exchange payloads may be committed or exposed.
- MSW mocks must remain in the repository but must not activate during normal local development or production-like runtime.
- Read requests may use automatic retry; mutating bot actions must avoid unsafe automatic retry.
- Existing protected backend endpoints require Supabase JWT auth; frontend integration must use existing auth state or show unauthorized errors without embedding secrets.

**Scale/Scope**:

- One frontend app under `src/web`.
- Primary workflows: dashboard, market, bots, alerts.
- Backend endpoints used: monitor status, monitor alerts, market ticker, market WebSocket stream, bot simulation create/read/tick/stop, and optional candle endpoint for existing chart rendering.
- Existing mock handlers: portfolio, forecast, market, bots.

**Trading Safety**: This is an integration feature, not a live trading feature. `LIVE_TRADING_ENABLED=false` remains the default. Bot workflows remain simulation or sandbox-only according to existing backend contracts.

**Secret Handling**: Frontend code must never hardcode bearer tokens or service keys. Backend service role and credential encryption secrets remain server-only. Local examples must use placeholders and gitignored `.env` files only.

**FastAPI/OpenAPI Contract**:

- Prefer consuming existing backend contracts without adding endpoints.
- If frontend requirements expose a missing backend operation, such as simulation list, update FastAPI route, response model, error model, auth requirement, OpenAPI tests, backend docs, and demo guidance in the same feature.
- For a new `GET /api/v1/bots/simulations` route, add a FastAPI contract test that verifies OpenAPI schema, response models, authentication or authorization behavior, and documented error responses.
- Existing endpoints used by the frontend must remain present in `app.openapi()` where applicable. WebSocket route remains outside OpenAPI and must be verified through route registration or integration smoke checks.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | Any backend changes for CORS, route contracts, or tests stay under `src/apps`. |
| Database scripts under `src/db` | N/A | No database migrations are planned. If a backend contract gap requires persistence, planning must be reopened. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Feature does not enable live trading and must preserve current config and `.env.example` default. |
| No raw secrets exposed | PASS | Frontend uses runtime config and auth state only; no committed tokens or keys. |
| Unit tests planned | PASS | Backend changes require pytest coverage. Frontend validation requires TypeScript build and targeted checks; frontend test discipline is not yet constitutionalized. |
| FastAPI OpenAPI docs planned | PASS | Required for any changed or newly exposed HTTP backend contract. Existing consumed endpoints must remain documented. |
| Backend docs update planned | PASS | Update backend docs only if backend behavior or verification procedure changes. Feature quickstart documents full-stack operation. |
| Demo or minimal runnable example planned | PASS | `quickstart.md` defines local backend plus frontend verification. |
| Frontend code path discipline | PASS | Frontend application code stays under `src/web/src` per Constitution Principle VII. |
| Frontend config from `VITE_*` env vars | PASS | API, WebSocket, and mock-mode settings use `VITE_API_URL`, `VITE_WS_URL`, and `VITE_ENABLE_MOCKS`. |
| No production auth token logging | PASS | Shared client auth handling must not log bearer tokens or auth payloads. |
| Frontend uses shared API client | PASS | HTTP and WebSocket integration is planned through shared clients under `src/web/src/lib`. |
| Frontend uses established UI library | PASS | Loading, error, and empty states use the existing shadcn/ui, Radix UI, and TailwindCSS stack. |

No gate fails. Frontend discipline is now an enforceable constitution gate through Principle VII.

## Phase 0 Research

Phase 0 researches current repository state before design decisions are finalized.

Required research areas:

1. Current frontend hook and data-access structure under `src/web/src/features`.
2. Current backend CORS configuration and tests.
3. MSW handler inventory and activation rules.
4. Current backend endpoint contracts for monitor, market, WebSocket, and bot simulations.
5. Branch merge state for `main`, `origin/feat/backend`, and `origin/feat/frontend`.

Research commands:

```powershell
git branch -a --list
git diff --name-status main..origin/feat/backend
git diff --name-status main..origin/feat/frontend
rg -n "apiAdapter|useQuery|useMutation|fetch|WebSocket|VITE_ENABLE_MOCKS|msw" src/web/src src/web/package.json src/web/vite.config.ts
rg -n "CORS_ORIGINS|cors_origin_list|CORSMiddleware" src/apps docs/backend .env.example
rg -n "monitor/status|monitor/alerts|market-data|bots/simulations|ws/market" src/apps docs/backend
```

Output: [research.md](research.md)

## Phase 1 Design

Phase 1 designs the integration architecture before implementation tasks are generated.

Design outputs:

- [data-model.md](data-model.md): runtime API config, endpoint binding, request state, WebSocket subscription, mock runtime mode, and validation result entities.
- [contracts/frontend-api-contract.md](contracts/frontend-api-contract.md): frontend to backend endpoint mapping, auth expectations, data transformation rules, error handling, retry policy, and MSW activation contract.
- [quickstart.md](quickstart.md): branch merge, local backend, local frontend, real API verification, and validation commands.
- Updated `AGENTS.md` plan pointer for this feature.

### API Client Architecture

Create `src/web/src/lib/api-client.ts` as the shared Axios instance:

- Base URL: `import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1"`.
- Timeout: bounded local default, for example 8000 ms.
- Auth: attach bearer token from the existing frontend auth state or token provider only when present; never from committed values.
- Unauthorized handling: normalize 401 and 403 responses into recoverable UI states without logging tokens, embedding secrets, or switching to mocks.
- Errors: normalize network, timeout, 401, 403, 404, 422, and 5xx responses into a typed frontend error shape.
- Retry: central read retry policy integrates with TanStack Query; mutations avoid automatic retry unless backend idempotency is explicit.

### WebSocket Client Architecture

Create `src/web/src/lib/ws-client.ts`:

- Base URL: `import.meta.env.VITE_WS_URL ?? "ws://localhost:8000/ws/market"`.
- Symbol stream URL: `${base}/${symbol}` after normalizing the symbol.
- States: `idle`, `connecting`, `open`, `stale`, `closed`, `error`.
- Reconnect: bounded retry with backoff and cleanup on unmount or symbol change.
- Payloads: parse backend ticker frames and ping frames separately.

### Environment Variable Schema

Frontend environment variables:

| Variable | Default | Mode | Notes |
| --- | --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000/api/v1` | development, production | Replaces `VITE_API_BASE_URL` for real backend API calls. |
| `VITE_WS_URL` | `ws://localhost:8000/ws/market` | development, production | WebSocket market stream root. |
| `VITE_ENABLE_MOCKS` | `false` | development, production | Must be true only in explicit mock/test/storybook-style modes. |

Backend environment variable status:

- `CORS_ORIGINS` already defaults to `http://localhost:5173`.
- `LIVE_TRADING_ENABLED` remains `false`.
- No new backend environment variable is planned unless CORS tests reveal a regression after merge.

## Project Structure

### Documentation (this feature)

```text
specs/009-fullstack-api-integration/
|-- spec.md
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- frontend-api-contract.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/apps/
|-- core/config.py                 # Read or adjust CORS only if needed
|-- api/routes/                    # Backend route changes only if a contract gap is confirmed
|-- schemas/                       # Backend response models only if backend contract changes
`-- tests/                         # Required for any backend behavior change

src/db/                            # No planned changes

src/web/
|-- .env.development               # Real backend defaults
|-- .env.production                # Production backend placeholders
|-- src/lib/api-client.ts          # Shared HTTP client
|-- src/lib/ws-client.ts           # Shared market WebSocket client
|-- src/features/dashboard/        # Monitor status and alerts integration
|-- src/features/market/           # Market ticker and stream integration
|-- src/features/bots/             # Bot simulation integration
|-- src/features/alerts/           # Monitor alerts integration
`-- src/mocks/                     # Preserved, explicit mock mode only
```

**Structure Decision**: Backend and database path discipline remain unchanged. Frontend application code belongs under `src/web/src`; mock handlers remain under `src/web/src/mocks`; shared frontend clients belong under `src/web/src/lib`.

## Implementation Strategy

1. Use `009-fullstack-api-integration` as the working feature branch for integration edits.
2. Incorporate `origin/feat/backend` first and verify backend safety defaults.
3. Incorporate `origin/feat/frontend` second and preserve all `src/web` frontend helper files.
4. Resolve shared-file conflicts by retaining backend safety and frontend development requirements.
5. Add frontend API and WebSocket clients.
6. Migrate feature APIs and hooks from mock endpoint paths to backend contracts.
7. Gate MSW activation behind explicit mock/test/storybook mode only.
8. Add backend tests only if backend behavior changes.
9. Update quickstart or docs and run full validation.
10. Prepare the verified feature branch for final merge into `develop`.

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | Planned backend work, if any, is limited to existing backend roots. |
| Database scripts under `src/db` | N/A | No database changes are planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Design does not touch trading enablement. |
| No raw secrets exposed | PASS | Frontend auth and backend secrets remain separated; env docs use placeholders. |
| Unit tests planned | PASS | Backend tests are required for any backend mutation. Frontend build is required for frontend integration. |
| FastAPI OpenAPI docs planned | PASS | Existing docs must stay valid; new backend HTTP contracts require OpenAPI tests, including `GET /api/v1/bots/simulations` if that route is added. |
| Backend docs update planned | PASS | Backend docs update only if backend surface changes; feature quickstart covers full-stack validation. |
| Demo or minimal runnable example planned | PASS | Quickstart covers local run and verification. |
| Frontend code path discipline | PASS | Constitution Principle VII requires frontend application code under `src/web/src`. |
| Frontend config from `VITE_*` env vars | PASS | Runtime API, WebSocket, and mock-mode configuration use `VITE_API_URL`, `VITE_WS_URL`, and `VITE_ENABLE_MOCKS`. |
| No production auth token logging | PASS | Shared auth handling must avoid logging bearer tokens in production builds. |
| Frontend uses shared API client | PASS | Design creates and consumes shared HTTP and WebSocket clients under `src/web/src/lib`. |
| Frontend uses established UI library | PASS | Frontend state presentation remains on shadcn/ui, Radix UI, and TailwindCSS conventions. |

## Complexity Tracking

No constitution gate fails. Frontend discipline is enforceable through Constitution Principle VII.

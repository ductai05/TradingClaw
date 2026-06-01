# Tasks: Fullstack API Integration

**Input**: Design documents from `specs/009-fullstack-api-integration/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/frontend-api-contract.md`, `quickstart.md`

**Branch Model**: Integration work is developed on `009-fullstack-api-integration`. The final unified merge target is `develop`.

**Tests**: Backend changes require tests under `src/apps/tests/`. Frontend integration is validated by `npm run build` and local end-to-end smoke checks because the current frontend package does not define a test script.

**Organization**: Tasks are grouped by setup, foundation, then independently deliverable frontend integration stories.

## Phase 1: Setup - Git Merge Strategy, Environment Files, CORS Config

**Purpose**: Establish the integration feature branch, record the final `develop` target, and preserve backend and frontend roots without path drift.

- [ ] T001 Confirm `009-fullstack-api-integration` is the working integration branch and record `develop` as the final unified merge target in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T002 Incorporate `origin/feat/backend` into `009-fullstack-api-integration` before frontend work and resolve shared-file conflicts in `.env.example`, `.gitignore`, `README.md`, `AGENTS.md`, and `.specify/feature.json` without moving backend code out of `src/apps/` or `src/db/`.
- [ ] T003 Incorporate `origin/feat/frontend` into `009-fullstack-api-integration` after backend work and preserve the frontend application under `src/web/` without overwriting backend files under `src/apps/` or `src/db/`.
- [ ] T004 [P] Verify backend CORS allows `http://localhost:5173` in `src/apps/core/config.py` and keep coverage in `src/apps/tests/core/test_app_config.py`.
- [ ] T005 [P] Verify `LIVE_TRADING_ENABLED=false` remains the default in `src/apps/core/config.py` and `.env.example`.
- [ ] T006 [P] Inventory frontend runtime environment files `src/web/.env.development`, `src/web/.env.production`, and `.env.example` for `VITE_API_URL`, `VITE_WS_URL`, and `VITE_ENABLE_MOCKS`.
- [ ] T007 [P] Verify no forbidden backend paths are introduced by the merge by scanning for `backend/app`, `backend/migrations`, and unexpected migration roots outside `src/db/`.
- [ ] T008 [P] Verify no hardcoded API keys, JWT secrets, Fernet keys, exchange credentials, or raw secrets are introduced in `.env.example`, `src/apps/`, `src/db/`, and `src/web/`.

---

## Phase 2: Foundation - API Client, WebSocket Client, Interceptors, Error Utilities

**Purpose**: Provide shared frontend infrastructure before feature hooks call the real FastAPI backend.

- [ ] T009 Add frontend environment typings for `VITE_API_URL`, `VITE_WS_URL`, and `VITE_ENABLE_MOCKS` in `src/web/src/vite-env.d.ts`.
- [ ] T010 Create normalized API error types and helpers in `src/web/src/lib/api-errors.ts`.
- [ ] T011 Create the shared Axios client in `src/web/src/lib/api-client.ts` using `VITE_API_URL` with default `http://localhost:8000/api/v1`, timeout handling, request/response interceptors, and normalized errors.
- [ ] T012 Wire the existing frontend auth token source to `src/web/src/lib/api-client.ts` and handle 401/403 unauthorized API responses gracefully without embedding tokens, logging secrets, or switching to mocks.
- [ ] T013 Create the shared WebSocket client in `src/web/src/lib/ws-client.ts` using `VITE_WS_URL` with default `ws://localhost:8000/ws/market`, connection state tracking, cleanup, and bounded reconnect behavior.
- [ ] T014 Update React Query defaults in `src/web/src/lib/query-client.ts` for bounded retries, stale time, and mutation error propagation.
- [ ] T015 Update or replace legacy frontend API adapter usage in `src/web/src/lib/api/adapter.ts` so existing imports delegate to `src/web/src/lib/api-client.ts`.
- [ ] T016 Add reusable loading and error presentation primitives in `src/web/src/components/shared/` for feature pages that consume real backend calls.
- [ ] T017 [P] Add request and response mapping utilities in `src/web/src/lib/api-mappers.ts` for backend DTOs that differ from frontend view models.

---

## Phase 3: User Story 1 - Dashboard API Integration

**Goal**: Dashboard loads real monitor status and recent monitor alerts from the backend.

**Independent Test**: Run backend on port 8000 and frontend on port 5173, open the dashboard, and confirm network requests go to `/api/v1/monitor/status` and `/api/v1/monitor/alerts`.

- [ ] T018 [US1] Add dashboard monitor DTOs and view-model types in `src/web/src/types/monitor.ts`.
- [ ] T019 [US1] Replace MSW-only dashboard API calls in `src/web/src/features/dashboard/api.ts` with `GET /monitor/status` and `GET /monitor/alerts?limit=5` through `src/web/src/lib/api-client.ts`.
- [ ] T020 [US1] Update dashboard query hooks in `src/web/src/features/dashboard/hooks/` to use real monitor status and recent alerts queries with loading, empty, unauthorized, network-error, and retry states.
- [ ] T021 [US1] Update dashboard widgets in `src/web/src/features/dashboard/components/` to render `MonitorStatusResponse` and recent alert data from the backend.
- [ ] T022 [US1] Replace unavailable forecast and portfolio mock-only dashboard sections in `src/web/src/features/dashboard/` with explicit backend-unavailable states instead of MSW data.
- [ ] T023 [US1] Verify dashboard smoke-check steps and expected network calls are documented in `specs/009-fullstack-api-integration/quickstart.md`.

---

## Phase 4: User Story 2 - Market Page API and WebSocket Integration

**Goal**: Market page loads ticker and chart data from REST endpoints and receives live ticker updates from the backend WebSocket.

**Independent Test**: Run both services, open the market page, confirm REST calls to `/api/v1/market-data/{provider}/ticker/{symbol}` and `/api/v1/market-data/{provider}/ohlcv/{symbol}`, then confirm a WebSocket connects to `/ws/market/{symbol}`.

- [ ] T024 [US2] Add market backend DTOs and chart view-model types in `src/web/src/types/market.ts`.
- [ ] T025 [US2] Replace market REST API calls in `src/web/src/features/market/api.ts` with `GET /market-data/{provider}/ticker/{symbol}` and `GET /market-data/{provider}/ohlcv/{symbol}` through `src/web/src/lib/api-client.ts`.
- [ ] T026 [US2] Update market candle and ticker hooks in `src/web/src/features/market/hooks/` to accept provider, symbol, interval, and limit parameters aligned with the backend contract.
- [ ] T027 [US2] Add a market WebSocket hook in `src/web/src/features/market/hooks/use-market-stream.ts` using `src/web/src/lib/ws-client.ts`.
- [ ] T028 [US2] Update market page state in `src/web/src/features/market/` to merge initial REST ticker data with live WebSocket updates.
- [ ] T029 [US2] Update chart components in `src/web/src/features/market/components/` to map backend OHLCV records into the existing chart data model.
- [ ] T030 [US2] Update ticker and connection status UI in `src/web/src/features/market/components/` to expose loading, stale, reconnecting, closed, and error states.
- [ ] T031 [US2] Replace the mock signal panel in `src/web/src/features/market/` with a backend-unavailable state because no real signal endpoint exists in the current backend contract.

---

## Phase 5: User Story 3 - Bot Management API Integration

**Goal**: Bot simulation create, read, list, tick processing, and stop flows work through the real backend.

**Independent Test**: Create a simulation through the UI, open its detail state, submit a tick, stop it, and confirm the backend receives the corresponding `/api/v1/bots/simulations` calls.

- [ ] T032 [P] [US3] Add or extend route tests for listing bot simulations in `src/apps/tests/api/test_bot_routes.py`.
- [ ] T033 [P] [US3] Add or extend service tests for simulation listing behavior in `src/apps/tests/services/test_simulation_store.py`.
- [ ] T034 [US3] Add missing simulation listing support in `src/apps/services/simulation_store.py` if the service does not already expose user-scoped listing.
- [ ] T035 [US3] Add `GET /api/v1/bots/simulations` to `src/apps/api/routes/bots.py` with user scoping and response models from `src/apps/schemas/bot_engine.py`.
- [ ] T036 [US3] Write a FastAPI contract test in `src/apps/tests/api/test_bot_routes.py` for `GET /api/v1/bots/simulations` that verifies OpenAPI schema, response models, auth or authorization behavior, and documented error responses.
- [ ] T037 [US3] Update backend API documentation for bot simulation list/create/read/ticks/stop in `docs/backend/api/endpoints.md`.
- [ ] T038 [US3] Update backend demo instructions for bot simulation UI integration in `docs/backend/testing/demo-guide.md`.
- [ ] T039 [US3] Add frontend bot DTOs and view-model mappings in `src/web/src/types/bot.ts`.
- [ ] T040 [US3] Inventory update and delete controls under `src/web/src/features/bots/` and hide or disable any unsupported controls that are not backed by backend endpoints in this spec.
- [ ] T041 [US3] Replace bot MSW API calls in `src/web/src/features/bots/api.ts` with real calls for `GET /bots/simulations`, `POST /bots/simulations`, `GET /bots/simulations/{id}`, `POST /bots/simulations/{id}/ticks`, and `POST /bots/simulations/{id}/stop`.
- [ ] T042 [US3] Update bot React Query hooks in `src/web/src/features/bots/hooks/` for list, create, read, tick processing, stop, cache invalidation, loading, unauthorized, validation-error, and network-error states.
- [ ] T043 [US3] Update bot management page components in `src/web/src/features/bots/` to consume real simulation records and mutation results.
- [ ] T044 [US3] Update bot forms and detail drawers in `src/web/src/features/bots/components/` to submit backend-compatible payloads and display backend validation errors.

---

## Phase 6: User Story 4 - Alerts Page API Integration

**Goal**: Alerts page displays paginated monitor alerts from the real backend.

**Independent Test**: Open the alerts page with backend running and confirm requests to `/api/v1/monitor/alerts?limit={limit}` render backend alert records and pagination metadata.

- [ ] T045 [US4] Add alert DTOs and pagination view-model types in `src/web/src/types/alerts.ts`.
- [ ] T046 [US4] Create alerts API functions in `src/web/src/features/alerts/api.ts` for `GET /monitor/alerts?limit={limit}` through `src/web/src/lib/api-client.ts`.
- [ ] T047 [US4] Create alerts query hooks in `src/web/src/features/alerts/hooks/` with loading, empty, unauthorized, network-error, and retry states.
- [ ] T048 [US4] Replace static alerts page content in `src/web/src/features/alerts/` with real monitor alert records from the backend.
- [ ] T049 [US4] Add limit-based pagination controls in `src/web/src/features/alerts/components/` aligned with the backend limit range of 1-200.

---

## Phase 7: User Story 5 - MSW Toggle for Test and Storybook Only

**Goal**: MSW handlers remain available for tests and storybook-like mock runs, but normal local development calls the real backend.

**Independent Test**: With `VITE_API_URL` set, run the frontend and confirm MSW does not start; with explicit mock mode, confirm handlers still serve existing mock routes.

- [ ] T050 [US5] Update MSW boot logic in `src/web/src/main.tsx` so mocks start only when `VITE_ENABLE_MOCKS=true` and real backend mode remains the default when `VITE_API_URL` is set.
- [ ] T051 [US5] Update frontend environment files `src/web/.env.development`, `src/web/.env.production`, and `src/web/.env.mock` so real backend mode is default and mock mode is explicit.
- [ ] T052 [US5] Preserve existing MSW handlers under `src/web/src/mocks/handlers/` without deleting mock routes used by tests or storybook-style runs.
- [ ] T053 [US5] Update frontend documentation in `src/web/README.md` with real backend and explicit mock-mode startup commands.
- [ ] T054 [US5] Verify mock activation behavior is documented in `specs/009-fullstack-api-integration/quickstart.md`.

---

## Phase 8: Polish - E2E Verification, Backend Regression Tests, Frontend Build, Docs

**Purpose**: Validate that backend, frontend, documentation, and audit constraints are consistent.

- [ ] T055 Update backend getting-started documentation in `docs/backend/getting-started.md` with the frontend local origin, API URL, WebSocket URL, startup order, and `develop` final target branch.
- [ ] T056 Update `docs/backend/README.md` with a link to fullstack API integration verification notes in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T057 Run backend regression tests with `python -m pytest src/apps/tests/ -v` and record the result in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T058 Run backend security-focused tests with `python -m pytest src/apps/tests/security/test_secret_hygiene.py -v` and record the result in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T059 Run frontend build validation with `cd src/web; npm run build` and record the result in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T060 Run static scans for secrets, `LIVE_TRADING_ENABLED=false`, forbidden backend paths, and MSW default disablement across `.env.example`, `src/apps/`, `src/db/`, and `src/web/`; record commands and results in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T061 Start backend with `uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000` and frontend with `cd src/web; npm run dev`, then record dashboard, market, bots, and alerts smoke-check results on `009-fullstack-api-integration` before final merge into `develop` in `specs/009-fullstack-api-integration/quickstart.md`.
- [ ] T062 Run `git diff --check` and resolve whitespace or conflict marker issues in changed files before completion.
- [ ] T063 Mark completed tasks in `specs/009-fullstack-api-integration/tasks.md` only after each corresponding verification command or file inspection has passed.

---

## Dependencies and Execution Order

### Phase Dependencies

- Phase 1 must complete before any implementation tasks.
- Phase 2 must complete before Phases 3 through 7.
- Phase 3, Phase 4, Phase 6, and Phase 7 can proceed after Phase 2.
- Phase 5 requires Phase 2 and must complete backend route, service, and FastAPI contract tests before frontend bot integration is considered complete.
- Phase 8 depends on all implementation phases.

### Story Dependencies

- US1 Dashboard depends on shared API client infrastructure and auth/unauthorized handling from Phase 2.
- US2 Market depends on shared API client and WebSocket client infrastructure.
- US3 Bots depends on shared API client infrastructure, auth/unauthorized handling, and the backend simulation list endpoint.
- US4 Alerts depends on shared API client infrastructure and auth/unauthorized handling from Phase 2.
- US5 MSW toggle depends on environment variable schema from Phase 2.

### Parallel Examples

- T004, T005, T006, T007, and T008 can run in parallel because they inspect separate configuration concerns.
- T032 and T033 can run in parallel before the backend bot listing implementation.
- US1, US2, US4, and US5 can be implemented by separate developers after Phase 2 is complete.

---

## Implementation Strategy

### MVP First

Complete Phases 1 and 2, then deliver US1 and US2 first. This proves the feature branch can call the real backend through REST and WebSocket paths before expanding to mutation-heavy bot workflows.

### Incremental Delivery

1. Confirm `009-fullstack-api-integration` as the integration branch and `develop` as the final target branch.
2. Incorporate backend and frontend work while preserving `src/apps/`, `src/db/`, and `src/web/`.
3. Build shared API, auth, error, and WebSocket infrastructure.
4. Integrate Dashboard.
5. Integrate Market.
6. Integrate Bots, including backend list endpoint and OpenAPI contract test if still missing.
7. Integrate Alerts.
8. Lock MSW behind explicit mock mode.
9. Run backend tests, security scan, frontend build, and local smoke checks before final merge into `develop`.


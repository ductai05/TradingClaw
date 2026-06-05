# Phase 0 Research: Full-Stack API Integration

## Decision 1: Use `develop` as the unified integration branch created from the stable base

**Decision**: Create or reset a `develop` branch from `main` unless implementation verifies a safer stable base. Merge `origin/feat/backend` first, then `origin/feat/frontend`.

**Rationale**: The requested merge order protects backend safety and database layout before introducing frontend files. Current branch inventory shows `main`, `origin/feat/backend`, `origin/feat/frontend`, and `origin/feature/web`. The backend branch already contains the current backend and Speckit work. The frontend branch contains the full `src/web` tree.

**Alternatives considered**:

- Merge frontend first: rejected because shared files such as `.gitignore`, `.env.example`, root README, and Speckit files should preserve backend safety defaults first.
- Use current Speckit branch as `develop`: rejected because the feature implementation should produce the requested `develop` branch explicitly.

## Decision 2: Preserve both source roots without cross-contamination

**Decision**: Keep backend runtime code in `src/apps`, database scripts in `src/db`, and frontend code in `src/web`.

**Rationale**: The backend constitution governs `src/apps` and `src/db`. The feature introduces frontend changes but no current constitution principle governs `src/web`; the plan records this as a Prompt C governance gap. The implementation should still treat `src/web` as the approved frontend root.

**Alternatives considered**:

- Move frontend files to a different root: rejected because existing Vite project, package files, and branch history are under `src/web`.
- Add frontend code under root or backend folders: rejected because it would blur deployment and testing boundaries.

## Decision 3: Frontend hooks currently target mock-oriented endpoints

**Decision**: Replace feature API functions while keeping React Query hook structure.

**Current evidence**:

| Area | Current files | Current behavior |
| --- | --- | --- |
| Dashboard | `src/web/src/features/dashboard/api.ts`, `use-portfolio.ts`, `use-forecast.ts` | Calls `/api/forecast/latest`, `/api/forecast/fear-greed`, and `/api/portfolio` through `apiAdapter`; these are MSW-only endpoints. |
| Market | `src/web/src/features/market/api.ts`, `use-candles.ts`, `use-signal.ts` | Calls `/api/market/{symbol}/candles`, `/api/market/{symbol}/ticker`, and `/api/market/{symbol}/signal`; these do not match current backend paths. |
| Bots | `src/web/src/features/bots/api.ts`, `use-bots.ts` | Calls `/api/bots` and `/api/bots/{id}`; current backend supports `/api/v1/bots/simulations` create, `/api/v1/bots/simulations/{id}` read, `/ticks`, and `/stop`, but no list endpoint. |
| Alerts | `src/web/src/features/alerts/index.tsx` | Static empty state; no backend call yet. |

**Rationale**: Hooks already use TanStack Query, which is a suitable place to add loading, error, retry, and stale-state behavior. The API functions need backend path changes and response transformations.

**Alternatives considered**:

- Keep current mock paths and proxy them in the backend: rejected because it adds duplicate backend surfaces and bypasses existing documented contracts.
- Delete mocks and rewrite screens from scratch: rejected because mocks must remain and screen structure already exists.

## Decision 4: Restore and replace frontend shared client helpers during merge

**Decision**: Preserve `origin/feat/frontend` helper files during the merge, then replace the mock-oriented API client with the required shared clients.

**Current evidence**:

- `origin/feat/frontend` contains `src/web/src/lib/api/adapter.ts`, `src/web/src/lib/api/client.ts`, `src/web/src/lib/query-client.ts`, and `src/web/src/lib/utils.ts`.
- Current backend branch checkout has frontend files but no `src/web/src/lib` directory, while imports reference `@/lib/api/adapter` and `@/lib/query-client`.

**Rationale**: The missing helper files would make the current frontend build fail. The merge must preserve the frontend branch helpers, then the implementation can create the requested `src/web/src/lib/api-client.ts` and `src/web/src/lib/ws-client.ts` and adjust imports.

**Alternatives considered**:

- Keep `src/web/src/lib/api/client.ts` as the only shared client: rejected because the feature explicitly requires `src/web/src/lib/api-client.ts`.
- Continue using an adapter with mock paths: rejected because normal runtime must hit the real backend.

## Decision 5: Backend CORS already allows the local frontend origin

**Decision**: Preserve current CORS default and add or maintain tests instead of changing backend configuration unless merge conflicts remove it.

**Current evidence**:

- `src/apps/core/config.py` defines `CORS_ORIGINS: str = "http://localhost:5173"`.
- `Settings.cors_origin_list` parses comma-separated origins.
- `src/apps/main.py` configures `CORSMiddleware` with `settings.cors_origin_list`.
- `src/apps/tests/core/test_app_config.py` covers single and multiple origin parsing.
- `docs/backend/deployment/environment-variables.md` documents `CORS_ORIGINS` default as `http://localhost:5173`.

**Rationale**: The required local origin is already present. Implementation should guard against regressions during merge, not add redundant configuration.

**Alternatives considered**:

- Hardcode CORS in `main.py`: rejected because settings already provide environment-specific configuration.
- Use wildcard CORS for local development: rejected because explicit origin is safer and already works.

## Decision 6: MSW must be explicit opt-in outside tests

**Decision**: Keep MSW handlers but set normal `.env.development` to real backend mode, with mock mode enabled only through explicit test or storybook-style configuration.

**Current evidence**:

- `src/web/src/main.tsx` starts the MSW browser worker only when `import.meta.env.VITE_ENABLE_MOCKS === "true"`.
- Current `src/web/.env.development` in the frontend branch sets `VITE_ENABLE_MOCKS=true`, which conflicts with the integration requirement.
- Current handler inventory:
  - `portfolio.handlers.ts`: `/api/portfolio`
  - `forecast.handlers.ts`: `/api/forecast/latest`, `/api/forecast/fear-greed`
  - `market.handlers.ts`: `/api/market/{symbol}/candles`, `/api/market/{symbol}/ticker`, `/api/market/{symbol}/signal`
  - `bots.handlers.ts`: `/api/bots`, `/api/bots/{id}`, `/api/bots/{id}/status`

**Rationale**: The activation gate already exists. The main change is environment policy and tests or checks that normal mode does not enable mocks.

**Alternatives considered**:

- Delete handlers: rejected by the feature constraints.
- Enable mocks when backend is unavailable: rejected because it would hide integration failures.

## Decision 7: Frontend environment schema should use `VITE_API_URL` and `VITE_WS_URL`

**Decision**: Replace `VITE_API_BASE_URL` with `VITE_API_URL`, defaulting to `http://localhost:8000/api/v1`, and add `VITE_WS_URL`, defaulting to `ws://localhost:8000/ws/market`.

**Rationale**: The feature explicitly requires `VITE_API_URL` and `VITE_WS_URL`. Including `/api/v1` in the API base URL prevents feature modules from repeating the backend prefix.

**Alternatives considered**:

- Keep `VITE_API_BASE_URL` and append `/api/v1` in each feature: rejected because it conflicts with the requested variable name and increases path duplication.
- Build WebSocket URLs from the HTTP base URL: rejected because WebSocket scheme and path can differ across environments.

## Decision 8: API client uses centralized error normalization and cautious retry

**Decision**: Use one Axios instance in `src/web/src/lib/api-client.ts` and keep retry policy in TanStack Query hooks or query-client defaults. Reads may retry. Mutations such as create simulation, process tick, and stop simulation should not retry automatically unless idempotency is explicit.

**Rationale**: Centralized HTTP setup avoids inconsistent base URLs, auth headers, and error shapes. Mutation retry must not duplicate side effects.

**Alternatives considered**:

- Use raw `fetch` in each feature: rejected because current dependencies include Axios and a shared client is required.
- Let every feature parse errors independently: rejected because UI states would diverge.

## Decision 9: WebSocket client owns connection state and cleanup

**Decision**: Create `src/web/src/lib/ws-client.ts` to manage market stream URL construction, connection lifecycle, ticker frame parsing, ping handling, stale state, reconnect, and cleanup.

**Rationale**: Market streaming is not a one-off fetch. A shared client prevents duplicate subscriptions and leaks when symbols change.

**Alternatives considered**:

- Open `new WebSocket()` directly inside the market component: rejected because reconnect, stale state, and cleanup would be duplicated and hard to test.
- Route WebSocket through Axios: not applicable.

## Decision 10: Backend contract gaps must be resolved explicitly

**Decision**: If the frontend keeps a bot list screen, implementation must either add a backend list endpoint with tests and docs or change the UI to use supported operations only.

**Current evidence**:

- Backend supports `POST /api/v1/bots/simulations`, `GET /api/v1/bots/simulations/{simulation_id}`, `POST /api/v1/bots/simulations/{simulation_id}/ticks`, and `POST /api/v1/bots/simulations/{simulation_id}/stop`.
- Backend does not currently expose `GET /api/v1/bots/simulations` list in `src/apps/api/routes/bots.py`.
- Current frontend bots page expects a list.

**Rationale**: The feature requires bot simulation CRUD through the UI, but current backend read support is by id only. Adding list is reasonable only with backend tests, OpenAPI coverage, docs, and demo updates.

**Alternatives considered**:

- Fake a list client-side: rejected because normal runtime must not use mock data.
- Store created IDs only in frontend state: acceptable only as a temporary UI fallback, but insufficient for a durable list workflow.

## Decision 11: Authentication remains existing backend JWT behavior

**Decision**: Frontend client should attach a bearer token from existing or planned auth state when present, but this feature does not introduce hardcoded dev tokens or a new auth system.

**Rationale**: Monitor, alerts, bot simulations, balances, orders, profile, and credential endpoints require Supabase JWT. Committed Vite variables are visible to the browser, so they must not contain secrets.

**Alternatives considered**:

- Add `VITE_DEV_JWT`: rejected because it encourages committed or leaked bearer tokens.
- Make protected backend endpoints public for local development: rejected because it weakens backend security contracts.

## Decision 12: Validation must cover both branch integration and runtime integration

**Decision**: Final validation should include branch and diff checks, backend tests, frontend build, mock-mode check, CORS check, local server startup, and browser or network verification of real backend calls.

**Rationale**: A merge can succeed while the runtime integration fails. Both levels need explicit evidence.

**Alternatives considered**:

- Only run backend tests and frontend build: rejected because mocks could still intercept requests and hide integration failures.

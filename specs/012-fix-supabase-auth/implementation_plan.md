# Implementation Plan: F-AUTH-FIX Supabase Auth 401 Recovery

**Branch**: `012-fix-supabase-auth`

**Date**: 2026-06-03

**Spec**: `specs/012-fix-supabase-auth/spec.md`

**Canonical For This Workflow**: Yes. `plan.md` is a compatibility pointer for local Speckit helper scripts.

**Status**: Draft

**Input**: Feature specification from `specs/012-fix-supabase-auth/spec.md`, plus user request to trace login to API request flow, add an auth ready gate, queue token-not-ready requests, retry after token refresh, preserve storage adapter behavior, and add race-condition tests.

## Summary

This feature fixes the post-login protected API 401 failure by making auth readiness an explicit frontend state and using it consistently across route protection and shared API requests.

The traced failure path is:

1. `LoginPage` calls `useAuth().login()`.
2. `login()` calls `supabase.auth.signInWithPassword()`, then writes the mapped session and access token into `auth-store`.
3. `LoginPage` redirects to `/`, which renders the protected Dashboard through `ProtectedRoute`.
4. Dashboard TanStack queries call `getMonitorStatus()` and `getMonitorAlerts()`.
5. Those calls go through `api-client`, which asks `selectAccessToken()` for the bearer token.
6. If Dashboard queries start before `AuthProvider.loadInitialSession()` or `onAuthStateChange()` has committed the session, `selectAccessToken()` returns `null`.
7. The API request is sent without `Authorization`, receives 401, and the current response interceptor immediately calls the unauthorized handler.
8. The unauthorized handler calls `supabase.auth.signOut()` and `logoutCleanup()`, so a temporary token-not-ready state becomes a real logout.

The plan fixes both failure modes: protected routes wait for an explicit `isReady` state before rendering child routes, and the shared API client waits for auth readiness before sending protected requests. When a real 401 occurs after a token was attached, the API client asks the auth provider to perform a single-flight session refresh, retries the failed request once with the refreshed token, and signs out once only when refresh fails or the retry is still rejected.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite 8, Zustand 5, TanStack Query 5.

**Primary Dependencies**: `@supabase/supabase-js` 2.106.2, Axios 1.15.0, React Router 6.30.3, Vitest 4.1.4, Testing Library, shadcn/ui, Radix UI, TailwindCSS.

**Storage**: Supabase Auth browser session storage through the existing custom adapter in `src/web/src/lib/supabase.ts`, using `localStorage` for remembered sessions and `sessionStorage` for browser-session-only sessions. No database changes.

**Testing**: Frontend unit and component tests with Vitest and jsdom. Supabase calls are mocked. Axios adapter tests cover request queuing, header injection, 401 recovery, retry limits, and sign-out coordination. No real network calls.

**Target Platform**: Vite frontend SPA under `src/web`.

**Project Type**: Frontend auth integration reliability fix.

**Performance Goals**:

- Auth-restoration loading state appears within 500 ms when a protected route evaluates before auth is ready.
- Token-not-ready requests wait only until auth readiness resolves or a bounded timeout expires.
- 401 recovery performs at most one session refresh per concurrent invalid-token event.
- Retried requests run at most once per original request to prevent loops.

**Constraints**:

- Frontend application code stays under `src/web/src`.
- Backend JWT verification is unchanged.
- No backend runtime code, database scripts, or legacy backend paths are introduced.
- Supabase, API, and browser-exposed config continue to come from `VITE_*` values.
- Auth tokens, refresh tokens, and raw credentials are not logged, rendered, hardcoded, or included in docs, demos, tests, or error messages.
- The existing custom Supabase storage adapter and local/session persistence switch remain intact.
- All HTTP calls touched by this feature continue through `src/web/src/lib/api-client.ts`.
- The existing shadcn/ui, Radix UI, TailwindCSS, and shared loading components remain the UI foundation.

**Scale/Scope**: Targeted frontend fix across auth provider, auth store, shared API client, protected route, Supabase storage adapter tests, and Dashboard race-condition validation. No broad auth redesign.

**Trading Safety**: `LIVE_TRADING_ENABLED=false` remains the default. This feature does not add order execution, live trading, sandbox trading, or paper-trading behavior.

**Secret Handling**: No raw access tokens, refresh tokens, Supabase keys, JWT secrets, exchange credentials, or bearer values are logged or written into source, docs, demos, tests, or UI. Tests use synthetic token-shaped placeholders only and assert redaction where relevant.

**FastAPI/OpenAPI Contract**: N/A. No backend route, schema, request model, response model, OpenAPI behavior, or backend JWT verifier change is planned.

**Frontend Discipline**: PASS. All implementation stays under `src/web/src`, all browser HTTP traffic remains behind the shared API client, runtime config stays in `VITE_*`, route loading uses shared UI primitives, and auth tokens are not logged in production builds.

## Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend implementation planned. |
| Database scripts under `src/db` | N/A | No database migration or SQL planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading execution behavior is touched. |
| No raw secrets exposed | PASS | Plan requires no token logging, rendering, hardcoding, docs leakage, or demo leakage. |
| Frontend code under `src/web/src` | PASS | All target files are under the approved frontend root. |
| Frontend config from `VITE_*` env vars | PASS | Supabase and API config remain environment-backed. |
| No production auth token logging | PASS | No token logging is introduced, and tests must preserve redaction behavior. |
| Frontend uses shared API client | PASS | All protected request behavior is centralized in `api-client.ts`. |
| Frontend uses established UI library | PASS | Protected-route loading uses existing shared loading UI. |
| Unit tests planned | PASS | Auth provider, auth store, API client, protected route, storage adapter, and dashboard race tests are planned. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP endpoint implementation. |
| Docs update planned | PASS | This plan, research, data model, contract, and quickstart document the integration fix. |
| Demo or minimal runnable example planned | PASS | `quickstart.md` records local validation and manual auth flow checks. |

No constitution violations require complexity justification.

## Architectural Approach

### 1. Auth Store Ready State

Add `isReady: boolean` to `src/web/src/stores/auth-store.ts`.

State semantics:

- Initial state: `loading: true`, `initialized: false`, `isReady: false`.
- `setSession(session, token)`: sets user/session/token, clears auth error, sets `initialized: true`, `isReady: true`, and `loading: false`.
- `clearAuthState()` and `logoutCleanup()`: clear user/session/token, set `initialized: true`, `isReady: true`, and `loading: false`.
- `setError(error)`: sets a recoverable auth error and marks readiness true only when restoration has resolved. If implementation needs a separate setter, add `setReady(isReady)` or `finishRestore()` rather than overloading `setLoading`.
- `migrateRememberMe()` keeps its current storage migration behavior and does not imply readiness by itself.

Keep `initialized` for compatibility with existing tests and public auth routes, but make `isReady` the canonical gate for protected routes and API token readiness.

Add selectors:

- `selectAccessToken()`: unchanged return type, reads current access token.
- `selectAuthIsReady()`: returns `isReady`.
- Optional `selectAuthSnapshot()`: returns `{ accessToken, isReady, session, user }` if it reduces duplicate reads.

### 2. Auth Provider Session Synchronization

Update `src/web/src/providers/auth-provider.tsx` to coordinate three responsibilities:

- Install API client providers on mount.
- Restore initial Supabase session and mark readiness exactly once.
- Sync Supabase auth events into the store without deadlocking the Supabase client.

Rules:

- Register `onAuthStateChange` early and keep its callback synchronous.
- Continue mapping `INITIAL_SESSION`, `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`, and `PASSWORD_RECOVERY`.
- On `TOKEN_REFRESHED`, call the existing session sync path so the in-memory access token updates before queued or retried requests continue.
- On initial restore success with no session, mark auth ready with an unauthenticated state, not loading forever.
- On initial restore timeout or error, clear local auth state, mark auth ready, and store a normalized error.
- Expose a single-flight unauthorized recovery handler to `api-client` that uses `supabase.auth.refreshSession()`.
- Coordinate sign-out so multiple 401 responses cannot call `supabase.auth.signOut()` repeatedly.

Supabase docs note that `getSession()` reads the session from the configured storage and refreshes when necessary. The installed `@supabase/auth-js` source also documents that `TOKEN_REFRESHED` should be used to keep an in-memory access token for application requests, and that `refreshSession()` can return a new session regardless of current expiry.

### 3. API Client Token-Not-Ready Queue

Update `src/web/src/lib/api-client.ts` to handle auth readiness before request dispatch.

Proposed API client additions:

- `setApiAuthReadyProvider(provider: (() => boolean) | null)`.
- `notifyApiAuthReady()` or an internal waiter resolved by provider changes.
- `AUTH_TOKEN_READY_TIMEOUT_MS`, bounded below the existing Axios timeout.
- A queue of pending request resolvers waiting for `isReady === true`.

Request interceptor behavior:

1. Ask the token provider for the current access token.
2. If a token is present, attach `Authorization: Bearer <token>`.
3. If no token is present and auth is not ready, enqueue the request until auth becomes ready or a bounded timeout fires.
4. After readiness resolves, read the token again.
5. If a token is now present, attach it.
6. If auth is ready and no token exists, let the request continue unauthenticated so normal unauthorized handling can settle the route. Do not sign out from the request interceptor.

This preserves centralized HTTP behavior and prevents Dashboard requests from being sent without a token while `loadInitialSession()` is still resolving.

### 4. 401 Refresh and Retry Contract

Extend unauthorized handling without losing the existing handler shape.

Recommended shape:

```ts
export interface ApiUnauthorizedContext {
  config: AxiosRequestConfig
  status?: number
  hadAuthorization: boolean
}

export interface ApiUnauthorizedDecision {
  retry: boolean
  token?: string | null
}

export type ApiUnauthorizedHandler =
  (context: ApiUnauthorizedContext) =>
    | void
    | ApiUnauthorizedDecision
    | Promise<void | ApiUnauthorizedDecision>
```

Response interceptor behavior:

1. Normalize the error.
2. Only consider refresh recovery for 401 or 403.
3. If the failed request has already been retried, call final unauthorized handling and reject.
4. If the failed request had no Authorization header and auth was not ready at dispatch time, wait for readiness and retry once if a token appears.
5. If the failed request had Authorization, call the unauthorized recovery handler.
6. If the handler returns `{ retry: true, token }`, clone the original config, attach the new token, mark the config as retried, and call `apiClient.request()` once.
7. If recovery returns no retry, reject the normalized error after final sign-out coordination.

Auth provider recovery behavior:

- Use a single `refreshSession()` promise shared by concurrent 401s.
- On refresh success with a session, call `syncSession(session, "token_refreshed")` and return the refreshed token.
- On refresh error or missing session, call sign-out cleanup once and return no retry.
- Do not call `signOut()` when the request merely raced auth readiness.

### 5. Protected Route Ready Gate

Update `src/web/src/components/shared/protected-route.tsx`:

- Use `isReady` as the protected route gate.
- Render `<LoadingSpinner fullPage />` while `!isReady` or `loading`.
- Redirect only when `isReady` is true and the user is not authenticated.
- Remove local expiry-based redirect as the first-line behavior. Expired access tokens are recoverable through Supabase auto-refresh or `refreshSession()`, and premature expiry redirects bypass the recovery path.

`PublicAuthRoute` can continue using `initialized` and `loading`, or it can also adopt `isReady` for consistency if tests are updated together. The implementation should avoid widening scope unless required by type compatibility.

### 6. Supabase Storage Adapter Verification

Keep `src/web/src/lib/supabase.ts` behavior intact:

- `persistSession: true`.
- `autoRefreshToken: true`.
- `detectSessionInUrl: true`.
- `storageKey: SUPABASE_STORAGE_KEY`.
- `storage: createSupabaseStorage()`.
- `getItem`, `setItem`, and `removeItem` backed by the active local or session storage mode.
- `removeItem` clears both storage locations to prevent stale sessions.

Add tests that prove:

- `createSupabaseStorage()` reads and writes to `sessionStorage` when active mode is `session`.
- It reads and writes to `localStorage` when active mode is `local`.
- `migrateAuthStorage("local")` preserves the Supabase storage payload in local storage and prunes session storage.
- `migrateAuthStorage("session")` preserves the payload in session storage and prunes local storage.
- A simulated reload reads `AUTH_STORAGE_MODE_KEY` and restores the active storage mode before Supabase session restoration.

### 7. Test Plan

Add or update targeted tests:

- `auth-store.test.ts`: `isReady` defaults false, becomes true on session set, clear auth state, logout cleanup, and restoration error finish.
- `auth-provider.test.tsx`: initial session restore sets `isReady`; timeout sets `isReady` and error; `TOKEN_REFRESHED` updates access token; concurrent unauthorized recovery calls share one refresh; failed refresh signs out once.
- `api-client.test.ts`: bearer token injection remains; requests wait while auth is not ready; queued requests attach token after readiness; queued requests time out cleanly; 401 with refresh decision retries once; retry failure does not loop; concurrent 401s do not call handler repeatedly.
- `protected-route.test.tsx`: route waits for `isReady`; authenticated ready state renders protected content; unauthenticated ready state redirects; expired local session no longer redirects before recovery.
- `supabase.test.ts` or `auth-store.test.ts`: storage adapter persistence across local/session mode and simulated reload.
- `dashboard` hook or page test: Dashboard requests after login wait for auth readiness and receive Authorization headers.

### 8. Validation Commands

Run from `src/web`:

```powershell
npm test -- --run src/web/src/stores/auth-store.test.ts src/web/src/providers/auth-provider.test.tsx src/web/src/lib/api-client.test.ts src/web/src/components/shared/protected-route.test.tsx src/web/src/features/dashboard/use-dashboard-data.test.tsx
npm run build
```

Run broader validation before closing implementation:

```powershell
npm test
npm run lint
npm run build
```

Static scans from repository root:

```powershell
rg -n "console\\.(log|debug|info|warn|error).*token|Bearer " src/web/src
rg -n "backend/app|backend/migrations" src specs/012-fix-supabase-auth
rg -n "LIVE_TRADING_ENABLED\\s*=\\s*true" src specs/012-fix-supabase-auth
rg -n "setApiAuthTokenProvider|setApiUnauthorizedHandler|setApiAuthReadyProvider" src/web/src
```

Expected results:

- No production token logging.
- No legacy backend paths introduced.
- No live trading enablement.
- API auth provider registrations remain centralized in `AuthProvider`.

## Project Structure

### Documentation (this feature)

```text
specs/012-fix-supabase-auth/
|-- spec.md
|-- plan.md
|-- implementation_plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- auth-recovery-contract.md
`-- checklists/
    `-- requirements.md
```

### Source Code (repository root)

```text
src/web/src/
|-- providers/
|   |-- auth-provider.tsx
|   `-- auth-provider.test.tsx
|-- lib/
|   |-- api-client.ts
|   |-- api-client.test.ts
|   |-- supabase.ts
|   `-- supabase.test.ts
|-- stores/
|   |-- auth-store.ts
|   `-- auth-store.test.ts
|-- components/shared/
|   |-- protected-route.tsx
|   `-- protected-route.test.tsx
|-- features/dashboard/
|   |-- hooks/use-dashboard-data.ts
|   `-- use-dashboard-data.test.tsx
`-- hooks/
    `-- use-auth.ts
```

No files are planned under `src/apps`, `src/db`, `backend/app`, or `backend/migrations`.

**Structure Decision**: Implement the reliability fix in existing frontend auth and shared client modules. Keep provider, store, route, and API client responsibilities separate: store owns readiness state, provider owns Supabase synchronization and refresh, API client owns request queuing and retry, route owns render gating, storage adapter owns persistence mode.

## Design Artifacts

Generated planning artifacts:

- `specs/012-fix-supabase-auth/implementation_plan.md`
- `specs/012-fix-supabase-auth/plan.md`
- `specs/012-fix-supabase-auth/research.md`
- `specs/012-fix-supabase-auth/data-model.md`
- `specs/012-fix-supabase-auth/contracts/auth-recovery-contract.md`
- `specs/012-fix-supabase-auth/quickstart.md`

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend implementation planned. |
| Database scripts under `src/db` | N/A | No database migration or SQL planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Trading behavior is not touched. |
| No raw secrets exposed | PASS | Plan and contracts prohibit token logging, rendering, hardcoding, and doc leakage. |
| Frontend code under `src/web/src` | PASS | All planned source changes stay under approved frontend root. |
| Frontend config from `VITE_*` env vars | PASS | Existing Supabase and API env usage remains. |
| No production auth token logging | PASS | Static scan and tests are planned. |
| Frontend uses shared API client | PASS | Queue and retry behavior are centralized in `api-client.ts`. |
| Frontend uses established UI library | PASS | Existing loading components and UI stack are retained. |
| Unit tests planned | PASS | Race-condition and retry tests are explicitly listed. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP route implementation. |
| Docs update planned | PASS | Speckit plan, research, model, contract, and quickstart are updated. |
| Demo or minimal runnable example planned | PASS | Quickstart contains targeted validation and manual auth flow. |

## Complexity Tracking

No constitution violations require justification.

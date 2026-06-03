# Quickstart: F-AUTH-FIX Supabase Auth 401 Recovery

## Prerequisites

- Frontend environment values are configured in `src/web/.env` or equivalent:
  - `VITE_API_URL`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- Do not add service-role keys, JWT secrets, raw access tokens, or refresh tokens to frontend env files.
- Unit tests must run offline with mocked Supabase and Axios behavior.

## Diagnostic Trace

Current login and Dashboard startup flow:

1. `LoginPage` calls `useAuth().login()` and redirects to the requested route after `signInWithPassword()` returns a session.
2. `useAuth().login()` writes the mapped Supabase session and access token into `auth-store` with the selected local or session storage mode.
3. `AuthProvider` also restores and syncs Supabase state through `getSession()` and `onAuthStateChange()`.
4. `ProtectedRoute` renders the Dashboard after auth readiness has settled.
5. Dashboard TanStack queries call `getMonitorStatus()` and `getMonitorAlerts()`, both through `src/web/src/lib/api-client.ts`.
6. The API request interceptor reads the current access token, waits briefly if auth is not ready and no token exists, then re-reads the token before dispatch.
7. If the backend returns 401 after an Authorization header was sent, the provider runs one shared `refreshSession()` recovery and the API client retries the original request once with the refreshed token.
8. If refresh fails, cleanup runs once and the route settles into the login screen without a repeated sign-out loop.

Failure point fixed by this feature:

- Previously, Dashboard queries could start while `selectAccessToken()` still returned `null`. The request was sent without Authorization, received 401, and the unauthorized handler immediately called `signOut()`, converting a temporary restoration race into a real logout.

## Targeted Validation

Run from `src/web`:

```powershell
npm test -- --run src/stores/auth-store.test.ts src/providers/auth-provider.test.tsx src/lib/api-client.test.ts src/components/shared/protected-route.test.tsx src/lib/supabase.test.ts src/features/dashboard/use-dashboard-data.test.tsx
```

Expected outcome:

- Auth store readiness tests pass.
- Auth provider initial restore, token refresh, timeout, and sign-out coordination tests pass.
- API client token wait queue and 401 retry tests pass.
- Protected route waits for auth readiness before rendering child routes.
- Dashboard requests include Authorization after auth readiness resolves.

Last recorded result:

- 2026-06-03: targeted auth, API client, route, storage, and Dashboard regression suite passed, 33 tests.

## Build Validation

Run from `src/web`:

```powershell
npm run build
```

Expected outcome:

- TypeScript compile passes.
- Vite production build passes.
- No TypeScript errors from `isReady`, unauthorized handler context, or retry config metadata.

## Full Frontend Validation

Run from `src/web` before closing implementation:

```powershell
npm test
npm run lint
npm run build
```

Last recorded result on 2026-06-03:

- `npm test`: PASS, 70 test files and 193 tests.
- `npm run lint`: PASS with one existing MSW worker warning in `public/mockServiceWorker.js`.
- `npm run build`: PASS, TypeScript project build and Vite production build completed.

## Implementation Closeout

Primary auth files changed:

- `src/web/src/stores/auth-store.ts`
- `src/web/src/providers/auth-provider.tsx`
- `src/web/src/lib/api-client.ts`
- `src/web/src/components/shared/protected-route.tsx`
- `src/web/src/lib/supabase.ts` was preserved; coverage was added in `src/web/src/lib/supabase.test.ts`.

Regression tests added or updated:

- `src/web/src/stores/auth-store.test.ts`
- `src/web/src/providers/auth-provider.test.tsx`
- `src/web/src/lib/api-client.test.ts`
- `src/web/src/components/shared/protected-route.test.tsx`
- `src/web/src/features/dashboard/use-dashboard-data.test.tsx`
- `src/web/src/lib/supabase.test.ts`

Docs updated:

- `src/web/README.md`
- `specs/012-fix-supabase-auth/quickstart.md`
- `specs/012-fix-supabase-auth/tasks.md`

Demo status:

- No new runnable demo was added. The quickstart manual flow remains the runnable verification guide. Live credential verification was not run in this workspace because no backend process or Supabase test credentials were available.

## Static Safety Scans

Run from repository root:

```powershell
rg -n "console\\.(log|debug|info|warn|error).*token|Bearer " src/web/src
rg -n "backend/app|backend/migrations" src specs/012-fix-supabase-auth
rg -n "LIVE_TRADING_ENABLED\\s*=\\s*true" src specs/012-fix-supabase-auth
rg -n "service_role|JWT_SECRET|refresh_token.*console|access_token.*console" src/web/src specs/012-fix-supabase-auth
```

Expected outcome:

- No production token logging.
- No hardcoded service-role key or JWT secret.
- No legacy backend paths.
- No live-trading enablement.

Last recorded result on 2026-06-03:

- Token logging scan: PASS for console-token logging. Matches were limited to Authorization header construction and synthetic test/redaction fixtures.
- Secret scan: PASS for frontend runtime code. The only match was this quickstart command text.
- Forbidden backend path scan: PASS for runtime source. Matches were documentation command text and existing backend tests that assert legacy paths are absent.
- `LIVE_TRADING_ENABLED=true` scan in `src` and this feature spec: PASS, no matches.
- Auth provider registration scan: PASS. Runtime registration is centralized in `src/web/src/providers/auth-provider.tsx`; remaining matches are API client exports and tests.

## Manual Flow Check

Use a local frontend and backend environment with valid Supabase test credentials.

1. Start the backend API with normal auth verification enabled.
2. Start the frontend dev server from `src/web`.
3. Open `/login`.
4. Sign in with valid test credentials.
5. Confirm redirect to `/`.
6. Confirm Dashboard data loads without a 401 error state.
7. Refresh `/`.
8. Confirm the app shows auth restoration loading, then protected content.
9. Simulate token expiry or shorten token validity in a controlled test project.
10. Confirm the first protected request after expiry refreshes the session, retries once, and keeps the user signed in.

Do not run this manual flow with live trading enabled. This feature does not require or permit live trading.

## Manual Verification Record

Record final local verification here after running with valid test credentials:

| Check | Result |
| --- | --- |
| Valid login redirects to `/` and Dashboard data loads without a 401 error state | Automated coverage for form submit and post-auth Dashboard request race passed. Live credential browser verification was not run because no test credentials or backend process were available in this workspace. |
| Dashboard requests include Authorization after auth readiness resolves | PASS, covered by `use-dashboard-data.test.tsx`. |
| Page refresh on `/` preserves a valid remembered session | PASS, covered by Supabase storage adapter local-mode and simulated reload tests. |
| Page refresh on `/` preserves a browser-session-only session | PASS, covered by Supabase storage adapter session-mode tests. |
| Expired token refresh retries the original request once and keeps the user signed in | PASS, covered by API client and AuthProvider refreshed-token retry tests. |
| Failed refresh signs out once and redirects to `/login` without route loops | PASS, covered by API retry-limit behavior and AuthProvider failed-refresh cleanup tests. |
| Raw access token and refresh token are absent from console output, UI, docs, and test artifacts | PASS for raw secrets. Synthetic token-shaped strings remain only in redaction and Authorization tests. |
| `LIVE_TRADING_ENABLED=false` remains unchanged | PASS, no `LIVE_TRADING_ENABLED=true` matches in `src` or this feature spec. |

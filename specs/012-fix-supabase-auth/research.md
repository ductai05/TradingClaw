# Research: F-AUTH-FIX Supabase Auth 401 Recovery

## Decision 1: Use explicit auth readiness as the route and request gate

**Decision**: Add `isReady` to the auth store and use it to gate protected route rendering and API request dispatch.

**Rationale**: The current `loading` and `initialized` flags are close to the needed behavior, but they are not explicit enough for the API client. The failure occurs when `api-client` reads `selectAccessToken()` before session restoration or auth event sync has committed the token. A distinct readiness flag gives both `ProtectedRoute` and `api-client` a stable signal.

**Alternatives considered**:

- Use only `initialized`: works for routes, but the API client still lacks a direct readiness provider and would continue treating `null` token as final.
- Delay Dashboard query hooks: fixes only Dashboard and leaves other protected requests vulnerable.
- Call Supabase directly inside every query hook: violates shared client discipline and spreads auth recovery logic.

## Decision 2: Keep the in-memory access token synchronized from auth events

**Decision**: Continue syncing session events in `AuthProvider`, and ensure `TOKEN_REFRESHED` updates the store access token before queued or retried requests continue.

**Rationale**: Supabase JavaScript docs and installed `@supabase/auth-js` source state that `TOKEN_REFRESHED` is emitted when new tokens are fetched and recommend storing the access token in memory for application use. The current store already holds `accessToken`, so the right fix is to make readiness and refresh coordination reliable around that existing memory token.

**Alternatives considered**:

- Call `supabase.auth.getSession()` for every API request: Supabase docs discourage frequent calls for this purpose, and it increases request latency.
- Store tokens in React component state only: does not help shared non-component code such as Axios interceptors.

## Decision 3: Queue token-not-ready requests in the shared API client

**Decision**: Add a bounded wait queue in `api-client.ts` for requests started while auth is not ready and no token is available.

**Rationale**: The shared API client is the only place that can consistently protect all HTTP requests. Queueing prevents premature unauthenticated requests during initial restoration or post-login redirect while keeping components free of duplicated auth checks.

**Alternatives considered**:

- Rely exclusively on `ProtectedRoute`: route gating is necessary but insufficient because protected requests can originate outside Dashboard or in tests that mount hooks directly.
- Retry all 401 responses without queueing: still sends avoidable unauthenticated requests and still risks false sign-out on the first response.

## Decision 4: Retry 401 once after single-flight session refresh

**Decision**: Extend unauthorized handling so 401/403 responses can trigger a single shared `supabase.auth.refreshSession()` call and retry the original request once with the refreshed token.

**Rationale**: Supabase sessions use short-lived access tokens and refresh tokens. The JavaScript reference says `refreshSession()` returns a new session and can retrieve the current session when no argument is passed. A single-flight refresh prevents multiple simultaneous Dashboard requests from racing refresh token usage.

**Alternatives considered**:

- Immediately sign out on any 401: current behavior causes the reported logout loop and treats refreshable expiry as invalid auth.
- Retry indefinitely: risks request loops and repeated server load.
- Refresh separately per failed request: increases race risk and duplicates work.

## Decision 5: Stop treating local JWT expiry as route-level logout

**Decision**: Remove route-level local expiry redirect from `ProtectedRoute` and let Supabase refresh plus API recovery determine whether the session is recoverable.

**Rationale**: Supabase Auth is designed around short-lived access tokens and refresh. Redirecting from the route solely because `expiresAt` is in the past bypasses the refresh path and can log out a recoverable session.

**Alternatives considered**:

- Keep local expiry redirect and add a manual refresh in `ProtectedRoute`: mixes route rendering with auth client operations and risks Supabase lock issues.
- Ignore expiry everywhere: not acceptable without API recovery. The chosen path handles expiry through refresh and bounded retry.

## Decision 6: Verify custom storage without replacing it

**Decision**: Keep `createSupabaseStorage()` and add tests proving local/session persistence, migration, removal, and simulated reload behavior.

**Rationale**: The spec explicitly requires keeping the custom storage adapter. Supabase docs support custom storage objects implementing `getItem`, `setItem`, and `removeItem`, and the existing client is configured with `persistSession: true`, `autoRefreshToken: true`, and `storageKey: SUPABASE_STORAGE_KEY`.

**Alternatives considered**:

- Switch to default localStorage: violates the session/local persistence switch.
- Move to cookie or SSR storage: out of scope for this Vite SPA and not needed for browser-only session restoration.

## Decision 7: No backend or database changes

**Decision**: Do not change backend JWT verification, FastAPI routes, database schemas, migrations, or docs under `docs/backend`.

**Rationale**: The failure is in frontend session readiness and retry coordination. The backend is expected to continue rejecting unauthenticated or expired bearer tokens.

**Alternatives considered**:

- Relax backend JWT verification: violates the spec and weakens security.
- Add a backend auth proxy: larger architecture change with no evidence it is needed.

## External Documentation Checked

- Supabase User Sessions: https://supabase.com/docs/guides/auth/sessions
- Supabase JavaScript `getSession`: https://supabase.com/docs/reference/javascript/auth-getsession
- Supabase JavaScript `onAuthStateChange`: https://supabase.com/docs/reference/javascript/auth-onauthstatechange
- Supabase JavaScript `refreshSession`: https://supabase.com/docs/reference/javascript/auth-refreshsession
- Supabase Auth changelog filter checked for recent auth-breaking context: https://supabase.com/changelog?tags=auth

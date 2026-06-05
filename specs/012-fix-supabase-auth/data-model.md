# Data Model: F-AUTH-FIX Supabase Auth 401 Recovery

## AuthStoreState

Represents frontend auth state shared by routes, hooks, and API client providers.

### Fields

- `user`: mapped authenticated user or `null`.
- `session`: mapped authenticated session or `null`.
- `accessToken`: current access token string or `null`.
- `rememberMe`: whether the session should use local storage persistence.
- `storageMode`: `local` or `session`.
- `loading`: whether an auth operation is currently active.
- `initialized`: existing compatibility flag indicating initial auth resolution has completed.
- `isReady`: canonical readiness flag for protected route and API request gating.
- `error`: normalized auth error or `null`.
- `lastAuthEvent`: last mapped auth event or `null`.

### Validation Rules

- `isReady` is false before initial restoration resolves.
- `isReady` is true after a session is set, auth state is cleared, logout cleanup completes, or initial restoration fails.
- `accessToken` is non-null only when `session` and `user` are present.
- `logoutCleanup()` clears both auth storage locations and resets `storageMode` to `session`.
- `migrateRememberMe()` moves the Supabase session payload between storage locations without changing the authenticated user by itself.

## AuthReadinessState

Represents the temporary state that protects routes and requests while Supabase session restoration is unresolved.

### States

- `restoring`: initial state, no final auth decision yet.
- `authenticated`: session, user, and access token are available.
- `unauthenticated`: restoration completed without a valid session.
- `restore_error`: restoration failed or timed out, with a normalized error.
- `refreshing`: unauthorized recovery is attempting to refresh the session.
- `signed_out`: confirmed sign-out or invalid session cleanup completed.

### State Transitions

- `restoring` -> `authenticated`: `getSession()` or auth event returns a session.
- `restoring` -> `unauthenticated`: `getSession()` resolves with no session.
- `restoring` -> `restore_error`: `getSession()` errors or times out.
- `authenticated` -> `refreshing`: protected request receives 401 or 403 after an Authorization header was sent.
- `refreshing` -> `authenticated`: `refreshSession()` returns a new session.
- `refreshing` -> `signed_out`: refresh fails or retry remains unauthorized.
- Any state -> `signed_out`: explicit `SIGNED_OUT` event or user-initiated logout.

## ProtectedRequest

Represents a shared API client request that may require bearer authorization.

### Fields

- `config`: Axios request config.
- `hadAuthorization`: whether Authorization was attached before dispatch.
- `authWasReady`: whether auth readiness had resolved before dispatch.
- `retryCount`: number of retry attempts for this original request.
- `queuedAt`: timestamp when waiting for auth readiness began.

### Validation Rules

- A request with no token waits while `isReady` is false.
- A request reads the token again after readiness resolves.
- A retried request is marked so it cannot retry more than once.
- A request never logs or exposes the token value.

## UnauthorizedRecovery

Represents a coordinated 401/403 recovery attempt.

### Fields

- `status`: `idle`, `refreshing`, `recovered`, or `failed`.
- `promise`: active refresh promise or `null`.
- `refreshedToken`: refreshed access token or `null`.
- `signOutStarted`: whether final sign-out cleanup has already started.

### Validation Rules

- Only one refresh promise is active for concurrent unauthorized events.
- Successful refresh updates the auth store before retrying queued requests.
- Failed refresh triggers one sign-out transition.
- Retried unauthorized requests do not start another retry loop.

## SupabaseStorageAdapterState

Represents the selected browser persistence mode for Supabase session storage.

### Fields

- `activeStorageMode`: `local` or `session`.
- `AUTH_STORAGE_MODE_KEY`: browser key storing the selected mode.
- `SUPABASE_STORAGE_KEY`: Supabase storage key for the session payload.

### Validation Rules

- `local` mode reads and writes the session payload from `localStorage`.
- `session` mode reads and writes the session payload from `sessionStorage`.
- Migration preserves the payload in the target storage and removes it from the source storage.
- Removal clears both local and session storage payloads.
- Simulated reload reads `AUTH_STORAGE_MODE_KEY` before session restoration.

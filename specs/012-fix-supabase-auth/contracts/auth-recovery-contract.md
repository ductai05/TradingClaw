# Contract: F-AUTH-FIX Auth Recovery

## Auth Store Contract

### `AuthState.isReady`

`isReady` is the canonical frontend auth readiness flag.

Required behavior:

- Defaults to `false`.
- Becomes `true` after initial session restoration resolves successfully with or without a session.
- Becomes `true` after restoration timeout or restoration error is handled.
- Becomes `true` after `setSession`, `clearAuthState`, and `logoutCleanup`.
- Must not become `true` merely because remember-me storage migration starts.

### Selectors

- `selectAccessToken()` returns the latest in-memory access token or `null`.
- `selectAuthIsReady()` returns the latest `isReady` value.

## Auth Provider Contract

### Initial Restore

On mount:

1. Register API client auth providers.
2. Register `onAuthStateChange` with a synchronous callback.
3. Start initial session restore with the existing timeout.
4. Sync a returned session into the store.
5. Mark auth ready even when no session exists or restore fails.

### Auth Events

Event handling:

- `INITIAL_SESSION`: sync session or ready unauthenticated state.
- `SIGNED_IN`: sync session and access token.
- `TOKEN_REFRESHED`: sync refreshed session and access token.
- `SIGNED_OUT`: run local cleanup once and mark signed out.
- `USER_UPDATED` and `PASSWORD_RECOVERY`: preserve current session sync behavior.

### Unauthorized Recovery

The provider exposes an unauthorized recovery handler to the API client.

Required behavior:

- Uses `supabase.auth.refreshSession()` for recoverable 401/403 events.
- Shares one refresh promise across concurrent unauthorized requests.
- On refresh success, syncs the session and returns a retry decision with the new token.
- On refresh failure, signs out once and returns no retry.
- Does not sign out when the failure was caused by auth readiness still being unresolved.

## API Client Contract

### Request Interceptor

Before dispatch:

1. Read current access token.
2. Attach bearer token when present.
3. If token is absent and auth is not ready, wait for readiness with a bounded timeout.
4. Re-read token after readiness resolves.
5. Attach token if one appears.
6. Continue without token only after auth is ready and no token exists.

### Response Interceptor

On 401 or 403:

1. Normalize the error.
2. Do not retry if request was already retried.
3. If auth was not ready when sent, wait for readiness and retry once if a token appears.
4. If Authorization was present, ask the unauthorized recovery handler for a retry decision.
5. Retry once with the refreshed token when recovery succeeds.
6. Reject the normalized error and coordinate final sign-out when recovery fails.

### Loop Prevention

- Each original request may retry at most once.
- Concurrent unauthorized responses share the same refresh attempt.
- Final sign-out cleanup runs at most once per invalid-session event.

## Protected Route Contract

`ProtectedRoute` behavior:

- Render full-page loading while auth is not ready.
- Render protected child routes only when auth is ready and authenticated.
- Redirect to login only when auth is ready and unauthenticated.
- Do not redirect solely because the local access token expiry timestamp has passed.

## Supabase Storage Contract

The custom storage adapter remains in place.

Required behavior:

- Uses `SUPABASE_STORAGE_KEY`.
- Uses `localStorage` when the active mode is `local`.
- Uses `sessionStorage` when the active mode is `session`.
- Removes the session payload from both storage locations on cleanup.
- Preserves the selected storage mode under `AUTH_STORAGE_MODE_KEY`.
- Supports page refresh and module reload tests without changing the public storage keys.

## Dashboard Race Contract

Dashboard protected data requests must not fire unauthenticated during post-login or page-refresh restoration.

Validation should prove:

- A Dashboard request started while auth is not ready waits.
- When the session becomes ready, the request includes `Authorization`.
- The first Dashboard request after login does not trigger `signOut()`.
- Multiple Dashboard requests wait together and proceed with the same access token.

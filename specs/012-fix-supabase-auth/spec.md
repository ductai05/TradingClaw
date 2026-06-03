# Feature Specification: Fix Supabase Auth 401

**Feature Branch**: `012-fix-supabase-auth`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "After successful Supabase Auth sign-in, the user is redirected to the Dashboard, but subsequent protected API calls return 401 Unauthorized. Fix session synchronization, token readiness, token refresh retry, session persistence, logout-loop prevention, and auth-restoration loading state without changing backend JWT verification logic, removing the custom storage adapter, hardcoding tokens, or bypassing auth."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Signed-in user reaches a working dashboard (Priority: P1)

A user who signs in with valid credentials can reach the Dashboard and see protected dashboard data load successfully instead of unauthorized failures after redirect.

**Why this priority**: The application is unusable after login until the authenticated session is available to protected data requests.

**Independent Test**: Start from an anonymous browser session, sign in with valid credentials, follow the redirect to Dashboard, and verify protected dashboard requests wait for the restored authenticated state and complete successfully without showing an unauthorized failure or logging the user out.

**Acceptance Scenarios**:

1. **Given** an anonymous user submits valid login credentials, **When** sign-in succeeds and the app redirects to Dashboard, **Then** Dashboard data requests include the current authenticated session and complete successfully.
2. **Given** Dashboard mounts immediately after login redirect, **When** authentication state is still restoring, **Then** protected dashboard content waits behind a loading state instead of firing unauthenticated protected requests.
3. **Given** a protected request cannot obtain a current session because auth restoration is still in progress, **When** the request is attempted, **Then** the app defers or retries after restoration rather than immediately signing the user out.

---

### User Story 2 - User refreshes and keeps the session (Priority: P1)

A signed-in user can refresh the browser on Dashboard or another protected route and remain signed in when the session is still valid.

**Why this priority**: Refreshing a protected page is a routine workflow, and losing the session creates a false authentication failure.

**Independent Test**: Sign in, open Dashboard, refresh the page, and verify the route shows an auth-restoration loading state until the session is recovered, then renders protected content without redirecting to login.

**Acceptance Scenarios**:

1. **Given** a user has a valid remembered session, **When** the user refreshes Dashboard, **Then** the session is restored and Dashboard remains available.
2. **Given** a user has a valid browser-session-only session, **When** the user refreshes within the same browser session, **Then** the session is restored according to the existing session persistence choice.
3. **Given** session restoration is in progress after refresh, **When** protected route checks run, **Then** the app displays a loading state until restoration resolves.

---

### User Story 3 - Expired session refreshes and retries once (Priority: P2)

A signed-in user whose access session expires can continue using protected workflows when the session can be refreshed, and the failed protected request is retried with the refreshed session.

**Why this priority**: Session expiry is expected behavior; users should not be logged out when a valid refresh path exists.

**Independent Test**: Simulate an expired access session with a valid refresh path, make a protected request, verify the session refresh completes, verify the original request retries once with the refreshed session, and verify the user remains signed in.

**Acceptance Scenarios**:

1. **Given** an authenticated user has an expired access session and a valid refresh path, **When** a protected request receives an unauthorized response, **Then** the app refreshes the session and retries the original request once.
2. **Given** the retried request uses the refreshed session, **When** the protected service accepts it, **Then** the user remains on the current page and sees the requested data.
3. **Given** session refresh fails or the protected service still rejects the retried request, **When** the retry limit is reached, **Then** the app clears stale authentication state once and redirects to login without looping.

---

### User Story 4 - Invalid sessions fail safely without logout loops (Priority: P2)

A user with an invalid, revoked, missing, or malformed session receives a clear path back to login without repeated sign-out cycles or repeated unauthorized request loops.

**Why this priority**: A failed auth recovery path must be bounded and understandable, especially when protected pages mount multiple data regions.

**Independent Test**: Simulate missing, revoked, malformed, and rejected sessions; verify the app does not issue repeated sign-out calls, does not loop between login and Dashboard, and presents a stable login redirect or recoverable error state.

**Acceptance Scenarios**:

1. **Given** no authenticated session exists after restoration completes, **When** a protected route is requested, **Then** the user is redirected to login once.
2. **Given** multiple protected data regions receive unauthorized results from the same invalid session, **When** auth recovery is no longer possible, **Then** the app performs one coordinated sign-out transition rather than one per request.
3. **Given** auth state is temporarily unavailable but restoration has not finished, **When** route protection evaluates, **Then** the app does not treat the user as definitively logged out.

---

### Edge Cases

- Login redirect reaches Dashboard before auth restoration has completed.
- Dashboard or other protected pages mount multiple protected data requests at the same time.
- A protected request starts while auth state has no current session but restoration is still loading.
- A protected request receives unauthorized because the access session expired and refresh is possible.
- A protected request receives unauthorized after refresh fails or after the retried request is still rejected.
- The token refresh event arrives while a protected request is already waiting or retrying.
- Browser refresh occurs on Dashboard, settings, profile, market, bots, alerts, journal, or reports.
- The active persistence mode uses browser-session storage rather than remembered-session storage.
- Stored session data is missing, malformed, expired, revoked, or inconsistent with the current auth state.
- Network failure occurs during session restoration or refresh.
- Multiple unauthorized responses arrive close together and must not produce repeated logout transitions.
- Auth tokens, refresh tokens, raw API secrets, and provider credentials must never be logged, rendered, hardcoded, or exposed in error messages.
- Backend JWT verification behavior, audience checks, issuer checks, expiry checks, and user identity extraction remain unchanged.
- Frontend application code remains under `src/web/src`.
- Frontend configuration for browser-exposed values remains sourced from `VITE_*` environment variables.
- All protected HTTP calls continue through the shared API client with loading, unauthorized, retry, and error states.
- The established custom auth storage adapter and local/session persistence switch remain intact.
- `LIVE_TRADING_ENABLED=false` remains unchanged, and no live-trading behavior is added.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After successful sign-in, the system MUST make the authenticated session available to protected requests before protected Dashboard data regions issue their initial data load.
- **FR-002**: Protected routes MUST display an auth-restoration loading state while the app is determining whether a valid session exists.
- **FR-003**: Protected routes MUST NOT render protected child content until auth restoration has resolved to an authenticated session.
- **FR-004**: Protected routes MUST redirect to login only after auth restoration has completed and no valid session is available.
- **FR-005**: Protected requests MUST use the latest available authenticated session at request time rather than relying on stale or unsynchronized auth state.
- **FR-006**: Protected requests MUST NOT be sent without an authenticated session while auth restoration or refresh is still in progress.
- **FR-007**: When an access session expires and refresh succeeds, the system MUST retry the original protected request once with the refreshed session.
- **FR-008**: When refresh fails or the retried protected request is still unauthorized, the system MUST clear stale auth state and redirect to login exactly once for that invalid-session event.
- **FR-009**: The unauthorized handling path MUST distinguish temporary session unavailability from confirmed invalid authentication.
- **FR-010**: Multiple simultaneous unauthorized protected requests MUST share a coordinated auth recovery or sign-out decision and MUST NOT create repeated sign-out calls.
- **FR-011**: A page refresh on a protected route MUST preserve a valid session according to the existing remembered-session or browser-session persistence choice.
- **FR-012**: The existing custom storage adapter and local/session persistence switch MUST remain in place.
- **FR-013**: Session restoration MUST tolerate missing, malformed, expired, or inconsistent stored session data by resolving to a stable login redirect or recoverable error state.
- **FR-014**: Auth state updates from login, logout, restoration, and refresh MUST keep the application auth state, route protection, and protected request authorization in sync.
- **FR-015**: The system MUST NOT change backend JWT verification rules, expected audience, issuer validation, expiry validation, or user identity extraction.
- **FR-016**: The system MUST NOT hardcode tokens, bypass authentication, use mock authentication for this production flow, or expose raw tokens in UI, logs, errors, source, docs, demos, or collections.
- **FR-017**: All frontend HTTP API calls touched by this feature MUST continue through the shared API client.
- **FR-018**: Frontend application code for this feature MUST remain under `src/web/src`.
- **FR-019**: Frontend browser-exposed Supabase, API, WebSocket, and related configuration MUST continue to come from `VITE_*` environment variables.
- **FR-020**: UI changes for auth-restoration and protected-route loading states MUST use the established frontend component system.
- **FR-021**: This feature MUST include validation evidence for login-to-dashboard success, refresh session preservation, token-expiry refresh and retry, no logout loop, and auth-restoration loading state.
- **FR-022**: This feature MUST NOT add backend runtime code, database scripts, legacy backend paths, or live-trading enablement.

### Key Entities

- **Authenticated User**: A signed-in user with access to protected TradingClaw workflows and a recoverable session lifecycle.
- **Authentication Session**: The user's current authenticated state, including access validity, refresh capability, restoration state, and selected persistence behavior.
- **Auth Restoration State**: The temporary state after login redirect or browser refresh while the app determines whether a valid session exists.
- **Protected Request**: A request for protected application data that must include the current authenticated session and handle restoration, refresh, unauthorized, retry, and failure states consistently.
- **Unauthorized Event**: A protected request outcome that may indicate temporary token expiry, temporary auth unavailability, or confirmed invalid authentication.
- **Persistence Choice**: The user's remembered-session or browser-session-only storage behavior, preserved through the existing storage adapter.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of validation attempts with valid credentials, the user reaches Dashboard after login and all initial protected Dashboard data requests complete successfully without an unauthorized error state.
- **SC-002**: In 100% of validation attempts with a valid stored session, refreshing a protected route restores the session and returns the user to protected content without redirecting to login.
- **SC-003**: In 100% of token-expiry validation cases with a valid refresh path, the original protected request is retried once and succeeds without logging the user out.
- **SC-004**: In 100% of invalid-session validation cases, the app performs at most one sign-out transition and settles on a stable login state without route or request loops.
- **SC-005**: Auth-restoration loading feedback appears within 500 ms of protected route evaluation and remains visible until the session decision is resolved.
- **SC-006**: Protected content is never rendered to anonymous users during route evaluation in validation tests.
- **SC-007**: Production validation shows zero auth tokens, refresh tokens, raw API secrets, or bearer credentials in console logs, visible UI, persisted debug output, captured error messages, docs, demos, or collections.
- **SC-008**: Frontend validation confirms all protected HTTP calls touched by this feature use the shared request layer and include loading, unauthorized, retry, and error states.
- **SC-009**: Frontend tests and production build pass for the auth provider, protected route, shared API client, and affected Dashboard loading behavior.
- **SC-010**: Static scans confirm no backend JWT verification changes, no legacy backend paths, no hardcoded tokens, and no live-trading enablement were introduced.

## Assumptions

- The backend authentication verification behavior is already correct and remains the source of truth for protected API acceptance or rejection.
- The managed authentication provider can restore valid sessions from the existing local or browser-session storage adapter.
- Token refresh is available when the provider reports a refreshable session; non-refreshable sessions are treated as invalid after restoration completes.
- Dashboard and protected route data fetching can wait for auth readiness without reducing user-visible functionality.
- Session persistence follows the existing remember-session choice and does not introduce a new persistence mode.
- No database migrations are expected.
- No backend runtime implementation is planned.
- Existing broad authentication UI and protected route work remains baseline context; this feature is limited to post-login authorization reliability, session restoration, refresh retry, and logout-loop prevention.

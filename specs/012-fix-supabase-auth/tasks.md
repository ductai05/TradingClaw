# Tasks: F-AUTH-FIX Supabase Auth 401 Recovery

**Input**: Design documents from `specs/012-fix-supabase-auth/`

**Prerequisites**: `spec.md`, `implementation_plan.md`, `research.md`, `data-model.md`, `contracts/auth-recovery-contract.md`, `quickstart.md`

**Tests**: Required. The feature explicitly requires regression coverage for auth readiness races, token-not-ready queueing, protected route gating, token refresh retry, storage persistence, and logout-loop prevention.

**Organization**: Tasks are grouped so diagnostics come first, then core fix, route integration, regression coverage, and manual verification. User story phases remain independently testable.

## Phase 1: Diagnostics and Baseline Trace

**Purpose**: Capture the current failure path before changing behavior.

- [x] T001 Trace `LoginPage` sign-in redirect flow in `src/web/src/features/auth/pages/login-page.tsx` and record the login to Dashboard sequence in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T002 Trace `useAuth().login()` session writes in `src/web/src/hooks/use-auth.ts` and identify when `auth-store.accessToken` is populated in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T003 Trace `AuthProvider.loadInitialSession()` and `onAuthStateChange()` ordering in `src/web/src/providers/auth-provider.tsx` and record the race window in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T004 Trace `api-client` request and response interceptors in `src/web/src/lib/api-client.ts` and document the no-token then 401 then sign-out failure point in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T005 [P] Trace Dashboard query startup in `src/web/src/features/dashboard/hooks/use-dashboard-data.ts` and `src/web/src/features/dashboard/dashboard-api.ts` to confirm which protected requests can race auth readiness
- [x] T006 [P] Trace current protected route expiry behavior in `src/web/src/components/shared/protected-route.tsx` and record why route-level JWT expiry redirects bypass refresh recovery
- [x] T007 [P] Inspect existing auth and API tests in `src/web/src/providers/auth-provider.test.tsx`, `src/web/src/lib/api-client.test.ts`, `src/web/src/stores/auth-store.test.ts`, and `src/web/src/components/shared/protected-route.test.tsx` for assumptions that must be preserved

---

## Phase 2: Foundational Core Contracts

**Purpose**: Add shared auth readiness and API recovery contracts that block all story work.

**CRITICAL**: No user story implementation should start until this phase is complete.

- [x] T008 Add `isReady` to the `AuthState` interface and initial Zustand state in `src/web/src/stores/auth-store.ts`
- [x] T009 Add `selectAuthIsReady()` and any needed readiness setter or finish-restore helper in `src/web/src/stores/auth-store.ts`
- [x] T010 Update `setSession`, `clearAuthState`, `logoutCleanup`, and auth error completion behavior to set `isReady` correctly in `src/web/src/stores/auth-store.ts`
- [x] T011 Add API auth readiness provider, readiness notification, bounded wait constants, and request metadata types in `src/web/src/lib/api-client.ts`
- [x] T012 Add unauthorized recovery context and decision types for retry handling in `src/web/src/lib/api-client.ts`
- [x] T013 Update AuthProvider API client registration and cleanup to include token provider, ready provider, readiness notification, and unauthorized recovery handler in `src/web/src/providers/auth-provider.tsx`
- [x] T014 [P] Add or update shared test helpers for delayed auth readiness and Axios adapter observation in `src/web/src/test/auth-test-utils.ts` and `src/web/src/test/api-test-utils.ts`

**Checkpoint**: Shared readiness and recovery contracts exist and compile locally once story implementations are complete.

---

## Phase 3: User Story 1 - Signed-in user reaches a working dashboard (Priority: P1) MVP

**Goal**: After login redirect, Dashboard protected requests wait for the session token and load with Authorization instead of triggering a false logout.

**Independent Test**: Sign in or simulate sign-in, redirect to Dashboard, start Dashboard requests before auth readiness resolves, then confirm the requests wait, attach Authorization after readiness, and do not call sign-out.

### Tests for User Story 1

- [x] T015 [P] [US1] Add auth store readiness regression tests for default false, session set true, cleanup true, and error completion true in `src/web/src/stores/auth-store.test.ts`
- [x] T016 [P] [US1] Add API client token-not-ready queue tests for delayed readiness, post-ready token injection, and bounded timeout in `src/web/src/lib/api-client.test.ts`
- [x] T017 [P] [US1] Add AuthProvider initial restore tests proving `isReady` is false during restore and true after session restore in `src/web/src/providers/auth-provider.test.tsx`
- [x] T018 [P] [US1] Add Dashboard race regression test proving requests started before readiness eventually include Authorization in `src/web/src/features/dashboard/use-dashboard-data.test.tsx`

### Implementation for User Story 1

- [x] T019 [US1] Implement auth store `isReady` state transitions and selectors in `src/web/src/stores/auth-store.ts`
- [x] T020 [US1] Implement request-side wait for auth readiness and token re-read before dispatch in `src/web/src/lib/api-client.ts`
- [x] T021 [US1] Implement AuthProvider initial session readiness notification after restore success, no-session restore, restore error, and timeout in `src/web/src/providers/auth-provider.tsx`
- [x] T022 [US1] Ensure Dashboard API calls remain behind the shared API client with no hook-level Supabase calls in `src/web/src/features/dashboard/dashboard-api.ts` and `src/web/src/features/dashboard/hooks/use-dashboard-data.ts`
- [x] T023 [US1] Update any test fixtures that construct auth state to include `isReady` in `src/web/src/App.test.tsx`, `src/web/src/components/shared/protected-route.test.tsx`, and other affected frontend tests

**Checkpoint**: User Story 1 is independently testable with targeted tests and shows no false sign-out after login redirect.

---

## Phase 4: User Story 2 - User refreshes and keeps the session (Priority: P1)

**Goal**: Refreshing a protected route waits for auth restoration and preserves valid local or browser-session storage.

**Independent Test**: Seed a valid stored session, refresh a protected route in local and session modes, confirm loading while not ready, then confirm protected content without login redirect.

### Tests for User Story 2

- [x] T024 [P] [US2] Add ProtectedRoute tests for `isReady=false` loading, ready authenticated render, and ready unauthenticated redirect in `src/web/src/components/shared/protected-route.test.tsx`
- [x] T025 [P] [US2] Add ProtectedRoute regression test proving expired local session metadata does not redirect before auth recovery in `src/web/src/components/shared/protected-route.test.tsx`
- [x] T026 [P] [US2] Add Supabase storage adapter tests for local mode, session mode, migration, removal, and simulated reload in `src/web/src/lib/supabase.test.ts`
- [x] T027 [P] [US2] Add AuthProvider no-session and restore-timeout readiness tests in `src/web/src/providers/auth-provider.test.tsx`

### Implementation for User Story 2

- [x] T028 [US2] Update `ProtectedRoute` to gate on `isReady` before rendering or redirecting in `src/web/src/components/shared/protected-route.tsx`
- [x] T029 [US2] Remove route-level local expiry redirect as first-line logout behavior in `src/web/src/components/shared/protected-route.tsx`
- [x] T030 [US2] Verify and adjust `useAuth()` return shape so consumers can read `isReady` without breaking existing auth actions in `src/web/src/hooks/use-auth.ts`
- [x] T031 [US2] Preserve `createSupabaseStorage()`, `migrateAuthStorage()`, and `clearAuthStorage()` behavior while making any testability-only exports needed in `src/web/src/lib/supabase.ts`
- [x] T032 [US2] Update public auth route tests only if the `useAuth()` readiness shape changes test fixtures in `src/web/src/features/auth/components/public-auth-route.test.tsx`

**Checkpoint**: User Story 2 is independently testable with local and session storage refresh behavior.

---

## Phase 5: User Story 3 - Expired session refreshes and retries once (Priority: P2)

**Goal**: A real 401 from an expired access token triggers one shared Supabase refresh and retries the original protected request once.

**Independent Test**: Simulate a 401 response after an Authorization header was sent, return a refreshed Supabase session, and confirm the original request retries once with the refreshed token.

### Tests for User Story 3

- [x] T033 [P] [US3] Add API client test for 401 with Authorization causing unauthorized recovery and one retry with refreshed token in `src/web/src/lib/api-client.test.ts`
- [x] T034 [P] [US3] Add API client retry-limit test proving a retried 401 rejects without a second retry in `src/web/src/lib/api-client.test.ts`
- [x] T035 [P] [US3] Add AuthProvider `TOKEN_REFRESHED` test proving refreshed sessions update `selectAccessToken()` in `src/web/src/providers/auth-provider.test.tsx`
- [x] T036 [P] [US3] Add AuthProvider single-flight refresh test proving concurrent unauthorized recovery calls share one `refreshSession()` in `src/web/src/providers/auth-provider.test.tsx`

### Implementation for User Story 3

- [x] T037 [US3] Implement response interceptor retry metadata and one-retry behavior in `src/web/src/lib/api-client.ts`
- [x] T038 [US3] Implement unauthorized handler decision support and refreshed token attachment in `src/web/src/lib/api-client.ts`
- [x] T039 [US3] Implement AuthProvider single-flight `supabase.auth.refreshSession()` recovery and session sync in `src/web/src/providers/auth-provider.tsx`
- [x] T040 [US3] Ensure `TOKEN_REFRESHED` uses the same session sync path as sign-in and initial restore in `src/web/src/providers/auth-provider.tsx`

**Checkpoint**: User Story 3 is independently testable with mocked token expiry and successful refresh.

---

## Phase 6: User Story 4 - Invalid sessions fail safely without logout loops (Priority: P2)

**Goal**: Missing, revoked, malformed, or unrecoverable sessions settle into a stable login state with one coordinated sign-out.

**Independent Test**: Simulate refresh failure and concurrent unauthorized responses, then confirm one sign-out transition and no repeated request or route loop.

### Tests for User Story 4

- [x] T041 [P] [US4] Add API client test for refresh failure rejecting normalized unauthorized error without retry loops in `src/web/src/lib/api-client.test.ts`
- [x] T042 [P] [US4] Add API client concurrent unauthorized test proving the unauthorized handler is not called repeatedly for the same invalid-session event in `src/web/src/lib/api-client.test.ts`
- [x] T043 [P] [US4] Add AuthProvider failed refresh test proving `supabase.auth.signOut()` and `logoutCleanup()` run once in `src/web/src/providers/auth-provider.test.tsx`
- [x] T044 [P] [US4] Add malformed or missing stored session readiness test in `src/web/src/providers/auth-provider.test.tsx`

### Implementation for User Story 4

- [x] T045 [US4] Add final unauthorized cleanup coordination in `src/web/src/providers/auth-provider.tsx`
- [x] T046 [US4] Ensure API client rejects normalized unauthorized errors after failed recovery without recursively invoking retries in `src/web/src/lib/api-client.ts`
- [x] T047 [US4] Ensure auth store cleanup leaves `isReady=true`, `initialized=true`, `loading=false`, and no access token in `src/web/src/stores/auth-store.ts`
- [x] T048 [US4] Confirm login redirect state remains stable after invalid-session cleanup in `src/web/src/components/shared/protected-route.tsx`

**Checkpoint**: User Story 4 is independently testable with failed refresh and concurrent unauthorized scenarios.

---

## Phase 7: Regression, Manual Verification, and Safety

**Purpose**: Prove the fix does not break the existing suite, document manual verification, and audit security boundaries.

- [x] T049 [P] Update the manual auth flow checklist with diagnostic results and final verification steps in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T050 [P] Run targeted frontend tests declared for `src/web/package.json`: `npm test -- --run src/web/src/stores/auth-store.test.ts src/web/src/providers/auth-provider.test.tsx src/web/src/lib/api-client.test.ts src/web/src/components/shared/protected-route.test.tsx src/web/src/features/dashboard/use-dashboard-data.test.tsx`
- [x] T051 Run full frontend tests declared in `src/web/package.json`: `npm test`
- [x] T052 Run frontend lint declared in `src/web/package.json`: `npm run lint`
- [x] T053 Run frontend production build declared in `src/web/package.json`: `npm run build`
- [x] T054 [P] Run static token logging scan from repository root: `rg -n "console\\.(log|debug|info|warn|error).*token|Bearer " src/web/src`
- [x] T055 [P] Run forbidden backend path scan from repository root: `rg -n "backend/app|backend/migrations" src specs/012-fix-supabase-auth`
- [x] T056 [P] Run live-trading safety scan from repository root: `rg -n "LIVE_TRADING_ENABLED\\s*=\\s*true" src specs/012-fix-supabase-auth`
- [x] T057 [P] Run frontend auth provider registration scan from repository root: `rg -n "setApiAuthTokenProvider|setApiUnauthorizedHandler|setApiAuthReadyProvider" src/web/src`
- [x] T058 Record files changed, tests added, docs updated, demo or quickstart updates, and validation commands in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T059 Confirm valid login redirects to `/` and Dashboard data loads without a 401 error state, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T060 Confirm Dashboard requests include `Authorization` after auth readiness resolves, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T061 Confirm page refresh on `/` preserves a valid remembered session, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T062 Confirm page refresh on `/` preserves a valid browser-session-only session, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T063 Confirm token expiry with valid refresh retries the original request once and keeps the user signed in, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T064 Confirm failed refresh signs out once and redirects to `/login` without route loops, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T065 Confirm no raw access token or refresh token appears in console output, visible UI, docs, or test artifacts, then record the result in `specs/012-fix-supabase-auth/quickstart.md`
- [x] T066 Confirm `LIVE_TRADING_ENABLED=false` remains unchanged, then record the result in `specs/012-fix-supabase-auth/quickstart.md`

---

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 1 Diagnostics**: No dependencies.
- **Phase 2 Foundational Core Contracts**: Depends on Phase 1 diagnostic trace.
- **Phase 3 US1**: Depends on Phase 2 and is the MVP.
- **Phase 4 US2**: Depends on Phase 2 and can run after or alongside US1 if route fixtures are coordinated.
- **Phase 5 US3**: Depends on Phase 2 and benefits from US1 API queue work.
- **Phase 6 US4**: Depends on Phase 5 retry metadata and AuthProvider recovery shape.
- **Phase 7 Regression and Safety**: Depends on selected story phases.

### User Story Dependencies

- **US1 Signed-in dashboard**: MVP, starts after foundational contracts.
- **US2 Refresh preserves session**: Can start after foundational contracts, but final route fixture updates should account for US1 store changes.
- **US3 Expired session refresh**: Starts after API unauthorized decision types exist.
- **US4 Invalid sessions fail safely**: Starts after US3 retry and refresh paths exist.

### Parallel Opportunities

- T005, T006, and T007 can run in parallel after T001 to T004 are assigned.
- T014 can run in parallel with T008 to T013 if helper changes do not block type work.
- Test tasks marked `[P]` within each story can be written in parallel before implementation.
- T024 to T027 can run in parallel with T033 to T036 after Phase 2 if different files are assigned carefully.
- T054 to T057 can run in parallel after implementation completes.

## Parallel Execution Examples

### User Story 1

```text
Task A: T015 in src/web/src/stores/auth-store.test.ts
Task B: T016 in src/web/src/lib/api-client.test.ts
Task C: T017 in src/web/src/providers/auth-provider.test.tsx
Task D: T018 in src/web/src/features/dashboard/use-dashboard-data.test.tsx
```

### User Story 2

```text
Task A: T024 and T025 in src/web/src/components/shared/protected-route.test.tsx
Task B: T026 in src/web/src/lib/supabase.test.ts
Task C: T027 in src/web/src/providers/auth-provider.test.tsx
```

### User Story 3

```text
Task A: T033 and T034 in src/web/src/lib/api-client.test.ts
Task B: T035 and T036 in src/web/src/providers/auth-provider.test.tsx
```

### User Story 4

```text
Task A: T041 and T042 in src/web/src/lib/api-client.test.ts
Task B: T043 and T044 in src/web/src/providers/auth-provider.test.tsx
```

## Implementation Strategy

### MVP First

1. Complete Phase 1 diagnostics.
2. Complete Phase 2 readiness and API recovery contract scaffolding.
3. Complete Phase 3 US1 only.
4. Run targeted auth store, AuthProvider, API client, ProtectedRoute, and Dashboard tests.
5. Stop if Dashboard after login still produces any no-token request.

### Incremental Delivery

1. Deliver US1 to stop the post-login Dashboard 401 race.
2. Deliver US2 to cover refresh and storage persistence.
3. Deliver US3 to cover expired-token refresh and retry.
4. Deliver US4 to bound invalid-session cleanup and prevent loops.
5. Run Phase 7 validation and update the implementation closeout.

## Manual Verification Checklist

Manual verification is represented by executable tasks T059 through T066 so every checklist item keeps the required Speckit task ID format.

## Notes

- Do not change backend JWT verification behavior.
- Do not bypass auth or hardcode tokens.
- Do not replace the custom Supabase storage adapter.
- Do not add ad hoc HTTP clients outside `src/web/src/lib/api-client.ts`.
- Keep tests offline with mocked Supabase and Axios adapters.

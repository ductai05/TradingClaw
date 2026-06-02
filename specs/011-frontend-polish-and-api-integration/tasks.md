# Tasks: Frontend Correction Contracts

**Input**: Design documents from `specs/011-frontend-polish-and-api-integration/`

**Prerequisites**: `spec.md`, `implementation_plan.md`, `research.md`, `data-model.md`, `contracts/frontend-correction-contract.md`

**Tests**: Required for each correction contract. All frontend tests must remain offline and deterministic with mocked HTTP, fake WebSocket, fake timers, jsdom localStorage, and mocked toast helpers.

**Organization**: Tasks are grouped by the correction-slice user stories in `spec.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it touches different files or only reads shared context.
- **[Story]**: Maps to the relevant user story in `spec.md`.
- Every task includes exact file paths.
- Frontend application code stays under `src/web/src`.
- No backend code, database scripts, legacy backend paths, or live-trading behavior are in scope.

## Phase 1: Setup and Shared Test Harness

**Purpose**: Establish shared helpers and validation references used by later story work.

- [X] T001 [P] Add correction-slice validation commands and static scans to `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [X] T002 [P] Add correction-slice frontend contract notes to `src/web/README.md`
- [X] T003 [P] Add `notifyCredentialAddUnavailable` or equivalent named info helper in `src/web/src/components/shared/toast-events.tsx`
- [X] T004 [P] Add toast helper coverage for Add Credential informational feedback in `src/web/src/components/shared/toast-events.test.tsx`

---

## Phase 2: Foundational Contract Guards

**Purpose**: Add failing guard tests for cross-cutting contracts before implementation edits.

**CRITICAL**: Complete these tests before implementation so regressions are visible.

- [X] T005 [P] Add a profile endpoint contract assertion for `/profiles/me` in `src/web/src/features/profile/profile-api.test.ts`
- [X] T006 [P] Add a stale stream no-toast regression assertion in `src/web/src/lib/websocket-client.test.ts`
- [X] T007 [P] Add a no-`WatchlistSidebar` market workspace assertion in `src/web/src/features/market/components/market-workspace.test.tsx`
- [X] T008 [P] Add notification preference storage key, load, save, and malformed fallback tests in `src/web/src/features/settings/settings-preferences.test.ts`
- [X] T009 [P] Add API Credentials label and Add Credential button assertions in `src/web/src/features/settings/components/credential-management.test.tsx`

**Checkpoint**: Guard tests exist for every correction contract and should fail before implementation changes are complete.

---

## Phase 3: User Story 1 - Correct Profile API Contract (Priority: P1)

**Goal**: Profile read and update calls use the backend `/profiles/me` current-user contract while `/profile` remains only a frontend route.

**Independent Test**: Run `profile-api.test.ts` and confirm get and patch requests use `API_ENDPOINTS.profile` with `/profiles/me`, with no current-user API call targeting `/profile`.

### Tests for User Story 1

- [X] T010 [P] [US1] Update recorded request expectations for get and patch profile calls in `src/web/src/features/profile/profile-api.test.ts`
- [X] T011 [P] [US1] Add a regression assertion that `API_ENDPOINTS.profile` is not `/profile` in `src/web/src/features/profile/profile-api.test.ts`
- [X] T012 [P] [US1] Confirm router tests still treat `/profile` as an app route in `src/web/src/App.test.tsx`

### Implementation for User Story 1

- [X] T013 [US1] Change `API_ENDPOINTS.profile` from `/profile` to `/profiles/me` in `src/web/src/lib/api-contracts.ts`
- [X] T014 [US1] Verify `getProfile` and `updateProfile` still use `API_ENDPOINTS.profile` through the shared API client without literal endpoint strings in `src/web/src/features/profile/profile-api.ts`
- [X] T015 [US1] Update any profile mock handler or API test fixture that hardcodes `/profile` in `src/web/src/test/api-test-utils.ts`
- [X] T016 [US1] Run targeted profile contract tests from `src/web` with `npm test -- --run src/web/src/features/profile/profile-api.test.ts src/web/src/App.test.tsx`

**Checkpoint**: US1 is complete when profile API calls target `/profiles/me` and `/profile` route coverage still passes.

---

## Phase 4: User Story 2 - Update API Credentials UI Contract (Priority: P1)

**Goal**: Credential settings use API Credentials terminology, preserve the empty-state title, and expose an Add Credential action that emits an info toast.

**Independent Test**: Run credential and settings tests and confirm Add Credential is visible for empty and populated lists, emits one info toast, and does not replace rotate/delete confirmation behavior.

### Tests for User Story 2

- [X] T017 [P] [US2] Update populated credential list tests for `API Credentials` and Add Credential visibility in `src/web/src/features/settings/components/credential-management.test.tsx`
- [X] T018 [P] [US2] Update empty credential state tests to preserve `No exchange credentials connected` and include Add Credential in `src/web/src/features/settings/components/credential-management.test.tsx`
- [X] T019 [P] [US2] Add an Add Credential click test that expects the info toast helper in `src/web/src/features/settings/components/credential-management.test.tsx`
- [X] T020 [P] [US2] Update credentials tab tests from `Exchange API Credentials` to `API Credentials` in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`
- [X] T021 [P] [US2] Update settings page tab label expectations to `API Credentials` in `src/web/src/features/settings/settings-page.test.tsx`

### Implementation for User Story 2

- [X] T022 [US2] Rename the credentials tab label from `Exchange API Credentials` to `API Credentials` in `src/web/src/features/settings/settings-page.tsx`
- [X] T023 [US2] Rename the credentials section heading and supporting copy to API Credentials terminology in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [X] T024 [US2] Add an `onAddCredential` prop to `CredentialManagementProps` in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T025 [US2] Render a header-level Add Credential button for populated credential lists in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T026 [US2] Restructure the empty credential state so the Add Credential button remains visible while preserving `No exchange credentials connected` in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T027 [US2] Wire `onAddCredential` from `CredentialsSettingsTab` to the shared info toast helper in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [X] T028 [US2] Run targeted credential tests from `src/web` with `npm test -- --run src/web/src/features/settings/components/credential-management.test.tsx src/web/src/features/settings/components/credentials-settings-tab.test.tsx src/web/src/features/settings/settings-page.test.tsx`

**Checkpoint**: US2 is complete when labels are standardized, Add Credential emits an info toast, and masked credential safety tests still pass.

---

## Phase 5: User Story 5 - Rework Market Workspace and Stale Stream Feedback (Priority: P2)

**Goal**: Market workspace removes the `WatchlistSidebar` panel, expands chart and AI Signal Panel, and keeps stale stream state inline without the stale toast.

**Independent Test**: Run market workspace and WebSocket tests and confirm stale status is reported without `Market stream is stale.` toast while chart and AI panel remain visible.

### Tests for User Story 5

- [X] T029 [P] [US5] Update WebSocket stale timer test to expect `stale` status and no `Market stream is stale.` toast in `src/web/src/lib/websocket-client.test.ts`
- [X] T030 [P] [US5] Preserve socket error and exhausted reconnect warning toast tests in `src/web/src/lib/websocket-client.test.ts`
- [X] T031 [P] [US5] Update market workspace tests to assert chart and AI Signal Panel regions are present in `src/web/src/features/market/components/market-workspace.test.tsx`
- [X] T032 [P] [US5] Update market workspace tests to assert `WatchlistSidebar` content is absent in `src/web/src/features/market/components/market-workspace.test.tsx`
- [X] T033 [P] [US5] Remove or retire sidebar-specific tests in `src/web/src/features/market/components/watchlist-sidebar.test.tsx` if the component is deleted

### Implementation for User Story 5

- [X] T034 [US5] Remove `notifyStreamWarning("Market stream is stale.")` from stale timeout handling in `src/web/src/lib/websocket-client.ts`
- [X] T035 [US5] Remove the `WatchlistSidebar` import and rendered panel from `src/web/src/features/market/components/market-workspace.tsx`
- [X] T036 [US5] Update `MarketWorkspace` grid classes so `CandlestickChart` and `AiSignalPanel` fill the primary full-bleed layout in `src/web/src/features/market/components/market-workspace.tsx`
- [X] T037 [US5] Keep `PriceTickerBar`, `SymbolSearch`, `SymbolInfoBar`, and `TimeframeSelector` working without sidebar layout dependencies in `src/web/src/features/market/components/market-workspace.tsx`
- [X] T038 [US5] Delete `src/web/src/features/market/components/watchlist-sidebar.tsx` if `rg "WatchlistSidebar" src/web/src` shows no remaining runtime imports
- [X] T039 [US5] Run targeted market tests from `src/web` with `npm test -- --run src/web/src/lib/websocket-client.test.ts src/web/src/features/market/components/market-workspace.test.tsx`

**Checkpoint**: US5 is complete when stale stream timeout has no stale toast and market layout has no rendered sidebar panel.

---

## Phase 6: User Story 7 - Persist Notification Preferences (Priority: P1)

**Goal**: Settings notification preferences persist locally, recover safely from malformed storage, and avoid type/component naming conflicts.

**Independent Test**: Run settings preference tests and settings page tests with jsdom localStorage to confirm hydration, persistence, fallback, and save feedback.

### Tests for User Story 7

- [X] T040 [P] [US7] Add tests for `tradingclaw-notification-preferences` storage key and default loading in `src/web/src/features/settings/settings-preferences.test.ts`
- [X] T041 [P] [US7] Add tests for saving notification preferences to localStorage in `src/web/src/features/settings/settings-preferences.test.ts`
- [X] T042 [P] [US7] Add tests for malformed and partial stored preference fallback in `src/web/src/features/settings/settings-preferences.test.ts`
- [X] T043 [P] [US7] Add settings page tests for hydrating notification toggles from localStorage in `src/web/src/features/settings/settings-page.test.tsx`
- [X] T044 [P] [US7] Add settings page tests for persisting changed notification toggles in `src/web/src/features/settings/settings-page.test.tsx`

### Implementation for User Story 7

- [X] T045 [US7] Add `NOTIFICATION_PREFERENCES_STORAGE_KEY` to `src/web/src/features/settings/settings-schemas.ts`
- [X] T046 [US7] Add `loadNotificationPreferences` and `saveNotificationPreferences` helpers with safe parsing in `src/web/src/features/settings/settings-schemas.ts`
- [X] T047 [US7] Alias the notification preference type as `NotificationPreferenceValues` where needed in `src/web/src/features/settings/settings-schemas.ts`
- [X] T048 [US7] Alias the notification preferences component import as `NotificationPreferencesPanel` in `src/web/src/features/settings/settings-page.tsx`
- [X] T049 [US7] Initialize settings notification state from `loadNotificationPreferences` in `src/web/src/features/settings/settings-page.tsx`
- [X] T050 [US7] Persist notification preference changes through `saveNotificationPreferences` in `src/web/src/features/settings/settings-page.tsx`
- [X] T051 [US7] Preserve explicit Save Settings toast behavior without overwriting stored notification preferences in `src/web/src/features/settings/settings-page.tsx`
- [X] T052 [US7] Run targeted settings preference tests from `src/web` with `npm test -- --run src/web/src/features/settings/settings-preferences.test.ts src/web/src/features/settings/settings-page.test.tsx`

**Checkpoint**: US7 is complete when notification preferences survive refresh, malformed storage falls back safely, and naming conflicts are resolved.

---

## Phase 7: Documentation, Static Scans, and Final Validation

**Purpose**: Prove the correction slice satisfies the feature contracts and constitution gates.

- [X] T053 [P] Update correction implementation evidence in `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [X] T054 [P] Update frontend runtime notes for profile path, notification storage, and credential add action in `src/web/README.md`
- [X] T055 [P] Run static scan for obsolete profile endpoint with `rg -n 'profile:\s*"/profile"' src/web/src/lib/api-contracts.ts`
- [X] T056 [P] Run static scan for stale stream wording with `rg -n "Market stream is stale\\." src/web/src` and document any remaining matches as regression-test expectations only; runtime source must have no matches
- [X] T057 [P] Run static scan for old credential label with `rg -n "Exchange API Credentials" src/web/src`
- [X] T058 [P] Run static scan for runtime market sidebar imports with `rg -n "WatchlistSidebar" src/web/src/features/market`
- [X] T059 [P] Run static scan for raw runtime WebSocket construction with `rg -n "new WebSocket|WebSocket\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts" --glob "!src/web/src/test/**" --glob "!**/*.test.*"`
- [X] T060 [P] Run market workspace responsive viewport validation at `360px`, `768px`, and `1440px`, confirming no horizontal scroll, no sidebar substitute, and usable Candlestick Chart plus AI Signal Panel
- [X] T061 [P] Run raw credential rendering audit for settings credential UI and confirm only masked credential metadata is rendered, with no raw secrets, tokens, or exchange credential values
- [X] T062 Run scope audit confirming the correction slice added no backend code, database scripts, legacy backend paths, or live-trading behavior
- [X] T063 Run full frontend tests from `src/web` with `npm test`
- [X] T064 Run frontend lint from `src/web` with `npm run lint`
- [X] T065 Run production build from `src/web` with `npm run build`
- [X] T066 Summarize files changed, docs updated, tests added, demo impact, and validation commands in `specs/011-frontend-polish-and-api-integration/quickstart.md`

---

## Dependencies and Execution Order

### Phase Dependencies

- **Setup and Shared Test Harness (Phase 1)**: No dependencies.
- **Foundational Contract Guards (Phase 2)**: Depends on Phase 1 and blocks implementation.
- **US1 Profile API Contract (Phase 3)**: Depends on Phase 2.
- **US2 API Credentials UI (Phase 4)**: Depends on Phase 1 toast helper and Phase 2 tests.
- **US5 Market Workspace and Stream (Phase 5)**: Depends on Phase 2 tests.
- **US7 Notification Persistence (Phase 6)**: Depends on Phase 2 tests.
- **Documentation, Static Scans, and Final Validation (Phase 7)**: Depends on all selected user story phases.

### User Story Dependencies

- **US1**: Can start after Phase 2.
- **US2**: Can start after Phase 1 toast helper and Phase 2.
- **US5**: Can start after Phase 2.
- **US7**: Can start after Phase 2.

US1, US5, and US7 can be implemented in parallel after Phase 2 because they touch mostly distinct files. US2 can run in parallel once the toast helper contract is in place.

### Parallel Opportunities

- T001 through T004 can run in parallel.
- T005 through T009 can run in parallel.
- US1 tests T010 through T012 can run in parallel before T013 through T015.
- US2 tests T017 through T021 can run in parallel before T022 through T027.
- US5 tests T029 through T033 can run in parallel before T034 through T038.
- US7 tests T040 through T044 can run in parallel before T045 through T051.
- Static scans and audits T055 through T062 can run in parallel after implementation.

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Complete US1 profile API contract.
3. Run the US1 targeted tests.
4. Stop if profile API path correction is the urgent 404 fix.

### Incremental Delivery

1. Complete Setup and Foundational tests.
2. Implement US1 profile contract and validate.
3. Implement US2 credential label and Add Credential behavior and validate.
4. Implement US5 market layout and stale stream behavior and validate.
5. Implement US7 notification persistence and validate.
6. Run static scans, full tests, lint, build, and documentation close-out.

## Notes

- Existing completed tasks from the broader `011` feature were replaced because this task list targets the correction-slice `implementation_plan.md`.
- If `watchlist-sidebar.tsx` is deleted, remove only runtime code and tests tied to the panel. Do not remove watchlist symbol state that still supports ticker or search behavior.
- Do not add backend code, database migrations, live-trading controls, raw credential rendering, or ad hoc HTTP/WebSocket clients.

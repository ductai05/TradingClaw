# Tasks: Frontend Polish and API Integration

**Input**: Design documents from `/specs/011-frontend-polish-and-api-integration/`

**Prerequisites**: `plan.md`, `spec.md`, approved visual mockups under `designs/`

**Tests**: Required. Frontend tests must run offline and deterministically with mocked Supabase Auth, Axios HTTP, and WebSocket dependencies. No task may introduce real network calls in unit or integration tests.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing. P1 stories are ordered before P2 stories. Cross-cutting foundation tasks block all user-story work.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it touches different files and has no dependency on an incomplete task.
- **[Story]**: User story label from `spec.md`.
- Every task includes an exact file path or validation command target.
- Frontend application code must stay under `src/web/src`.
- Do not add backend code unless a later approved remediation explicitly expands scope.
- Do not create `backend/app` or `backend/migrations`.

---

## Phase 1: Setup and Design Lock

**Purpose**: Confirm design inputs, environment boundaries, and validation assets before implementation work starts.

- [x] T001 Verify all five approved mockup artifacts are present or referenced in `specs/011-frontend-polish-and-api-integration/designs/README.md`
- [x] T002 [P] Add final visual direction notes for all five mockups to `specs/011-frontend-polish-and-api-integration/designs/README.md`
- [x] T003 [P] Confirm frontend runtime variables are documented in `src/web/.env.development`, `src/web/.env.mock`, `src/web/.env.production`, `src/web/.env.test`, and `src/web/.env.example`
- [x] T004 [P] Confirm `LIVE_TRADING_ENABLED=false` remains present in `.env.example`
- [x] T005 [P] Confirm no feature tasks require code outside `src/web/src` by reviewing `specs/011-frontend-polish-and-api-integration/plan.md`
- [x] T006 [P] Confirm no backend legacy paths `backend/app` or `backend/migrations` are planned in `specs/011-frontend-polish-and-api-integration/plan.md`
- [x] T007 [P] Record the visual review approval and five-mockup lock in `specs/011-frontend-polish-and-api-integration/quickstart.md`

---

## Phase 2: Foundational Frontend Infrastructure

**Purpose**: Shared infrastructure that blocks all user stories. User-story implementation must not begin until this phase is complete.

- [x] T008 [P] Add offline Axios test helpers for API client-backed feature tests in `src/web/src/test/api-test-utils.ts`
- [x] T009 [P] Add offline Supabase auth test helpers for logout and auth lifecycle tests in `src/web/src/test/auth-test-utils.ts`
- [x] T010 [P] Add offline WebSocket test helpers for stream integration tests in `src/web/src/test/websocket-test-utils.ts`
- [x] T011 [P] Add shared protected-workflow state type definitions in `src/web/src/lib/protected-workflow-state.ts`
- [x] T012 [P] Add shared API response mappers and endpoint constants for profile, credentials, monitor, alerts, and bot simulations in `src/web/src/lib/api-contracts.ts`
- [x] T013 Add shared API client wrapper methods for authenticated GET, POST, PATCH, PUT, and DELETE feature calls in `src/web/src/lib/api-client.ts`
- [x] T014 Add token redaction and raw credential redaction helpers for frontend API and UI boundaries in `src/web/src/lib/redaction.ts`
- [x] T015 [P] Add redaction helper tests for bearer tokens, JWT-like values, and raw credential field suppression in `src/web/src/lib/redaction.test.ts`
- [x] T016 [P] Add premium HSL theme variables, glassmorphism utilities, focus rings, motion tokens, reduced-motion guards, and skeleton shimmer utilities in `src/web/src/index.css`
- [x] T017 [P] Add reusable glass surface component aligned to approved mockups in `src/web/src/components/shared/glass-surface.tsx`
- [x] T018 [P] Add glass surface rendering tests for variants and accessible class output in `src/web/src/components/shared/glass-surface.test.tsx`
- [x] T019 Add protected workflow state components for loading, empty, unauthorized, validation-error, network-error, and retry states in `src/web/src/components/shared/protected-workflow-state.tsx`
- [x] T020 [P] Add protected workflow state component tests in `src/web/src/components/shared/protected-workflow-state.test.tsx`
- [x] T021 Add centralized toast event helpers for signout, profile, credential, dashboard alert, bot, stream, and boundary events in `src/web/src/components/shared/toast-events.tsx`
- [x] T022 [P] Add toast event tests proving one toast per workflow event in `src/web/src/components/shared/toast-events.test.tsx`
- [x] T023 Add global ErrorBoundary toast hookup for unexpected network and rendering crashes in `src/web/src/components/shared/error-boundary.tsx`
- [x] T024 [P] Add ErrorBoundary toast and fallback tests in `src/web/src/components/shared/error-boundary.test.tsx`
- [x] T025 Add shared WebSocket client support for authenticated URL creation, malformed payload handling, unauthorized close codes, stale status, reconnect backoff, and clean teardown in `src/web/src/lib/websocket-client.ts`
- [x] T026 [P] Add shared WebSocket client tests for malformed payload, unauthorized close, stale, reconnect, close, and no real network behavior in `src/web/src/lib/websocket-client.test.ts`
- [x] T027 Add static scan script documentation for no raw `fetch(`, `axios.create(`, or raw `WebSocket(` outside shared clients in `specs/011-frontend-polish-and-api-integration/quickstart.md`

**Checkpoint**: Shared clients, states, theme primitives, redaction, toast helpers, and offline test utilities are available.

---

## Phase 3: US1 - Complete Auth Lifecycle and Account Operations (P1)

**Goal**: Users can logout from sidebar, topbar, and mobile navigation and can read/update profile data through backend-connected profile flows.

**Independent Test**: Mock Supabase Auth and API calls, execute logout from all navigation surfaces, verify remote signOut, localStorage and sessionStorage cleanup, toast, redirect to `/login`, and profile read/update states.

### Tests for US1

- [x] T028 [P] [US1] Add logout control unit tests for success, remote failure, local cleanup, and redirect behavior in `src/web/src/components/shared/logout-control.test.tsx`
- [x] T029 [P] [US1] Add sidebar logout integration tests in `src/web/src/layouts/sidebar.test.tsx`
- [x] T030 [P] [US1] Add topbar logout integration tests in `src/web/src/layouts/topbar.test.tsx`
- [x] T031 [P] [US1] Add mobile navigation logout tests at 360 px behavior in `src/web/src/components/shared/bottom-nav.test.tsx`
- [x] T032 [P] [US1] Add profile API mapper tests for full name, avatar, risk level, validation errors, unauthorized errors, and network errors in `src/web/src/features/profile/profile-api.test.ts`
- [x] T033 [P] [US1] Add profile page integration tests for loading, empty, unauthorized, validation-error, network-error, retry, save success, and save toast in `src/web/src/features/profile/profile-page.test.tsx`
- [x] T034 [P] [US1] Add settings profile tab integration tests for read/update and shared profile cache refresh in `src/web/src/features/settings/components/profile-settings-tab.test.tsx`
- [x] T035 [P] [US1] Add auth store cleanup regression tests proving logout prunes both localStorage and sessionStorage in `src/web/src/stores/auth-store.test.ts`

### Implementation for US1

- [x] T036 [US1] Implement reusable LogoutControl component with icon, loading state, warning state, Sonner notifications, and redirect behavior in `src/web/src/components/shared/logout-control.tsx`
- [x] T037 [US1] Wire LogoutControl into desktop sidebar account area in `src/web/src/layouts/sidebar.tsx`
- [x] T038 [US1] Wire LogoutControl into topbar account menu or account area in `src/web/src/layouts/topbar.tsx`
- [x] T039 [US1] Wire LogoutControl into mobile navigation surface in `src/web/src/components/shared/bottom-nav.tsx`
- [x] T040 [US1] Strengthen auth logout cleanup to always call remote signOut then prune localStorage, sessionStorage, cached token, and remember-me marker in `src/web/src/hooks/use-auth.ts`
- [x] T041 [US1] Add profile API client functions for get profile and update profile through shared API client in `src/web/src/features/profile/profile-api.ts`
- [x] T042 [US1] Add profile TanStack Query hooks with mutation invalidation and normalized errors in `src/web/src/features/profile/use-profile.ts`
- [x] T043 [US1] Replace profile page static state with backend-connected full name, avatar, risk level, loading, empty, unauthorized, validation-error, network-error, retry, and save success states in `src/web/src/features/profile/profile-page.tsx`
- [x] T044 [US1] Add settings profile tab component reusing profile query and mutation state in `src/web/src/features/settings/components/profile-settings-tab.tsx`
- [x] T045 [US1] Integrate profile tab into settings tabbed layout in `src/web/src/features/settings/settings-page.tsx`
- [x] T046 [US1] Apply glass surface styling from `login_page_mockup` and `settings_credentials_mockup` to profile and settings account panels in `src/web/src/features/profile/profile-page.tsx`
- [x] T047 [US1] Update profile and auth workflow documentation in `src/web/README.md`

**Checkpoint**: Logout and profile update workflows are complete, backend-connected, testable offline, and visually aligned.

---

## Phase 4: US2 - Manage Real Masked API Credentials (P1)

**Goal**: Users can view masked credentials and execute confirmation-backed rotate/delete operations through backend credential APIs.

**Independent Test**: Mock credential API responses with masked values, verify list rendering, status indicators, confirm cancel, confirm rotate/delete, mutation loading, retry, no raw secret rendering, and toasts.

### Tests for US2

- [ ] T048 [P] [US2] Add credential API mapper tests for masked values, raw secret redaction, status mapping, and endpoint payloads in `src/web/src/features/settings/credentials-api.test.ts`
- [ ] T049 [P] [US2] Add credential management component tests for connected, disconnected, error, loading skeleton, empty, unauthorized, network retry, and raw secret suppression in `src/web/src/features/settings/components/credential-management.test.tsx`
- [ ] T050 [P] [US2] Add confirmation dialog tests for delete cancel, delete confirm, rotate cancel, rotate confirm, mutation loading, and destructive action labeling in `src/web/src/features/settings/components/credential-confirm-dialog.test.tsx`
- [ ] T051 [P] [US2] Add settings credentials tab tests against `settings_credentials_mockup` states in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`
- [ ] T052 [P] [US2] Add credential toast tests for rotate/delete success, validation error, unauthorized error, and network error in `src/web/src/features/settings/credential-toasts.test.ts`

### Implementation for US2

- [ ] T053 [US2] Add credential API client functions for list, rotate, and delete through shared API client in `src/web/src/features/settings/credentials-api.ts`
- [ ] T054 [US2] Add credential TanStack Query hooks with mutation invalidation and retry behavior in `src/web/src/features/settings/use-credentials.ts`
- [ ] T055 [US2] Replace static credential fixtures with backend-connected masked credential rows in `src/web/src/features/settings/components/credential-management.tsx`
- [ ] T056 [US2] Implement CredentialConfirmDialog with rotate/delete modes, context summary, glass modal styling, cancel, confirm, and loading states in `src/web/src/features/settings/components/credential-confirm-dialog.tsx`
- [ ] T057 [US2] Implement credentials settings tab layout matching `settings_credentials_mockup` in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [ ] T058 [US2] Integrate credentials tab into settings tabbed layout with Profile, Exchange API Credentials, Notifications, and Appearance tabs in `src/web/src/features/settings/settings-page.tsx`
- [ ] T059 [US2] Add provider icons, status pills, permission badges, masked value display, retry chip, and skeleton row styling in `src/web/src/features/settings/components/credential-management.tsx`
- [ ] T060 [US2] Add raw-secret guard so credential UI ignores or redacts unexpected secret fields before rendering in `src/web/src/features/settings/credentials-api.ts`
- [ ] T061 [US2] Update settings credential workflow documentation and contract-gap notes in `src/web/README.md`

**Checkpoint**: Credential list, rotate, delete, status, retry, and secret-safety behavior are complete.

---

## Phase 5: US3 - View Real Dashboard and Alert Data (P1)

**Goal**: Dashboard widgets read real monitor status and alerts independently from backend APIs and fail gracefully with retries and alert toasts.

**Independent Test**: Mock monitor status and alert APIs, verify independent widget success/failure behavior, no hardcoded fallback data in normal runtime, retry buttons, and new-alert toast notification.

### Tests for US3

- [ ] T062 [P] [US3] Add dashboard API mapper tests for `/api/v1/monitor/status` and `/api/v1/monitor/alerts` responses in `src/web/src/features/dashboard/dashboard-api.test.ts`
- [ ] T063 [P] [US3] Add dashboard query hook tests for independent monitor status and alert failures in `src/web/src/features/dashboard/use-dashboard-data.test.ts`
- [ ] T064 [P] [US3] Add portfolio summary bar tests for loading, ready, empty, unauthorized, network-error, and retry states in `src/web/src/features/dashboard/components/portfolio-summary-bar.test.tsx`
- [ ] T065 [P] [US3] Add active bot grid tests for backend statuses, status badges, skeletons, empty, and retry states in `src/web/src/features/dashboard/components/active-bots-grid.test.tsx`
- [ ] T066 [P] [US3] Add alerts timeline tests for severity categorization, timestamp grouping, retry, and new-alert toast dedupe in `src/web/src/features/dashboard/components/recent-alerts-timeline.test.tsx`
- [ ] T067 [P] [US3] Add dashboard page integration tests proving one failed widget does not block successful widgets in `src/web/src/features/dashboard/dashboard-page.test.tsx`

### Implementation for US3

- [ ] T068 [US3] Add monitor status and alerts API client functions through shared API client in `src/web/src/features/dashboard/dashboard-api.ts`
- [ ] T069 [US3] Replace or update dashboard query hooks to call monitor status and alerts endpoints independently in `src/web/src/features/dashboard/hooks/use-dashboard-data.ts`
- [ ] T070 [US3] Update dashboard summary mapper to consume backend monitor status and alerts without hardcoded normal-runtime fake data in `src/web/src/features/dashboard/dashboard-summary.ts`
- [ ] T071 [US3] Implement top portfolio trend summary bar matching `dashboard_mockup` in `src/web/src/features/dashboard/components/portfolio-summary-bar.tsx`
- [ ] T072 [US3] Update PortfolioValueCard to use glass styling, trend sparkline, loading skeleton, empty, unauthorized, network-error, and retry states in `src/web/src/features/dashboard/components/portfolio-value-card.tsx`
- [ ] T073 [US3] Update ActiveBotsGrid to render backend bot statuses, status badges, performance indicators, and retry state in `src/web/src/features/dashboard/components/active-bots-grid.tsx`
- [ ] T074 [US3] Update RecentAlertsTimeline to render severity categories, timestamp groups, new-alert toast triggers, and retry state in `src/web/src/features/dashboard/components/recent-alerts-timeline.tsx`
- [ ] T075 [US3] Update dashboard page composition so portfolio, active bots, market overview, and alerts fail independently in `src/web/src/features/dashboard/index.tsx`
- [ ] T076 [US3] Apply dashboard glassmorphism, HSL status tokens, and responsive 360/768/1440 layout from `dashboard_mockup` in `src/web/src/features/dashboard/index.tsx`
- [ ] T077 [US3] Update dashboard API integration notes in `src/web/README.md`

**Checkpoint**: Dashboard uses backend monitor data, independent retries, alert toasts, and premium visual layout.

---

## Phase 6: US4 - Create and Manage Bots Through Backend Simulations (P1)

**Goal**: Bot wizard creates backend simulations and bot management reflects persisted simulation state with premium wizard visuals.

**Independent Test**: Mock `/api/v1/bots/simulations`, complete wizard steps, verify payload, persisted result, evaluating state, retry, validation warnings, cache refresh, and no frontend-only success.

### Tests for US4

- [ ] T078 [P] [US4] Add bot simulation API mapper tests for create, list, status, pending result, validation error, and network error in `src/web/src/features/bots/bot-simulations-api.test.ts`
- [ ] T079 [P] [US4] Add bot wizard state tests for strategy, parameters, review, outcome, preserved inputs, and validation blockers in `src/web/src/features/bots/bot-wizard.test.ts`
- [ ] T080 [P] [US4] Add strategy selection card tests matching `bot_wizard_mockup` active and disabled states in `src/web/src/features/bots/components/bot-strategy-step.test.tsx`
- [ ] T081 [P] [US4] Add price-level parameter tests for trailing stop distance, OCO take-profit, OCO stop-loss, allocation, symbol, and timeframe validation in `src/web/src/features/bots/components/bot-parameters-step.test.tsx`
- [ ] T082 [P] [US4] Add bot review sidebar tests for selected strategy, risk, price levels, estimated exposure, backend readiness, and skeleton row in `src/web/src/features/bots/components/bot-review-sidebar.test.tsx`
- [ ] T083 [P] [US4] Add bot creation wizard integration tests for backend simulation submit, pending/evaluating, success, retry, and toasts in `src/web/src/features/bots/components/bot-creation-wizard.test.tsx`
- [ ] T084 [P] [US4] Add bot management page tests for refreshing persisted simulations after create or retry in `src/web/src/features/bots/bots-page.test.tsx`

### Implementation for US4

- [ ] T085 [US4] Add bot simulation API client functions for list, create, status refresh, and retry through shared API client in `src/web/src/features/bots/bot-simulations-api.ts`
- [ ] T086 [US4] Add bot simulation TanStack Query hooks with create mutation, pending status refresh, invalidation, and normalized errors in `src/web/src/features/bots/use-bot-simulations.ts`
- [ ] T087 [US4] Update bot wizard data model to include backend simulation IDs, pending/evaluating state, OCO price levels, and retry metadata in `src/web/src/features/bots/types.ts`
- [ ] T088 [US4] Update bot wizard reducer/helpers for four steps and preserved-input retry behavior in `src/web/src/features/bots/bot-wizard.ts`
- [ ] T089 [US4] Update strategy selection step visuals and active state from `bot_wizard_mockup` in `src/web/src/features/bots/components/bot-strategy-step.tsx`
- [ ] T090 [US4] Update parameters step with dark glass price-level panels for trailing stop, OCO take-profit, OCO stop-loss, allocation, symbol, and timeframe in `src/web/src/features/bots/components/bot-parameters-step.tsx`
- [ ] T091 [US4] Implement sticky bot preview/review sidebar in `src/web/src/features/bots/components/bot-review-sidebar.tsx`
- [ ] T092 [US4] Update review step to use backend readiness, editable sections, and simulation summary in `src/web/src/features/bots/components/bot-review-step.tsx`
- [ ] T093 [US4] Update outcome/result step to render persisted simulation success, pending/evaluating, retry, validation error, unauthorized, and network-error states in `src/web/src/features/bots/components/bot-create-result.tsx`
- [ ] T094 [US4] Wire bot creation wizard submit to `/api/v1/bots/simulations` through query mutation in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [ ] T095 [US4] Update bots page and detail drawer to read persisted simulations and refresh after create/retry in `src/web/src/features/bots/index.tsx`
- [ ] T096 [US4] Apply premium wizard layout, stepper, glass panels, and responsive sidebar collapse from `bot_wizard_mockup` in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [ ] T097 [US4] Update bot simulation API integration notes in `src/web/README.md`

**Checkpoint**: Bot wizard and management are backend-connected and visually aligned to approved wizard mockup.

---

## Phase 7: US7 - Toast and Boundary Observability (P1)

**Goal**: All major workflows emit centralized Sonner toasts and robust protected-workflow states exactly once per event.

**Independent Test**: Trigger success, warning, validation, unauthorized, network, retry, real-time alert, and unexpected boundary paths; verify single toast and scoped component state.

### Tests for US7

- [ ] T098 [P] [US7] Add global toast provider wiring tests proving a single provider mount in `src/web/src/App.test.tsx`
- [ ] T099 [P] [US7] Add auth workflow toast tests for login failure, login success, signout success, and signout warning in `src/web/src/features/auth/auth-toasts.test.tsx`
- [ ] T100 [P] [US7] Add profile/settings workflow toast tests for save success, validation error, unauthorized, and network failure in `src/web/src/features/settings/settings-toasts.test.tsx`
- [ ] T101 [P] [US7] Add bot workflow toast tests for validation warning, create success, create failure, pending evaluation, and retry in `src/web/src/features/bots/bot-toasts.test.tsx`
- [ ] T102 [P] [US7] Add real-time alert toast tests for dashboard alerts and WebSocket stream alerts in `src/web/src/features/alerts/alert-toasts.test.tsx`
- [ ] T103 [P] [US7] Add protected-workflow state integration tests across dashboard, bots, settings, profile, and market in `src/web/src/components/shared/protected-workflow-state.integration.test.tsx`

### Implementation for US7

- [ ] T104 [US7] Ensure ToastProvider is mounted exactly once at app root in `src/web/src/App.tsx`
- [ ] T105 [US7] Replace ad hoc toast calls with centralized event helpers for auth, profile, settings, credentials, dashboard alerts, bots, market streams, and boundary errors in `src/web/src/components/shared/toast-events.tsx`
- [ ] T106 [US7] Wire profile/settings save outcomes to centralized toast events in `src/web/src/features/profile/profile-page.tsx`
- [ ] T107 [US7] Wire credential rotate/delete outcomes to centralized toast events in `src/web/src/features/settings/components/credential-management.tsx`
- [ ] T108 [US7] Wire dashboard new-alert events to centralized toast events with dedupe in `src/web/src/features/dashboard/components/recent-alerts-timeline.tsx`
- [ ] T109 [US7] Wire bot creation outcomes and validation blockers to centralized toast events in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [ ] T110 [US7] Wire market stream alerts, stale state, and unrecoverable stream errors to centralized toast events in `src/web/src/lib/websocket-client.ts`
- [ ] T111 [US7] Ensure ErrorBoundary emits unexpected-error toast before fallback UI in `src/web/src/components/shared/error-boundary.tsx`
- [ ] T112 [US7] Normalize protected-workflow states across dashboard, bots, settings, profile, and market components in `src/web/src/components/shared/protected-workflow-state.tsx`

**Checkpoint**: Toast and boundary observability is centralized, deduplicated, and covered offline.

---

## Phase 8: US5 - Live Market Streaming Through Shared WebSocket (P2)

**Goal**: Market ticker and watchlist use the shared WebSocket client connected to `VITE_WS_URL`, with clean stream states and no raw sockets in components.

**Independent Test**: Fake WebSocket messages update ticker/watchlist, stale and reconnect states render, malformed payloads do not crash, and static scan finds no raw socket calls outside shared client.

### Tests for US5

- [ ] T113 [P] [US5] Add market stream payload mapper tests for price, delta, volume, symbol, malformed payload, and stream alert messages in `src/web/src/features/market/market-stream.test.ts`
- [ ] T114 [P] [US5] Add price ticker bar stream integration tests for live, stale, reconnecting, closed, unauthorized, malformed, and retry states in `src/web/src/features/market/components/price-ticker-bar.test.tsx`
- [ ] T115 [P] [US5] Add watchlist sidebar stream integration tests for live row updates, drag handles, stale state, retry state, and no layout shift in `src/web/src/features/market/components/watchlist-sidebar.test.tsx`
- [ ] T116 [P] [US5] Add market workspace tests for search autocomplete overlay, chart unavailable overlay, and stream status display in `src/web/src/features/market/components/market-workspace.test.tsx`

### Implementation for US5

- [ ] T117 [US5] Add market stream endpoint builder, payload parser, and type guards using `VITE_WS_URL` in `src/web/src/features/market/market-stream.ts`
- [ ] T118 [US5] Integrate shared WebSocket client into price ticker bar without raw component-level socket construction in `src/web/src/features/market/components/price-ticker-bar.tsx`
- [ ] T119 [US5] Integrate shared WebSocket client into watchlist sidebar after T117 and T118 in `src/web/src/features/market/components/watchlist-sidebar.tsx`
- [ ] T120 [US5] Update watchlist store to accept backend stream updates, stale timestamps, and retry metadata in `src/web/src/features/market/stores/watchlist-store.ts`
- [ ] T121 [US5] Update market workspace layout with full-bleed chart, ticker bar, search autocomplete overlay, watchlist drag handles, and stream overlays from `market_workspace_mockup` in `src/web/src/features/market/components/market-workspace.tsx`
- [ ] T122 [US5] Update candlestick chart overlay states for loading, unavailable, stale stream, and retry in `src/web/src/features/market/components/candlestick-chart.tsx`
- [ ] T123 [US5] Document WebSocket runtime config and fake WebSocket test mode in `src/web/README.md`

**Checkpoint**: Shared WebSocket integration is complete before final market visual close-out.

---

## Phase 9: US6 - Premium Responsive Interface (P2)

**Goal**: The approved visual direction is implemented across auth, dashboard, market, bots, settings, and profile with responsive close-out screenshots.

**Independent Test**: Run Playwright visual review at 360 px, 768 px, and 1440 px across target screens; verify no overlap, horizontal scroll, unreadable glass surfaces, or clipped controls.

### Tests and Visual Checks for US6

- [ ] T124 [P] [US6] Add theme token tests for premium HSL variables and reduced-motion behavior in `src/web/src/providers/theme-provider.test.tsx`
- [ ] T125 [P] [US6] Add responsive shell tests for sidebar, topbar, and mobile nav stable layout in `src/web/src/layouts/root-layout.test.tsx`
- [ ] T126 [P] [US6] Add skeleton shimmer and glass surface visual-state tests in `src/web/src/components/shared/skeletons.test.tsx`
- [ ] T127 [P] [US6] Capture auth screens at 360 px, 768 px, and 1440 px with Playwright and save evidence under `output/playwright/011-auth/`
- [ ] T128 [P] [US6] Capture dashboard screens at 360 px, 768 px, and 1440 px with Playwright and save evidence under `output/playwright/011-dashboard/`
- [ ] T129 [P] [US6] Capture market workspace screens at 360 px, 768 px, and 1440 px with Playwright and save evidence under `output/playwright/011-market/`
- [ ] T130 [P] [US6] Capture bot wizard screens at 360 px, 768 px, and 1440 px with Playwright and save evidence under `output/playwright/011-bots/`
- [ ] T131 [P] [US6] Capture settings and profile screens at 360 px, 768 px, and 1440 px with Playwright and save evidence under `output/playwright/011-settings-profile/`

### Implementation for US6

- [ ] T132 [US6] Apply login mockup glassmorphism, ambient dark background, password meter position, and OAuth placeholder styling in `src/web/src/features/auth/components/auth-layout.tsx`
- [ ] T133 [US6] Apply premium theme tokens and glass surfaces to auth form fields and actions in `src/web/src/features/auth/components/auth-form-field.tsx`
- [ ] T134 [US6] Apply dashboard mockup responsive grid, summary bar, bot card, and timeline visual hierarchy in `src/web/src/features/dashboard/index.tsx`
- [ ] T135 [US6] Apply market mockup full-bleed workspace, watchlist, ticker, and chart overlay styling in `src/web/src/features/market/index.tsx`
- [ ] T136 [US6] Apply bot wizard mockup stepper, panels, preview sidebar, and responsive collapse styling in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [ ] T137 [US6] Apply settings credentials mockup tabs, glass table, modal overlay, status pills, and logout visual styling in `src/web/src/features/settings/settings-page.tsx`
- [ ] T138 [US6] Apply profile panel glass styling, avatar treatment, risk controls, and save feedback styling in `src/web/src/features/profile/profile-page.tsx`
- [ ] T139 [US6] Update global shell spacing, active states, focus outlines, and hover transitions in `src/web/src/layouts/sidebar.tsx`, `src/web/src/layouts/topbar.tsx`, and `src/web/src/components/shared/bottom-nav.tsx`
- [ ] T140 [US6] Record visual close-out results for all five mockups and responsive screenshots in `specs/011-frontend-polish-and-api-integration/quickstart.md`

**Checkpoint**: Premium visual system is implemented and verified at required breakpoints.

---

## Phase 10: Documentation, Quality Gates, and Final Verification

**Purpose**: Complete documentation, safety scans, build, lint, tests, and Speckit evidence.

- [ ] T141 [P] Update frontend runbook with normal backend runtime, mock-mode boundary, shared API client, shared WebSocket client, logout cleanup, and validation commands in `src/web/README.md`
- [ ] T142 [P] Update root frontend summary and constitution notes for backend-connected premium UI in `README.md`
- [ ] T143 [P] Add final demo steps, backend contract gaps, visual evidence paths, and validation commands in `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [ ] T144 [P] Run `npm run build` from `src/web` and record result in `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [ ] T145 [P] Run `npm run lint` from `src/web` and record result in `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [ ] T146 [P] Run `npm test` from `src/web` and record offline deterministic test result in `specs/011-frontend-polish-and-api-integration/quickstart.md`
- [ ] T147 [P] Run static scan for hardcoded Supabase keys, service-role keys, bearer tokens, JWT-like tokens, raw credentials, API URLs, WebSocket URLs, and token logging across `src/web/src`, frontend env files, and `.env.example`
- [ ] T148 [P] Run static scan for ad hoc `fetch(` and `axios.create(` outside `src/web/src/lib/api-client.ts`
- [ ] T149 [P] Run static scan for raw `new WebSocket` and `WebSocket(` outside `src/web/src/lib/websocket-client.ts`
- [ ] T150 [P] Verify frontend feature code remains under `src/web/src` and no `backend/app` or `backend/migrations` paths were created
- [ ] T151 [P] Verify `LIVE_TRADING_ENABLED=false` remains unchanged in `.env.example` and backend documentation references
- [ ] T152 [P] Verify normal runtime with `VITE_ENABLE_MOCKS=false` has no hardcoded dashboard, bot, credential, profile, or market success fixtures in `src/web/src`
- [ ] T153 Summarize files changed, dependencies added, docs updated, tests added, visual screenshots, known backend contract gaps, and validation commands in `specs/011-frontend-polish-and-api-integration/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup and Design Lock**: No dependencies.
- **Phase 2 Foundational Frontend Infrastructure**: Depends on Phase 1 and blocks all user-story work.
- **Phase 3 US1 Auth/Profile**: Depends on Phase 2.
- **Phase 4 US2 Credentials**: Depends on Phase 2 and may reuse settings/profile shell from US1.
- **Phase 5 US3 Dashboard**: Depends on Phase 2.
- **Phase 6 US4 Bot Simulations**: Depends on Phase 2.
- **Phase 7 US7 Observability**: Depends on Phase 2 and should complete before final integration polish.
- **Phase 8 US5 Market Streaming**: Depends on Phase 2; T117 must complete before T118 and T119.
- **Phase 9 US6 Premium Interface**: Depends on Phases 3 through 8 for final close-out surfaces.
- **Phase 10 Verification**: Depends on all selected implementation phases.

### User Story Dependencies

- **US1 Auth/Profile (P1)**: Can start after Foundation.
- **US2 Credentials (P1)**: Can start after Foundation; final settings shell integration is cleaner after US1 profile tab.
- **US3 Dashboard (P1)**: Can start after Foundation.
- **US4 Bot Simulations (P1)**: Can start after Foundation.
- **US7 Observability (P1)**: Can start after Foundation; should finish before final visual close-out.
- **US5 Market Streaming (P2)**: Can start after Foundation; shared WebSocket client T025/T026 must finish before T117 through T123.
- **US6 Premium Interface (P2)**: Final visual close-out depends on the surfaces built by US1 through US5 and US7.

### Critical Ordering Notes

- T013 and T012 must complete before backend API integration tasks T041, T053, T068, and T085.
- T025 and T026 must complete before market stream tasks T117 through T123.
- T036 must complete before sidebar, topbar, and mobile logout wiring tasks T037 through T039.
- T053 and T054 must complete before credential UI mutation tasks T055 through T060.
- T068 and T069 must complete before dashboard widget wiring tasks T070 through T075.
- T085 and T086 must complete before bot wizard submit wiring tasks T092 through T095.
- T104 and T105 must complete before workflow toast wiring tasks T106 through T111.
- T127 through T131 should run after visual implementation tasks T132 through T139.

### Parallel Opportunities

- Setup verification tasks T002 through T007 can run in parallel.
- Foundation test helpers T008 through T010 can run in parallel.
- Foundation component tests T015, T018, T020, T022, T024, and T026 can run in parallel after their target files exist or as failing tests before implementation.
- US1 tests T028 through T035 can run in parallel.
- US2 tests T048 through T052 can run in parallel.
- US3 tests T062 through T067 can run in parallel.
- US4 tests T078 through T084 can run in parallel.
- US7 tests T098 through T103 can run in parallel.
- US5 tests T113 through T116 can run in parallel after shared WebSocket test utilities exist.
- US6 screenshot captures T127 through T131 can run in parallel after the dev server is available and visual implementation is complete.
- Final validation scans T144 through T152 can run in parallel after implementation is complete.

---

## Parallel Execution Examples

### US1 Auth/Profile

```text
Task: T028 logout control tests in src/web/src/components/shared/logout-control.test.tsx
Task: T029 sidebar logout tests in src/web/src/layouts/sidebar.test.tsx
Task: T030 topbar logout tests in src/web/src/layouts/topbar.test.tsx
Task: T031 mobile logout tests in src/web/src/components/shared/bottom-nav.test.tsx
Task: T032 profile API mapper tests in src/web/src/features/profile/profile-api.test.ts
```

### US2 Credentials

```text
Task: T048 credential API mapper tests in src/web/src/features/settings/credentials-api.test.ts
Task: T049 credential management component tests in src/web/src/features/settings/components/credential-management.test.tsx
Task: T050 confirmation dialog tests in src/web/src/features/settings/components/credential-confirm-dialog.test.tsx
Task: T051 credentials tab tests in src/web/src/features/settings/components/credentials-settings-tab.test.tsx
```

### US3 Dashboard

```text
Task: T062 dashboard API mapper tests in src/web/src/features/dashboard/dashboard-api.test.ts
Task: T064 portfolio summary bar tests in src/web/src/features/dashboard/components/portfolio-summary-bar.test.tsx
Task: T065 active bot grid tests in src/web/src/features/dashboard/components/active-bots-grid.test.tsx
Task: T066 alerts timeline tests in src/web/src/features/dashboard/components/recent-alerts-timeline.test.tsx
```

### US4 Bots

```text
Task: T078 bot simulation API mapper tests in src/web/src/features/bots/bot-simulations-api.test.ts
Task: T080 strategy card tests in src/web/src/features/bots/components/bot-strategy-step.test.tsx
Task: T081 price level parameter tests in src/web/src/features/bots/components/bot-parameters-step.test.tsx
Task: T082 review sidebar tests in src/web/src/features/bots/components/bot-review-sidebar.test.tsx
```

### US5 Market Streaming

```text
Task: T113 market stream mapper tests in src/web/src/features/market/market-stream.test.ts
Task: T114 price ticker stream tests in src/web/src/features/market/components/price-ticker-bar.test.tsx
Task: T115 watchlist stream tests in src/web/src/features/market/components/watchlist-sidebar.test.tsx
Task: T116 market workspace stream tests in src/web/src/features/market/components/market-workspace.test.tsx
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 setup and design lock.
2. Complete Phase 2 foundational shared clients, state primitives, redaction, theme tokens, and offline test helpers.
3. Complete Phase 3 US1 Auth/Profile.
4. Validate logout from sidebar, topbar, and mobile navigation plus backend-connected profile update.

### P1 Integration Increment

1. Complete US2 Credentials.
2. Complete US3 Dashboard.
3. Complete US4 Bot Simulations.
4. Complete US7 Observability.
5. Run build, lint, tests, and targeted static scans before starting P2 visual close-out.

### P2 Completion

1. Complete US5 Market Streaming after shared WebSocket client dependencies are finished.
2. Complete US6 Premium Responsive Interface using all five approved mockups.
3. Run Playwright screenshots at 360 px, 768 px, and 1440 px.
4. Complete Phase 10 final verification and documentation.

### Constitution Notes

- No frontend code outside `src/web/src`.
- No hardcoded Supabase keys, API URLs, WebSocket URLs, service-role keys, raw tokens, or raw exchange credentials.
- All HTTP calls must use `src/web/src/lib/api-client.ts`.
- All WebSocket usage must use `src/web/src/lib/websocket-client.ts`.
- Unit tests must mock Supabase Auth, Axios HTTP, and WebSocket dependencies with zero real network calls.
- `LIVE_TRADING_ENABLED=false` remains default and this feature must not enable live trading.

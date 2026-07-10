# Tasks: Authentication Flow and UI Enhancements

**Input**: Design documents from `/specs/010-auth-ui-enhancements/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/frontend-auth-ui-contract.md](contracts/frontend-auth-ui-contract.md), [quickstart.md](quickstart.md)

**Tests**: Frontend validation is required by the feature spec and plan. Include tests for auth store, auth provider, auth forms, protected routing, token expiry, and key P2 UI states. Backend tests are required only if Strategy B or other backend routes are added later.

**Organization**: Tasks are grouped by independently testable implementation slice. US1 and US2 are P1 authentication scope. US3 through US5 are P2 product scope from `spec.md`; global layout and settings/profile work are technical slices mapped to US5.

## Format: `[ID] [P?] [Story/Slice] Description`

- **[P]**: Can run in parallel when it touches different files and has no dependency on incomplete tasks.
- **[Story/Slice]**: Required only for user story or technical-slice phases. Technical slices must still map back to US1 through US5.
- Every task includes at least one concrete file path.

## Path Conventions

- **Frontend app code**: `src/web/src/`
- **Frontend shared clients**: `src/web/src/lib/`
- **Frontend providers**: `src/web/src/providers/`
- **Frontend stores**: `src/web/src/stores/`
- **Frontend hooks**: `src/web/src/hooks/`
- **Frontend feature code**: `src/web/src/features/`
- **Frontend UI components**: `src/web/src/components/`
- **Frontend tests**: colocated `*.test.ts` or `*.test.tsx` under `src/web/src/`
- **Frontend docs**: `src/web/README.md`, root `README.md`, or feature quickstart
- **Backend code, only if Strategy B is reopened**: `src/apps/`
- **Database scripts, only if needed**: `src/db/`
- **Forbidden new paths**: `backend/app/`, `backend/migrations/`

---

## Phase 1: Setup

**Purpose**: Install frontend dependencies, add environment configuration, and initialize the Supabase client boundary.

- [X] T001 Add frontend dependencies `@supabase/supabase-js`, `react-hook-form`, `@hookform/resolvers`, `sonner`, `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities` in `src/web/package.json` and `src/web/package-lock.json`
- [X] T002 [P] Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` typings in `src/web/src/vite-env.d.ts`
- [X] T003 [P] Add placeholder Supabase Vite variables to `src/web/.env.development`, `src/web/.env.mock`, `src/web/.env.production`, and `.env.example`
- [X] T004 [P] Add missing shadcn/ui primitives for auth and P2 UI in `src/web/src/components/ui/input.tsx`, `src/web/src/components/ui/checkbox.tsx`, `src/web/src/components/ui/progress.tsx`, `src/web/src/components/ui/skeleton.tsx`, `src/web/src/components/ui/tabs.tsx`, `src/web/src/components/ui/select.tsx`, `src/web/src/components/ui/dropdown-menu.tsx`, `src/web/src/components/ui/command.tsx`, `src/web/src/components/ui/sonner.tsx`, `src/web/src/components/ui/avatar.tsx`, `src/web/src/components/ui/breadcrumb.tsx`, `src/web/src/components/ui/switch.tsx`, `src/web/src/components/ui/alert-dialog.tsx`, `src/web/src/components/ui/radio-group.tsx`, `src/web/src/components/ui/textarea.tsx`, and `src/web/src/components/ui/popover.tsx`
- [X] T005 Create Supabase browser client initialization with env validation in `src/web/src/lib/supabase.ts`
- [X] T006 [P] Create frontend auth directory placeholders in `src/web/src/features/auth/index.ts`, `src/web/src/features/auth/types.ts`, and `src/web/src/features/auth/schemas.ts`
- [X] T007 [P] Document local Supabase auth env setup and Strategy A scope in `src/web/README.md`

**Checkpoint**: Dependencies, environment variables, and Supabase client boundary are ready.

---

## Phase 2: Foundation

**Purpose**: Build shared authentication infrastructure that blocks all protected user stories.

**CRITICAL**: No user story work should begin until this phase is complete.

### Tests

- [X] T008 [P] Add auth schema tests for login, registration, forgot-password, reset-password validation, and the explicit password policy using mocked policy fixtures in `src/web/src/features/auth/schemas.test.ts`
- [X] T009 [P] Add auth store persistence tests for remember-me local storage, session-only storage, active-session migration between storage adapters, and full logout pruning of both storage locations in `src/web/src/stores/auth-store.test.ts`
- [X] T010 [P] Add auth provider initialization and auth event tests with the Supabase auth client SDK 100% mocked or faked locally, offline, deterministic, and with zero real network calls in `src/web/src/providers/auth-provider.test.tsx`
- [X] T011 [P] Add shared API token-provider and unauthorized error tests with HTTP requests 100% mocked or faked locally, offline, deterministic, and with zero real network calls in `src/web/src/lib/api-client.test.ts`
- [X] T012 [P] Add protected route loading, authenticated, unauthenticated, and expired-session tests in `src/web/src/components/shared/protected-route.test.tsx`

### Implementation

- [X] T013 [P] Define auth user, session, error, auth event, and storage mode types in `src/web/src/features/auth/types.ts`
- [X] T014 [P] Define Zod schemas and password strength helpers for auth forms using the explicit project policy of 8 characters, uppercase, lowercase, number, and special character in `src/web/src/features/auth/schemas.ts`
- [X] T015 Implement auth state and remember-me persistence, ensure token values are redacted from local logs, state debugging, and error messages, and ensure comprehensive storage cleanup is executed on logout in `src/web/src/stores/auth-store.ts`
- [X] T016 Implement Supabase storage adapter selection for local and session persistence in `src/web/src/lib/supabase.ts`
- [X] T135 Implement remember-me active-session migration and full logout cleanup across localStorage and sessionStorage auth records in `src/web/src/stores/auth-store.ts` and `src/web/src/lib/supabase.ts`
- [X] T017 Implement auth provider initialization, auth state subscription cleanup, and token-provider registration in `src/web/src/providers/auth-provider.tsx`
- [X] T018 Implement `useAuth()` methods for login, logout, register, forgotPassword, resetPassword, getCurrentUser, and isAuthenticated in `src/web/src/hooks/use-auth.ts`
- [X] T019 Update Axios response handling for 401 and 403 token expiry without token logging in `src/web/src/lib/api-client.ts`
- [X] T020 Create protected route layout with skeleton loading and redirect state in `src/web/src/components/shared/protected-route.tsx`
- [X] T021 Create auth-safe error normalization helpers in `src/web/src/features/auth/auth-errors.ts`
- [X] T022 Wire `AuthProvider` around the app provider tree in `src/web/src/App.tsx`
- [X] T100 [P] Create the Sonner toast provider component and global event helpers only in `src/web/src/components/shared/toast-events.tsx`

**Checkpoint**: Auth infrastructure works without public pages and without protected route leaks.

---

## Phase 3: US1 - Auth Pages (P1)

**Goal**: Anonymous visitors can login, register, request password recovery, and reset passwords through polished, validated auth pages.

**Independent Test**: Open `/login`, `/register`, `/forgot-password`, and `/reset-password`; verify validation, disabled social placeholders, password strength, loading states, error states, and successful auth method calls.

### Tests for US1

- [X] T023 [P] [US1] Add login page validation and submit-state tests in `src/web/src/features/auth/pages/login-page.test.tsx`
- [X] T024 [P] [US1] Add register page validation, terms, and password mismatch tests in `src/web/src/features/auth/pages/register-page.test.tsx`
- [X] T025 [P] [US1] Add forgot-password confirmation and error-state tests in `src/web/src/features/auth/pages/forgot-password-page.test.tsx`
- [X] T026 [P] [US1] Add reset-password recovery-state and password validation tests in `src/web/src/features/auth/pages/reset-password-page.test.tsx`
- [X] T027 [P] [US1] Add password strength component tests using mocked pass/fail password-policy fixtures in `src/web/src/features/auth/components/password-strength-meter.test.tsx`

### Implementation for US1

- [X] T028 [P] [US1] Create auth layout with glass-style form surface, animated background, and responsive shell in `src/web/src/features/auth/components/auth-layout.tsx`
- [X] T029 [P] [US1] Create animated TradingClaw auth logo component in `src/web/src/features/auth/components/auth-logo.tsx`
- [X] T030 [P] [US1] Create non-functional Google and GitHub social login placeholders in `src/web/src/features/auth/components/social-login-placeholders.tsx`
- [X] T031 [P] [US1] Create password strength meter using shadcn/ui progress in `src/web/src/features/auth/components/password-strength-meter.tsx`
- [X] T032 [P] [US1] Create reusable auth form field components in `src/web/src/features/auth/components/auth-form-field.tsx`
- [X] T033 [US1] Implement email and password login page with remember-me and route links in `src/web/src/features/auth/pages/login-page.tsx`
- [X] T034 [US1] Implement email, full name, password, confirm password, and terms registration page in `src/web/src/features/auth/pages/register-page.tsx`
- [X] T035 [US1] Implement forgot-password email reset request page in `src/web/src/features/auth/pages/forgot-password-page.tsx`
- [X] T036 [US1] Implement reset-password callback handling and password update page in `src/web/src/features/auth/pages/reset-password-page.tsx`
- [X] T136 [US1] Trigger toast notifications for authentication success, authentication failure, password reset request results, and password update results in `src/web/src/features/auth/pages/login-page.tsx`, `src/web/src/features/auth/pages/register-page.tsx`, `src/web/src/features/auth/pages/forgot-password-page.tsx`, `src/web/src/features/auth/pages/reset-password-page.tsx`, and `src/web/src/components/shared/toast-events.tsx`
- [X] T037 [US1] Export auth pages and components through `src/web/src/features/auth/index.ts`
- [X] T038 [US1] Add auth page transition styles and dark-theme defaults in `src/web/src/index.css`

**Checkpoint**: Auth pages are independently usable and validate form behavior.

---

## Phase 4: US2 - Route Protection and Routing Update (P1)

**Goal**: Public and protected routes are separated, protected routes redirect to `/login`, and authenticated users are returned to the intended destination.

**Independent Test**: Visit protected routes anonymously, confirm redirect to `/login` without content flash, login, confirm return route, refresh authenticated routes, and verify expired sessions redirect back to `/login`.

### Tests for US2

- [X] T039 [P] [US2] Add app routing tests for public auth routes and protected app routes in `src/web/src/App.test.tsx`
- [X] T040 [P] [US2] Add return-to-location redirect tests for authenticated login completion in `src/web/src/components/shared/protected-route.test.tsx`
- [X] T041 [P] [US2] Add authenticated-user public-route redirect tests in `src/web/src/features/auth/components/public-auth-route.test.tsx`

### Implementation for US2

- [X] T042 [P] [US2] Create public auth route guard for already-authenticated users in `src/web/src/features/auth/components/public-auth-route.tsx`
- [X] T043 [US2] Update route tree with public auth routes and protected app routes in `src/web/src/App.tsx`
- [X] T044 [US2] Add `/market` default protected route support alongside `/market/:symbol` in `src/web/src/App.tsx`
- [X] T045 [US2] Add `/settings` and `/profile` protected route placeholders in `src/web/src/App.tsx`
- [X] T046 [US2] Update root navigation links to respect protected route structure in `src/web/src/layouts/root-layout.tsx`
- [X] T047 [US2] Add route-aware auth error and expired-session copy in `src/web/src/components/shared/protected-route.tsx`
- [X] T048 [US2] Verify auth provider wraps React Query and Router without duplicate subscriptions in `src/web/src/App.tsx`

**Checkpoint**: P1 auth and route protection form a complete MVP.

---

## Phase 5: US3 - Dashboard UI Overhaul (P2)

**Goal**: Authenticated users get a richer dashboard with portfolio value, active bots, recent alerts, market overview, and quick actions.

**Independent Test**: Sign in and open `/`; verify dashboard cards render loading, empty, unauthorized, error, and populated states on desktop and mobile.

### Tests for US3

- [X] T049 [P] [US3] Add dashboard summary mapper tests in `src/web/src/features/dashboard/dashboard-summary.test.ts`
- [X] T050 [P] [US3] Add portfolio value card state tests in `src/web/src/features/dashboard/components/portfolio-value-card.test.tsx`
- [X] T051 [P] [US3] Add active bot status grid state tests in `src/web/src/features/dashboard/components/active-bots-grid.test.tsx`
- [X] T052 [P] [US3] Add recent alerts timeline severity tests in `src/web/src/features/dashboard/components/recent-alerts-timeline.test.tsx`
- [X] T053 [P] [US3] Add market overview card state tests in `src/web/src/features/dashboard/components/market-overview-card.test.tsx`

### Implementation for US3

- [X] T054 [P] [US3] Define dashboard summary, portfolio trend, bot status, alert, market card, and quick action types in `src/web/src/features/dashboard/types.ts`
- [X] T055 [P] [US3] Implement dashboard summary data mappers with unavailable-state fallback in `src/web/src/features/dashboard/dashboard-summary.ts`
- [X] T056 [P] [US3] Create portfolio value card with compact sparkline in `src/web/src/features/dashboard/components/portfolio-value-card.tsx`
- [X] T057 [P] [US3] Create active bots status grid with running, triggered, stopped, and unavailable indicators in `src/web/src/features/dashboard/components/active-bots-grid.tsx`
- [X] T058 [P] [US3] Create recent alerts timeline with severity cues in `src/web/src/features/dashboard/components/recent-alerts-timeline.tsx`
- [X] T059 [P] [US3] Create market overview card with mini price chart states in `src/web/src/features/dashboard/components/market-overview-card.tsx`
- [X] T060 [P] [US3] Create dashboard quick actions for create bot, view market, and check alerts in `src/web/src/features/dashboard/components/dashboard-quick-actions.tsx`
- [X] T061 [US3] Update dashboard page composition and responsive grid in `src/web/src/features/dashboard/index.tsx`
- [X] T062 [US3] Replace spinner-only dashboard loading regions with skeleton states in `src/web/src/features/dashboard/index.tsx`

**Checkpoint**: Dashboard P2 slice is independently reviewable after auth.

---

## Phase 6: US4 - Market Page UI Enhancement (P2)

**Goal**: Authenticated users can analyze markets with a chart workspace, ticker bar, timeframe controls, symbol search, and reorderable watchlist.

**Independent Test**: Open `/market` and `/market/:symbol`, search symbols, switch timeframes, inspect ticker states, reorder watchlist, and verify responsive layout.

### Tests for US4

- [X] T063 [P] [US4] Add market watchlist store tests for reorder, duplicate symbols, and persistence failure in `src/web/src/features/market/stores/watchlist-store.test.ts`
- [X] T064 [P] [US4] Add symbol search filtering tests in `src/web/src/features/market/components/symbol-search.test.tsx`
- [X] T065 [P] [US4] Add ticker bar connection-state tests in `src/web/src/features/market/components/price-ticker-bar.test.tsx`
- [X] T066 [P] [US4] Add timeframe selector tests in `src/web/src/features/market/components/timeframe-selector.test.tsx`
- [X] T137 [P] [US4] Add shared WebSocket client tests for env-derived URL construction, token redaction, subscribe/unsubscribe behavior, and live/stale/reconnecting/closed/error states with WebSocket connections 100% mocked or faked locally, offline, deterministic, and with zero real network calls in `src/web/src/lib/websocket-client.test.ts`

### Implementation for US4

- [X] T067 [P] [US4] Define market workspace, timeframe, ticker, symbol search, and watchlist types in `src/web/src/features/market/types.ts`
- [X] T068 [P] [US4] Implement local watchlist store with reorder persistence in `src/web/src/features/market/stores/watchlist-store.ts`
- [X] T069 [P] [US4] Create full-screen market workspace shell in `src/web/src/features/market/components/market-workspace.tsx`
- [X] T138 [US4] Implement the shared WebSocket client interface in `src/web/src/lib/websocket-client.ts` before any ticker or watchlist component consumes real-time data
- [X] T070 [US4] Create real-time price ticker bar with live, stale, reconnecting, closed, and error states using the completed shared WebSocket client interface from T138 in `src/web/src/features/market/components/price-ticker-bar.tsx`
- [X] T071 [P] [US4] Create timeframe selector control in `src/web/src/features/market/components/timeframe-selector.tsx`
- [X] T072 [P] [US4] Create symbol search autocomplete dropdown in `src/web/src/features/market/components/symbol-search.tsx`
- [X] T073 [US4] Create reorderable watchlist sidebar using dnd-kit and the completed shared WebSocket client interface from T138 for any real-time watchlist subscriptions in `src/web/src/features/market/components/watchlist-sidebar.tsx`
- [X] T074 [US4] Integrate chart workspace, ticker, timeframe, search, and watchlist into `src/web/src/features/market/index.tsx`
- [X] T075 [US4] Add mobile market layout behavior without horizontal scrolling in `src/web/src/features/market/index.tsx`

**Checkpoint**: Market P2 slice is independently reviewable after auth.

---

## Phase 7: US4 - Bot Management Wizard and Visual Improvements (P2)

**Goal**: Authenticated users can create bots through a guided wizard and inspect bot levels, performance, and simulation history.

**Independent Test**: Open `/bots`, complete strategy, parameters, review, and create steps, inspect validation errors, and verify performance and timeline fallback states.

### Tests for US4

- [X] T076 [P] [US4] Add bot draft schema and wizard transition tests in `src/web/src/features/bots/bot-wizard.test.ts`
- [X] T077 [P] [US4] Add strategy step validation tests in `src/web/src/features/bots/components/bot-strategy-step.test.tsx`
- [X] T078 [P] [US4] Add parameter step validation tests in `src/web/src/features/bots/components/bot-parameters-step.test.tsx`
- [X] T079 [P] [US4] Add review step summary tests in `src/web/src/features/bots/components/bot-review-step.test.tsx`
- [X] T080 [P] [US4] Add performance summary and simulation timeline state tests in `src/web/src/features/bots/components/bot-performance-summary.test.tsx`

### Implementation for US4

- [X] T081 [P] [US4] Define bot draft, wizard step, price level, performance, and simulation event types in `src/web/src/features/bots/types.ts`
- [X] T082 [P] [US4] Implement bot wizard schemas and transition helpers in `src/web/src/features/bots/bot-wizard.ts`
- [X] T083 [P] [US4] Create bot wizard container with step navigation in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [X] T084 [P] [US4] Create strategy selection step in `src/web/src/features/bots/components/bot-strategy-step.tsx`
- [X] T085 [P] [US4] Create parameter configuration step in `src/web/src/features/bots/components/bot-parameters-step.tsx`
- [X] T086 [P] [US4] Create review summary step in `src/web/src/features/bots/components/bot-review-step.tsx`
- [X] T087 [P] [US4] Create create-result state panel in `src/web/src/features/bots/components/bot-create-result.tsx`
- [X] T140 [P] [US4] Trigger toast notifications for bot creation success, validation failure, and recoverable creation errors in `src/web/src/features/bots/components/bot-create-result.tsx`, `src/web/src/features/bots/components/bot-creation-wizard.tsx`, and `src/web/src/components/shared/toast-events.tsx`
- [X] T088 [P] [US4] Create trailing stop and OCO price level indicators in `src/web/src/features/bots/components/bot-price-levels.tsx`
- [X] T089 [P] [US4] Create bot performance summary cards in `src/web/src/features/bots/components/bot-performance-summary.tsx`
- [X] T090 [P] [US4] Create simulation history timeline in `src/web/src/features/bots/components/simulation-history-timeline.tsx`
- [X] T091 [US4] Integrate wizard, price levels, performance, and history into `src/web/src/features/bots/index.tsx`

**Checkpoint**: Bot P2 slice is independently reviewable after auth.

---

## Phase 8: Technical Slice - Global Layout and Feedback (maps to US5) (P2)

**Goal**: Authenticated users get persistent theming, toasts, skeletons, error boundaries, breadcrumbs, command palette, and mobile navigation.

**Independent Test**: Toggle theme and refresh, trigger toasts, open command palette, navigate on mobile, view breadcrumbs, and recover from a route-level error.

### Tests for Global Layout and Feedback

- [X] T092 [P] [US5] Add theme provider persistence tests in `src/web/src/providers/theme-provider.test.tsx`
- [X] T093 [P] [US5] Add command palette keyboard shortcut tests in `src/web/src/components/shared/command-palette.test.tsx`
- [X] T094 [P] [US5] Add error boundary retry tests and unexpected-error toast assertion in `src/web/src/components/shared/error-boundary.test.tsx`
- [X] T095 [P] [US5] Add mobile bottom navigation tests in `src/web/src/components/shared/bottom-nav.test.tsx`
- [X] T096 [P] [US5] Add breadcrumb rendering tests in `src/web/src/components/shared/app-breadcrumbs.test.tsx`

### Implementation for Global Layout and Feedback

- [X] T097 [P] [US5] Create theme provider with dark, light, and system persistence in `src/web/src/providers/theme-provider.tsx`
- [X] T098 [P] [US5] Create theme hook in `src/web/src/hooks/use-theme.ts`
- [X] T099 [P] [US5] Create theme toggle control in `src/web/src/components/shared/theme-toggle.tsx`
- [X] T141 [US5] Trigger toast notifications for new real-time alert events received through the shared WebSocket client after T138 is complete in `src/web/src/components/shared/toast-events.tsx`, `src/web/src/lib/websocket-client.ts`, and `src/web/src/features/alerts/index.tsx`
- [X] T101 [P] [US5] Create shared skeleton components for cards, tables, forms, and pages in `src/web/src/components/shared/skeletons.tsx`
- [X] T102 [P] [US5] Create route error boundary with retry and navigation actions in `src/web/src/components/shared/error-boundary.tsx`
- [X] T147 [US5] Integrate unexpected-error toast warnings after T102 creates the error boundary so the global React error boundary triggers `toast-events.tsx` before rendering fallback UI in `src/web/src/components/shared/error-boundary.tsx` and `src/web/src/components/shared/toast-events.tsx`
- [X] T103 [P] [US5] Create command palette with route actions and auth-safe action filtering in `src/web/src/components/shared/command-palette.tsx`
- [X] T104 [P] [US5] Create responsive mobile bottom navigation in `src/web/src/components/shared/bottom-nav.tsx`
- [X] T105 [P] [US5] Create breadcrumb navigation component in `src/web/src/components/shared/app-breadcrumbs.tsx`
- [X] T106 [US5] Mount the theme provider, toast provider/system from T100, command palette, error boundary, breadcrumbs, and mobile nav in `src/web/src/App.tsx` and `src/web/src/layouts/root-layout.tsx`
- [X] T107 [US5] Replace remaining spinner-only shared loading usage with skeleton components in `src/web/src/components/shared/loading-spinner.tsx`

**Checkpoint**: Global UI improvements are independently reviewable across protected pages.

---

## Phase 9: Technical Slice - Settings Engine and Profile (maps to US5) (P2)

**Goal**: Authenticated users can manage profile details, theme preferences, notifications, masked credentials, and connected exchange statuses.

**Independent Test**: Open `/settings` and `/profile`, edit profile fields where supported, toggle preferences, inspect masked credentials, confirm rotate/delete actions, and verify exchange status states.

### Tests for Settings Engine and Profile

- [X] T108 [P] [US5] Add profile form validation tests in `src/web/src/features/profile/profile-form.test.tsx`
- [X] T109 [P] [US5] Add settings preference state tests in `src/web/src/features/settings/settings-preferences.test.ts`
- [X] T110 [P] [US5] Add credential masking and confirmation tests in `src/web/src/features/settings/components/credential-management.test.tsx`
- [X] T111 [P] [US5] Add connected exchanges status tests in `src/web/src/features/settings/components/connected-exchanges-status.test.tsx`
- [X] T142 [P] [US5] Add settings screen tests for loading, empty, unauthorized, validation-error, network-error, and retry states in `src/web/src/features/settings/settings-page.test.tsx`
- [X] T143 [P] [US5] Add profile screen tests for loading, empty, unauthorized, validation-error, network-error, and retry states in `src/web/src/features/profile/profile-page.test.tsx`

### Implementation for Settings Engine and Profile

- [X] T112 [P] [US5] Define profile, preference, credential display, and exchange status types in `src/web/src/features/settings/types.ts`
- [X] T113 [P] [US5] Define profile form schemas and settings preference helpers in `src/web/src/features/settings/settings-schemas.ts`
- [X] T114 [P] [US5] Create profile editor form with full name, avatar, and risk level fields in `src/web/src/features/profile/profile-page.tsx`
- [X] T144 [P] [US5] Implement profile screen loading, empty, unauthorized, validation-error, network-error, and retry states in `src/web/src/features/profile/profile-page.tsx`
- [X] T115 [P] [US5] Create settings page shell with account, credentials, notifications, appearance, and exchanges sections in `src/web/src/features/settings/settings-page.tsx`
- [X] T145 [P] [US5] Implement settings screen loading, empty, unauthorized, validation-error, network-error, and retry states in `src/web/src/features/settings/settings-page.tsx`
- [X] T116 [P] [US5] Create masked credential management component with rotate and delete confirmations in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T117 [P] [US5] Create notification preference toggles in `src/web/src/features/settings/components/notification-preferences.tsx`
- [X] T118 [P] [US5] Create theme preference selector linked to the FR-025 global theme provider in `src/web/src/features/settings/components/theme-preferences.tsx`
- [X] T119 [P] [US5] Create connected exchanges status dashboard in `src/web/src/features/settings/components/connected-exchanges-status.tsx`
- [X] T146 [P] [US5] Trigger toast notifications for profile/settings save success, validation errors, and recoverable persistence failures in `src/web/src/features/profile/profile-page.tsx`, `src/web/src/features/settings/settings-page.tsx`, and `src/web/src/components/shared/toast-events.tsx`
- [X] T120 [US5] Export settings and profile routes from `src/web/src/features/settings/index.ts` and `src/web/src/features/profile/index.ts`
- [X] T121 [US5] Connect `/settings` and `/profile` lazy imports to implemented pages in `src/web/src/App.tsx`

**Checkpoint**: Settings and profile P2 slice is independently reviewable after auth.

---

## Phase 10: Polish and Verification

**Purpose**: Verify build, responsiveness, secret hygiene, frontend discipline, documentation, and demo evidence.

- [X] T122 [P] Run frontend type and production build validation with `npm run build` from `src/web` and record results in `specs/010-auth-ui-enhancements/quickstart.md`
- [X] T123 [P] Run frontend lint validation with `npm run lint` from `src/web` and record results in `specs/010-auth-ui-enhancements/quickstart.md`
- [X] T124 [P] Run frontend test validation for auth, routes, stores, and UI slices from `src/web` and record results in `specs/010-auth-ui-enhancements/quickstart.md`
- [X] T125 [P] Run static scan for hardcoded Supabase keys, service-role keys, API URLs, WebSocket URLs, JWT-like tokens, and token logging in `src/web/src`, `src/web/.env.development`, `src/web/.env.mock`, `src/web/.env.production`, and `.env.example`
- [X] T126 [P] Run static scan for ad hoc `fetch(` and `axios.create(` usage outside shared clients in `src/web/src`
- [X] T139 [P] Run static scan for unauthorized raw `new WebSocket`, `WebSocket(`, or ad hoc socket helper usage outside `src/web/src/lib/websocket-client.ts` in `src/web/src`
- [X] T127 [P] Verify all frontend application code for this feature is under `src/web/src` and no backend legacy paths `backend/app` or `backend/migrations` were created
- [X] T128 [P] Verify `LIVE_TRADING_ENABLED=false` remains unchanged in `.env.example` and backend config references
- [X] T129 [P] Perform responsive visual review for auth pages, dashboard, market, bots, settings, profile, and mobile navigation at 360px, 768px, and desktop widths; record findings in `specs/010-auth-ui-enhancements/quickstart.md`
- [X] T130 [P] Perform protected-route visual review for unauthenticated, authenticated, expired, and loading states; record findings in `specs/010-auth-ui-enhancements/quickstart.md`
- [X] T131 [P] Update frontend runbook and env notes in `src/web/README.md`
- [X] T132 [P] Update root frontend summary and constitution notes in `README.md`
- [X] T133 Update `specs/010-auth-ui-enhancements/quickstart.md` with final demo steps, validation commands, and known unavailable backend-backed P2 states
- [X] T134 Summarize files changed, dependencies added, docs updated, tests added, demo evidence, and validation commands in `specs/010-auth-ui-enhancements/quickstart.md`

**Checkpoint**: Feature is ready for implementation review and `/speckit-analyze`.

---

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 1 Setup**: No dependencies.
- **Phase 2 Foundation**: Depends on Phase 1.
- **Phase 3 US1 Auth Pages**: Depends on Phase 2.
- **Phase 4 US2 Route Protection**: Depends on Phase 2 and should complete with US1 for the P1 MVP.
- **Phase 5 US3 Dashboard**: Depends on Phase 2 and benefits from Phase 4.
- **Phase 6 US4 Market**: Depends on Phase 2 and benefits from Phase 4.
- **Phase 7 US4 Bots**: Depends on Phase 2 and benefits from Phase 4.
- **Phase 8 Technical Slice - Global Layout and Feedback**: Maps to US5, depends on Phase 2, and can run in parallel with P2 feature slices after theme/provider decisions are stable.
- **Phase 9 Technical Slice - Settings Engine and Profile**: Maps to US5, depends on Phase 2 and Phase 8 theme provider.
- **Phase 10 Polish**: Depends on all targeted implementation phases.

### User Story Dependencies

- **US1 Auth Pages**: P1, can start after Foundation.
- **US2 Route Protection**: P1, can start after Foundation and should ship with US1.
- **US3 Dashboard**: P2, can start after Foundation and route protection.
- **US4 Market and Bots**: P2, can start after Foundation and route protection.
- **US5 Settings and Global UI**: P2, can start after Foundation; settings/profile should start after the global theme/provider components.

### Parallel Opportunities

- Setup tasks T002, T003, T004, T006, and T007 can run in parallel.
- Foundation tests T008 through T012 can run in parallel.
- Foundation implementation task T100 should complete before auth, bot, alert, error-boundary, or settings toast integration tasks T136, T140, T141, T147, and T146.
- Auth page tests T023 through T027 can run in parallel.
- Dashboard component tasks T056 through T060 can run in parallel after T054 and T055.
- Market component tasks T069, T071, and T072 can run in parallel after T067 and T068. T138 must complete before T070 and T073, because ticker and watchlist subscriptions depend on the finished shared WebSocket client interface.
- Bot wizard component tasks T083 through T090 and T140 can run in parallel after T081 and T082 where files do not overlap.
- Global UI tasks T097 through T099 and T101 through T105 can run in parallel after Phase 2 where files do not overlap. T141 depends on T138, and T147 depends on T102.
- Settings/profile component tasks T114 through T119 and T144 through T146 can run in parallel after T112 and T113 where files do not overlap.
- Polish scans T122 through T132 and T139 can run in parallel after implementation is complete.

---

## Parallel Execution Examples

### US1 Auth Pages

```text
Task: T023 login page test in src/web/src/features/auth/pages/login-page.test.tsx
Task: T024 register page test in src/web/src/features/auth/pages/register-page.test.tsx
Task: T025 forgot-password page test in src/web/src/features/auth/pages/forgot-password-page.test.tsx
Task: T026 reset-password page test in src/web/src/features/auth/pages/reset-password-page.test.tsx
Task: T027 password strength test in src/web/src/features/auth/components/password-strength-meter.test.tsx
```

### US3 Dashboard

```text
Task: T056 portfolio value card in src/web/src/features/dashboard/components/portfolio-value-card.tsx
Task: T057 active bots grid in src/web/src/features/dashboard/components/active-bots-grid.tsx
Task: T058 alerts timeline in src/web/src/features/dashboard/components/recent-alerts-timeline.tsx
Task: T059 market overview card in src/web/src/features/dashboard/components/market-overview-card.tsx
Task: T060 quick actions in src/web/src/features/dashboard/components/dashboard-quick-actions.tsx
```

### US4 Market

```text
Task: T069 market workspace in src/web/src/features/market/components/market-workspace.tsx
Task: T071 timeframe selector in src/web/src/features/market/components/timeframe-selector.tsx
Task: T072 symbol search in src/web/src/features/market/components/symbol-search.tsx
Task: T138 shared WebSocket client in src/web/src/lib/websocket-client.ts
Then task: T070 price ticker bar in src/web/src/features/market/components/price-ticker-bar.tsx
Then task: T073 watchlist sidebar in src/web/src/features/market/components/watchlist-sidebar.tsx
```

### US4 Bots

```text
Task: T083 wizard container in src/web/src/features/bots/components/bot-creation-wizard.tsx
Task: T084 strategy step in src/web/src/features/bots/components/bot-strategy-step.tsx
Task: T085 parameters step in src/web/src/features/bots/components/bot-parameters-step.tsx
Task: T086 review step in src/web/src/features/bots/components/bot-review-step.tsx
Task: T088 price levels in src/web/src/features/bots/components/bot-price-levels.tsx
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 Setup.
2. Complete Phase 2 Foundation.
3. Complete Phase 3 US1 Auth Pages.
4. Complete Phase 4 US2 Route Protection.
5. Validate login, registration, password recovery, reset password, route redirects, token expiry, and frontend build.

### Incremental Delivery

1. Deliver P1 auth MVP: Phases 1 through 4.
2. Deliver dashboard improvement: Phase 5.
3. Deliver market improvement: Phase 6.
4. Deliver bot wizard and visuals: Phase 7.
5. Deliver global UI shell improvements: Phase 8.
6. Deliver settings and profile: Phase 9.
7. Finish with Phase 10 verification and docs.

### Constitution Notes

- Principle VII applies to every task in this file.
- Strategy A is assumed. If Strategy B is selected later, regenerate or amend tasks to add backend route, OpenAPI, docs, and tests under `src/apps` and `docs/backend`.
- Do not add frontend code outside `src/web/src`.
- Do not log auth tokens in production builds.
- Do not introduce hardcoded Supabase keys, API URLs, WebSocket URLs, service-role keys, or secrets.

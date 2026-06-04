# Tasks: Tier 2 Integration

**Input**: Design documents from `specs/015-tier2-integration/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/integration-merge-contract.md](./contracts/integration-merge-contract.md), [quickstart.md](./quickstart.md)

**Tests**: Frontend validation is required. Use Vitest through `src/web/package.json`, ESLint through `npm run lint`, TypeScript compilation through `npm run build`, and browser verification through the Vite dev server.

**Organization**: Tasks are grouped by setup, foundational sequential merges, then user stories from `spec.md`.

## Phase 1: Setup

**Purpose**: Confirm integration branch state, source branches, and runnable frontend tooling before merges.

- [X] T001 Confirm the current branch is `015-tier2-integration` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T002 Run `git status --short` from `D:\Y3S2\[SE4AI]_TradingClaw` and confirm only intentional spec or plan artifacts are pending
- [X] T003 [P] Confirm source branch `tier2/credential-flow` exists from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T004 [P] Confirm source branch `tier2/ui-redesign` exists from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T005 [P] Confirm source branch `tier2/reports-api` exists from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T006 [P] Confirm source branch `tier2/llm-settings` exists from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T007 Confirm `.specify/feature.json` points to `specs/015-tier2-integration` in `.specify/feature.json`
- [X] T008 Confirm the SPECKIT block points to `specs/015-tier2-integration/plan.md` in `AGENTS.md`
- [X] T009 Install or verify frontend dependencies with `npm install` from `src/web`
- [X] T010 Run baseline Vitest suite with `npm test -- --passWithNoTests` from `src/web`
- [X] T011 Run baseline ESLint with `npm run lint` from `src/web`
- [X] T012 Run baseline TypeScript and production build with `npm run build` from `src/web`

---

## Phase 2: Foundational Sequential Branch Merges

**Purpose**: Merge the four Tier 2 branches in the required order and resolve direct conflicts before user story validation.

**CRITICAL**: Complete these tasks sequentially. Do not start a later merge until the current merge conflicts and focused checks are resolved.

- [X] T013 Merge Credential Flow with `git merge --no-ff tier2/credential-flow` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [X] T014 Resolve Credential Flow metadata conflict by keeping `specs/015-tier2-integration` in `.specify/feature.json`
- [X] T015 Resolve Credential Flow plan pointer conflict by keeping `specs/015-tier2-integration/plan.md` in `AGENTS.md`
- [X] T016 Resolve Credential Flow documentation additions for credential components in `docs/design/ui-layout.md`
- [X] T017 Verify Add Credential source files exist in `src/web/src/features/settings/components/add-credential-dialog.tsx` and `src/web/src/features/settings/components/add-credential-dialog.test.tsx`
- [X] T018 Run focused credential Vitest checks with `npm test -- credentials -- --passWithNoTests` from `src/web`
- [ ] T019 Merge UI Redesign with `git merge --no-ff tier2/ui-redesign` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T020 Resolve UI Redesign metadata conflict by keeping `specs/015-tier2-integration` in `.specify/feature.json`
- [ ] T021 Resolve UI Redesign plan pointer conflict by keeping `specs/015-tier2-integration/plan.md` in `AGENTS.md`
- [ ] T022 Resolve UI Redesign design appendix conflicts for shared components in `docs/design/ui-layout.md`
- [ ] T023 Resolve Credentials tab conflict by combining Credential Flow add or rotate behavior with UI Redesign visual polish in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [ ] T024 Remove final integrated use of `notifyCredentialAddUnavailable` from `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [ ] T025 Verify shared UI components exist in `src/web/src/components/shared/filter-bar.tsx`, `src/web/src/components/shared/data-table.tsx`, `src/web/src/components/shared/status-badge.tsx`, `src/web/src/components/shared/view-mode-toggle.tsx`, and `src/web/src/components/shared/card-skeleton.tsx`
- [ ] T026 Run focused UI Redesign Vitest checks with `npm test -- tier2-ui-redesign -- --passWithNoTests` from `src/web`
- [ ] T027 Merge Reports API with `git merge --no-ff tier2/reports-api` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T028 Resolve Reports API metadata conflict by keeping `specs/015-tier2-integration` in `.specify/feature.json`
- [ ] T029 Resolve Reports API plan pointer conflict by keeping `specs/015-tier2-integration/plan.md` in `AGENTS.md`
- [ ] T030 Resolve Reports API design appendix additions for real data hooks, period selector, mock mode, loading states, empty states, and sentiment gap in `docs/design/ui-layout.md`
- [ ] T031 Preserve additive mock-mode typing without hardcoded browser config in `src/web/src/vite-env.d.ts`
- [ ] T032 Run focused Reports Vitest checks with `npm test -- reports -- --passWithNoTests` from `src/web`
- [ ] T033 Merge LLM Settings with `git merge --no-ff tier2/llm-settings` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T034 Resolve LLM Settings metadata conflict by keeping `specs/015-tier2-integration` in `.specify/feature.json`
- [ ] T035 Resolve LLM Settings plan pointer conflict by keeping `specs/015-tier2-integration/plan.md` in `AGENTS.md`
- [ ] T036 Resolve LLM Settings design appendix additions for LLM components and backend-gap notes in `docs/design/ui-layout.md`
- [ ] T037 Resolve final Settings shell conflict in `src/web/src/features/settings/settings-page.tsx`
- [ ] T038 Resolve final Settings test conflict in `src/web/src/features/settings/settings-page.test.tsx`
- [ ] T039 Run focused LLM Vitest checks with `npm test -- llm -- --passWithNoTests` from `src/web`
- [ ] T040 Run focused Settings Vitest checks with `npm test -- settings-page -- --passWithNoTests` from `src/web`
- [ ] T041 Run `git status --short` from `D:\Y3S2\[SE4AI]_TradingClaw` and confirm no unresolved merge state remains

**Checkpoint**: All four branches are merged and direct textual conflicts have final integrated resolutions.

---

## Phase 3: User Story 1 - Combine Settings Tabs (Priority: P1) MVP

**Goal**: Settings exposes Profile, API Credentials, AI / LLM, Notifications, and Appearance as one coherent tab set with direct query-param access.

**Independent Test**: Render Settings through direct page tests and protected app route tests. Verify final tabs, `/settings?tab=llm`, `/settings?tab=unknown`, responsive navigation, and loading, empty, unauthorized, validation, and network states.

### Tests for User Story 1

- [ ] T042 [P] [US1] Add or update final tab set tests in `src/web/src/features/settings/settings-page.test.tsx`
- [ ] T043 [P] [US1] Add or update route tests for `/settings`, `/settings?tab=llm`, `/settings?tab=unknown`, and `/profile` in `src/web/src/App.test.tsx`
- [ ] T044 [P] [US1] Add or update accessibility assertions for Settings active tab state in `src/web/src/features/settings/settings-page.test.tsx`

### Implementation for User Story 1

- [ ] T045 [US1] Keep UI Redesign `tabFromSearch` fallback and query-param replacement in `src/web/src/features/settings/settings-page.tsx`
- [ ] T046 [US1] Add `llm` to the final Settings tab union and tab list in `src/web/src/features/settings/settings-page.tsx`
- [ ] T047 [US1] Import and render `LLMSettingsTab` in `src/web/src/features/settings/settings-page.tsx`
- [ ] T048 [US1] Preserve responsive Settings tab rail and `aria-current` active-state behavior in `src/web/src/features/settings/settings-page.tsx`
- [ ] T049 [US1] Remove branch-local assertions that AI or LLM tabs are absent from `src/web/src/features/settings/settings-page.test.tsx`
- [ ] T050 [US1] Run `npm test -- settings-page -- --passWithNoTests` from `src/web`

**Checkpoint**: User Story 1 is independently functional and Settings exposes the final integrated tab set.

---

## Phase 4: User Story 2 - Preserve Credential and LLM Secret Boundaries (Priority: P1)

**Goal**: Credentials and AI / LLM settings coexist without exposing raw exchange keys, provider keys, or auth tokens.

**Independent Test**: Exercise merged Credentials and AI / LLM tabs with mocked shared API responses. Verify add, rotate, delete confirmation, provider selection, model selection, usage controls, usage dashboard, usage log, loading states, error states, and secret hygiene.

### Tests for User Story 2

- [ ] T051 [P] [US2] Add or update credential add dialog tests in `src/web/src/features/settings/components/add-credential-dialog.test.tsx`
- [ ] T052 [P] [US2] Add or update credential management tests for add, rotate, delete, loading, retry, and masked metadata in `src/web/src/features/settings/components/credential-management.test.tsx`
- [ ] T053 [P] [US2] Add or update Credentials tab integration tests in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`
- [ ] T054 [P] [US2] Add or update LLM provider config secret hygiene tests in `src/web/src/features/settings/components/llm-provider-config.test.tsx`
- [ ] T055 [P] [US2] Add or update LLM settings tab tests in `src/web/src/features/settings/components/llm-settings-tab.test.tsx`
- [ ] T056 [P] [US2] Add or update LLM API shared-client tests in `src/web/src/features/settings/llm-api.test.ts`

### Implementation for User Story 2

- [ ] T057 [US2] Ensure Add Credential opens a dialog and supports Binance and Binance Testnet in `src/web/src/features/settings/components/add-credential-dialog.tsx`
- [ ] T058 [US2] Ensure Credentials tab passes add, rotate, delete, retry, operation error, and loading props correctly in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [ ] T059 [US2] Ensure credential mutations include add and rotate operation semantics in `src/web/src/features/settings/use-credentials.ts`
- [ ] T060 [US2] Ensure credential toast events remain masked and non-secret-bearing in `src/web/src/components/shared/toast-events.tsx`
- [ ] T061 [US2] Ensure LLM provider key input uses password semantics and clears raw input after save attempts in `src/web/src/features/settings/components/llm-provider-config.tsx`
- [ ] T062 [US2] Ensure unsupported LLM provider persistence shows explicit backend-gap, mock, or error state in `src/web/src/features/settings/llm-api.ts`
- [ ] T063 [US2] Ensure LLM usage dashboard, limits, and log expose empty or mock states without polling in `src/web/src/features/settings/components/llm-settings-tab.tsx`
- [ ] T064 [US2] Run `npm test -- credentials -- --passWithNoTests` from `src/web`
- [ ] T065 [US2] Run `npm test -- llm -- --passWithNoTests` from `src/web`
- [ ] T066 [US2] Audit source for raw credential or provider secret exposure with `rg -n "sk_live|sk-[A-Za-z0-9]|SUPABASE_SERVICE|JWT_SECRET|FERNET|api[_-]?key.*[=:]" src/web/src docs specs` from `D:\Y3S2\[SE4AI]_TradingClaw`

**Checkpoint**: User Story 2 is independently functional and secret hygiene checks are complete.

---

## Phase 5: User Story 3 - Expose Tier 2 Routes Consistently (Priority: P2)

**Goal**: Bots, Alerts, Journal, Reports, and Settings are reachable through protected routing and existing shell navigation, with `/profile` redirecting to Profile settings.

**Independent Test**: Render the app route configuration with memory router entries for `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, `/settings?tab=credentials`, `/settings?tab=llm`, and `/profile`.

### Tests for User Story 3

- [ ] T067 [P] [US3] Add or update protected route exposure tests in `src/web/src/App.test.tsx`
- [ ] T068 [P] [US3] Add or update sidebar navigation tests for Tier 2 routes in `src/web/src/layouts/sidebar.test.tsx`
- [ ] T069 [P] [US3] Add or update bottom navigation tests for mobile route links in `src/web/src/components/shared/bottom-nav.test.tsx`
- [ ] T070 [P] [US3] Add or update Reports route data-state tests in `src/web/src/features/reports/reports-page.test.tsx`

### Implementation for User Story 3

- [ ] T071 [US3] Verify `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, and `/profile` route definitions in `src/web/src/app-routes.tsx`
- [ ] T072 [US3] Verify sidebar route links remain intact in `src/web/src/layouts/sidebar.tsx`
- [ ] T073 [US3] Verify bottom navigation remains stable and does not overflow in `src/web/src/components/shared/bottom-nav.tsx`
- [ ] T074 [US3] Preserve Reports explicit real, mock, loading, empty, unauthorized, malformed, and error states in `src/web/src/features/reports/index.tsx`
- [ ] T075 [US3] Preserve Reports period selector options in `src/web/src/features/reports/components/period-selector.tsx`
- [ ] T076 [US3] Preserve Reports shared API client usage in `src/web/src/features/reports/api/reports-api.ts`
- [ ] T077 [US3] Run `npm test -- reports -- --passWithNoTests` from `src/web`
- [ ] T078 [US3] Run route-focused Vitest checks with `npm test -- App -- --passWithNoTests` from `src/web`

**Checkpoint**: User Story 3 is independently functional and all Tier 2 route exposure is verified.

---

## Phase 6: User Story 4 - Unify Shared Components, Layouts, and Styles (Priority: P2)

**Goal**: The merged frontend uses one shared Tier 2 component library, one protected layout, and one consolidated visual system.

**Independent Test**: Review shared component usage, page composition, responsive screenshots, and design documentation. Verify reusable controls are used where they fit and exceptions are documented.

### Tests for User Story 4

- [ ] T079 [P] [US4] Add or update shared component tests in `src/web/src/components/shared/tier2-ui-redesign.test.tsx`
- [ ] T080 [P] [US4] Add or update Bots layout tests in `src/web/src/features/bots/bots-page.test.tsx`
- [ ] T081 [P] [US4] Add or update Alerts layout tests in `src/web/src/features/alerts/alerts-page.test.tsx`
- [ ] T082 [P] [US4] Add or update Journal layout and local storage tests in `src/web/src/features/journal/journal-page.test.tsx` and `src/web/src/features/journal/journal-storage.test.ts`
- [ ] T083 [P] [US4] Add or update root layout tests for shell stability in `src/web/src/layouts/root-layout.test.tsx`

### Implementation for User Story 4

- [ ] T084 [US4] Prefer shared `DataTable` for Reports signal history where behavior fits in `src/web/src/features/reports/components/signal-history-table.tsx`
- [ ] T085 [US4] Prefer shared `DataTable` for LLM usage log where behavior fits in `src/web/src/features/settings/components/llm-usage-log.tsx`
- [ ] T086 [US4] Document any local table exception in `specs/015-tier2-integration/plan.md`
- [ ] T087 [US4] Preserve root app shell outlet and overflow behavior in `src/web/src/layouts/root-layout.tsx`
- [ ] T088 [US4] Preserve shared visual tokens and responsive layout behavior in `src/web/src/index.css`
- [ ] T089 [US4] Remove or retain stale Vite demo styles only after confirming usage in `src/web/src/App.css`
- [ ] T090 [US4] Consolidate implemented and missing Tier 2 component statuses in `docs/design/ui-layout.md`
- [ ] T091 [US4] Run shared UI Vitest checks with `npm test -- tier2-ui-redesign -- --passWithNoTests` from `src/web`

**Checkpoint**: User Story 4 is independently functional and shared component integration is documented.

---

## Phase 7: TypeScript, Lint, Test, Visual Verification, and Safety Audit

**Purpose**: Compile, lint, test, launch, and visually verify the fully integrated application.

- [ ] T092 Run `npm run build` from `src/web` to compile TypeScript with `tsc -b` and build Vite output
- [ ] T093 Fix TypeScript errors reported by `npm run build` in the referenced files under `src/web/src`
- [ ] T094 Re-run `npm run build` from `src/web` until TypeScript compilation and Vite build pass
- [ ] T095 Run `npm run lint` from `src/web` to perform ESLint checks
- [ ] T096 Fix linting errors reported by `npm run lint` in the referenced files under `src/web/src`
- [ ] T097 Re-run `npm run lint` from `src/web` until ESLint passes
- [ ] T098 Run full Jest-style Vitest suite with `npm test -- --passWithNoTests` from `src/web`
- [ ] T099 Fix failing Jest-style Vitest tests in the referenced test or source files under `src/web/src`
- [ ] T100 Re-run `npm test -- --passWithNoTests` from `src/web` until the full Vitest suite passes
- [ ] T101 Launch the frontend dev server with `npm run dev -- --host 127.0.0.1` from `src/web`
- [ ] T102 Verify `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, `/settings?tab=credentials`, and `/settings?tab=llm` in the browser against `src/web/src/app-routes.tsx`
- [ ] T103 Capture visual verification screenshots for Bots, Alerts, Journal, Reports, Settings Profile, Settings Credentials, Settings AI / LLM, Settings Notifications, and Settings Appearance under `specs/015-tier2-integration/`
- [ ] T104 Verify 360 px, 768 px, and desktop widths for horizontal scrolling and overlapping controls in `src/web/src/layouts/root-layout.tsx`, `src/web/src/index.css`, and relevant feature pages
- [ ] T105 Inspect browser console during credential and LLM interactions and confirm no raw secrets or auth tokens are logged from `src/web/src/features/settings`
- [ ] T106 Run stale branch-local guidance and hardcoded browser config audit with `rg -n "notifyCredentialAddUnavailable|AI / LLM.*absent|LLM.*absent|Add Credential still uses the existing unavailable-flow toast|supabaseUrl|apiUrl|wsUrl|VITE_.*=.*http" src/web/src docs/design/ui-layout.md` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T107 Run stale Spec Kit pointer audit with `rg -n "014-(credential-flow|tier2-ui-redesign|reports-api|llm-settings)/plan\\.md" AGENTS.md` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T108 Confirm no new backend application code or database scripts were introduced outside allowed roots with `git diff --name-only develop...HEAD` from `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T109 Confirm `LIVE_TRADING_ENABLED=false` remains unchanged in `.env` and relevant config or docs under `D:\Y3S2\[SE4AI]_TradingClaw`
- [ ] T110 Update completion notes and final merge inventory status in `specs/015-tier2-integration/quickstart.md` with commands run, screenshots captured, unresolved-conflict status, and any documented shared component exceptions
- [ ] T111 Run final `git status --short` from `D:\Y3S2\[SE4AI]_TradingClaw` and confirm only intentional integration changes remain

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational Sequential Branch Merges (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on all four branch merges.
- **User Story 2 (Phase 4)**: Depends on all four branch merges and can run after or alongside User Story 1 once the Settings shell exists.
- **User Story 3 (Phase 5)**: Depends on all four branch merges and can run alongside User Story 4.
- **User Story 4 (Phase 6)**: Depends on all four branch merges and can run alongside User Story 3.
- **Final Verification (Phase 7)**: Depends on all selected user stories.

### User Story Dependencies

- **US1 Combine Settings Tabs**: MVP. Complete first because it resolves the final Settings shell.
- **US2 Preserve Credential and LLM Secret Boundaries**: Depends on the final Settings tab set from US1.
- **US3 Expose Tier 2 Routes Consistently**: Can be validated after foundational merges.
- **US4 Unify Shared Components, Layouts, and Styles**: Can be validated after UI Redesign, Reports API, and LLM Settings are merged.

### Parallel Opportunities

- T003 through T006 can run in parallel.
- T042 through T044 can run in parallel.
- T051 through T056 can run in parallel.
- T067 through T070 can run in parallel.
- T079 through T083 can run in parallel.
- US3 route validation and US4 shared component validation can proceed in parallel after foundational merges.

---

## Implementation Strategy

### MVP First

1. Complete Setup.
2. Complete all foundational merges in order.
3. Complete US1 to establish the final Settings shell and tab set.
4. Run focused Settings tests before continuing.

### Incremental Delivery

1. Complete Credential Flow merge and focused credential tests.
2. Complete UI Redesign merge and focused shared UI tests.
3. Complete Reports API merge and focused Reports tests.
4. Complete LLM Settings merge and focused LLM and Settings tests.
5. Complete US1 and US2 to stabilize Settings.
6. Complete US3 and US4 to validate routing, shared layout, and component unification.
7. Run TypeScript build, ESLint, full Vitest suite, dev server verification, screenshot capture, and safety audits.

## Notes

- Tasks marked `[P]` use different files and can be worked in parallel after their dependencies are satisfied.
- All merge tasks in Phase 2 are intentionally sequential.
- Do not commit `.env` changes or raw secret examples.
- Do not add backend Python APIs, database migrations, SQL files, or trading execution behavior for this integration.

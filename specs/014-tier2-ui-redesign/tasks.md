# Tasks: TradingClaw Tier 2 UI Redesign

**Input**: Design documents from `specs/014-tier2-ui-redesign/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/ui-behavior.md`, `quickstart.md`

**Tests**: Frontend tests are required for shared controls, filtering, view modes, local persistence, pagination, and settings tab behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup

**Purpose**: Confirm baseline and prepare shared frontend surface.

- [X] T001 Confirm baseline frontend gates are recorded in `specs/014-tier2-ui-redesign/quickstart.md`
- [X] T002 [P] Review existing shared UI primitives in `src/web/src/components/shared/`
- [X] T003 [P] Review existing page entry files in `src/web/src/features/bots/index.tsx`, `src/web/src/features/alerts/index.tsx`, `src/web/src/features/journal/index.tsx`, and `src/web/src/features/settings/settings-page.tsx`

---

## Phase 2: Foundational Shared Components

**Purpose**: Build reusable controls required before page redesign work.

**CRITICAL**: Complete these before user story implementation.

- [X] T004 [P] Add failing shared component tests for FilterBar, StatusBadge, ViewModeToggle, DataTable, and CardSkeleton in `src/web/src/components/shared/tier2-ui-redesign.test.tsx`
- [X] T005 Implement FilterBar in `src/web/src/components/shared/filter-bar.tsx`
- [X] T006 Implement StatusBadge in `src/web/src/components/shared/status-badge.tsx`
- [X] T007 Implement ViewModeToggle in `src/web/src/components/shared/view-mode-toggle.tsx`
- [X] T008 Implement DataTable in `src/web/src/components/shared/data-table.tsx`
- [X] T009 Implement CardSkeleton in `src/web/src/components/shared/card-skeleton.tsx`
- [X] T010 Run shared component tests with `npm test -- src/components/shared/tier2-ui-redesign.test.tsx`

**Checkpoint**: Shared controls exist, tests pass, and no page behavior has been changed yet.

---

## Phase 3: User Story 1 - Manage Bots With Filters and View Modes (Priority: P1)

**Goal**: Bots page supports filter controls, grid/list view modes, polished bot cards, and responsive layout.

**Independent Test**: Bots page tests verify filters, view toggles, empty filtered state, and accessible bot card display.

### Tests for User Story 1

- [X] T011 [P] [US1] Add failing Bots page tests for status, strategy, symbol, search filters, grid/list view, and filtered empty state in `src/web/src/features/bots/bots-page.test.tsx`

### Implementation for User Story 1

- [X] T012 [US1] Polish BotCard glass surface, status badge, PnL display, and hover/focus state in `src/web/src/features/bots/components/bot-card.tsx`
- [X] T013 [US1] Add Bots FilterBar state and filtered dataset logic in `src/web/src/features/bots/index.tsx`
- [X] T014 [US1] Add Bots ViewModeToggle and grid/list rendering in `src/web/src/features/bots/index.tsx`
- [X] T015 [US1] Add Bots list view using DataTable in `src/web/src/features/bots/index.tsx`
- [X] T016 [US1] Replace Bots loading display with CardSkeleton and responsive grid behavior in `src/web/src/features/bots/index.tsx`
- [X] T017 [US1] Run Bots tests with `npm test -- src/features/bots/bots-page.test.tsx`

**Checkpoint**: Bots can be verified independently at `/bots`.

---

## Phase 4: User Story 2 - Review and Act on Alerts (Priority: P1)

**Goal**: Alerts page supports stats, filters, severity cards, bulk actions, and pagination.

**Independent Test**: Alerts page tests verify stats, filtering, severity rendering, acknowledge all, dismiss all, and pagination.

### Tests for User Story 2

- [X] T018 [P] [US2] Add failing Alerts page tests in `src/web/src/features/alerts/alerts-page.test.tsx`

### Implementation for User Story 2

- [X] T019 [US2] Add local alert display mapping and AlertStatsBar in `src/web/src/features/alerts/index.tsx`
- [X] T020 [US2] Add Alerts FilterBar state for type, severity, symbol, and date in `src/web/src/features/alerts/index.tsx`
- [X] T021 [US2] Add severity color-coded AlertCard treatment using StatusBadge in `src/web/src/features/alerts/index.tsx`
- [X] T022 [US2] Add acknowledge all and dismiss all bulk actions in `src/web/src/features/alerts/index.tsx`
- [X] T023 [US2] Add paginated alert results with filter reset behavior in `src/web/src/features/alerts/index.tsx`
- [X] T024 [US2] Run Alerts tests with `npm test -- src/features/alerts/alerts-page.test.tsx`

**Checkpoint**: Alerts can be verified independently at `/alerts`.

---

## Phase 5: User Story 3 - Capture and Review Journal Entries (Priority: P2)

**Goal**: Journal page supports calendar markings, full entry form, searchable entries, tags, local persistence, and AI Tutor feedback panels.

**Independent Test**: Journal tests verify entry creation, localStorage fallback, search/filter behavior, calendar date marks, and feedback panels.

### Tests for User Story 3

- [X] T025 [P] [US3] Add failing Journal storage tests in `src/web/src/features/journal/journal-storage.test.ts`
- [X] T026 [P] [US3] Add failing Journal page tests in `src/web/src/features/journal/journal-page.test.tsx`

### Implementation for User Story 3

- [X] T027 [US3] Extend JournalEntry fields in `src/web/src/features/journal/types.ts`
- [X] T028 [US3] Harden Journal localStorage parse, save, delete, and tag handling in `src/web/src/features/journal/journal-storage.ts`
- [X] T029 [US3] Add calendar sidebar with marked dates in `src/web/src/features/journal/index.tsx`
- [X] T030 [US3] Update Journal entry form fields in `src/web/src/features/journal/components/journal-entry-form.tsx`
- [X] T031 [US3] Update searchable and filterable Journal entry list in `src/web/src/features/journal/components/journal-entry-list.tsx`
- [X] T032 [US3] Add AI Tutor feedback panel per entry in `src/web/src/features/journal/components/journal-entry-card.tsx`
- [X] T033 [US3] Run Journal tests with `npm test -- src/features/journal/journal-storage.test.ts src/features/journal/journal-page.test.tsx`

**Checkpoint**: Journal can be verified independently at `/journal`.

---

## Phase 6: User Story 4 - Polish Existing Settings Tabs (Priority: P2)

**Goal**: Settings Profile, Credentials, Notifications, and Appearance tabs are polished while AI/LLM and Add Credential flow remain out of scope.

**Independent Test**: Settings tests verify supported tab navigation, absence of an AI/LLM tab, visual grouping, notification toggles, appearance preview, and preserved credential behavior.

### Tests for User Story 4

- [X] T034 [P] [US4] Add failing Settings tests for tab scope, profile grouping, notification controls, appearance preview, and credential behavior in `src/web/src/features/settings/settings-page.test.tsx`

### Implementation for User Story 4

- [X] T035 [US4] Polish Settings shell and tab navigation in `src/web/src/features/settings/settings-page.tsx`
- [X] T036 [US4] Polish Profile tab glass sections in `src/web/src/features/settings/components/profile-settings-tab.tsx`
- [X] T037 [US4] Polish Credentials tab layout without adding credential creation behavior in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [X] T038 [US4] Polish Notification grouped toggles in `src/web/src/features/settings/components/notification-preferences.tsx`
- [X] T039 [US4] Add Appearance live theme preview and polished controls in `src/web/src/features/settings/components/theme-preferences.tsx`
- [X] T040 [US4] Run Settings tests with `npm test -- src/features/settings/settings-page.test.tsx`

**Checkpoint**: Settings can be verified independently at `/settings`.

---

## Phase 7: Documentation, Analysis, and Verification

**Purpose**: Complete required docs, safety checks, Spec Kit analysis, build/test gates, and Browser verification.

- [X] T041 [P] Update Appendix A/B for implemented components and page updates in `docs/design/ui-layout.md`
- [X] T042 [P] Audit frontend paths and secret handling for UI redesign changes in `src/web/src/`
- [X] T043 Run pre-final Spec Kit analyze and resolve blocking findings in `specs/014-tier2-ui-redesign/`
- [X] T044 Run frontend build with `npm run build` from `src/web`
- [ ] T045 Run frontend tests with `npm test -- --passWithNoTests` from `src/web`
- [ ] T046 Start dev server with `npm run dev -- --port 5174` from `src/web`
- [ ] T047 Verify `/bots`, `/alerts`, `/journal`, and `/settings` in Browser at 360 px, 768 px, and desktop widths and capture required screenshots
- [ ] T048 Run post-implementation Spec Kit analyze and resolve remaining blocking findings in `specs/014-tier2-ui-redesign/`
- [ ] T049 Summarize files changed, docs updated, tests added, demo added, validation commands, Browser screenshots, and non-blocking warnings

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 Setup has no dependencies.
- Phase 2 Foundational depends on Phase 1 and blocks all user stories.
- User Stories 1 and 2 depend on Phase 2 and can be implemented independently after shared controls exist.
- User Stories 3 and 4 depend on Phase 2 and can proceed after P1 stories if file conflicts are avoided.
- Phase 7 depends on all implemented user stories.

### User Story Dependencies

- US1 Bots: Depends on shared controls.
- US2 Alerts: Depends on shared controls.
- US3 Journal: Depends on shared controls and local storage helpers.
- US4 Settings: Depends on shared controls only where reused.

### Parallel Opportunities

- T002 and T003 can run in parallel.
- T005 through T009 touch separate shared component files after T004 exists.
- T011 and T018 can be prepared independently after shared controls are defined.
- T025 and T026 can run in parallel because they cover storage and page behavior.
- T041 and T042 can run in parallel after implementation tasks complete.

### Parallel Example

```text
Task: T005 Implement FilterBar in src/web/src/components/shared/filter-bar.tsx
Task: T006 Implement StatusBadge in src/web/src/components/shared/status-badge.tsx
Task: T007 Implement ViewModeToggle in src/web/src/components/shared/view-mode-toggle.tsx
```

## Implementation Strategy

### MVP First

1. Complete setup and shared controls.
2. Implement US1 Bots.
3. Run Bots tests and build.
4. Verify `/bots` in Browser before moving to lower priority pages if the page changes are large.

### Incremental Delivery

1. Complete shared controls.
2. Implement Bots and Alerts P1 stories.
3. Implement Journal and Settings P2 stories.
4. Update docs and run Spec Kit analyze.
5. Run full build, tests, and Browser verification.

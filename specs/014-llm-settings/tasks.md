# Tasks: AI / LLM Settings

**Input**: Design documents from `specs/014-llm-settings/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/llm-settings-ui.md, quickstart.md

**Tests**: Frontend tests are required for this feature. Backend tests are not required because the implementation must not add backend Python APIs, database changes, or HTTP endpoints.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the frontend-only scope and safety boundaries before implementation.

- [X] T001 Confirm no backend Python, database, trading config, or `LIVE_TRADING_ENABLED` changes are needed for `specs/014-llm-settings/plan.md`
- [X] T002 Confirm current backend credential route only accepts `binance` and `binance_testnet` using `src/apps/api/routes/credentials.py`
- [X] T003 [P] Confirm frontend changes will stay under `src/web/src/features/settings/`
- [X] T004 [P] Confirm `docs/design/ui-layout.md` Appendix A/B is the only required shared documentation update

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Add shared LLM settings data contracts and API boundary before UI stories.

**CRITICAL**: No user story implementation begins until this phase is complete.

- [X] T005 [P] Add LLM settings API types, provider constants, mock usage data, and credential save helper in `src/web/src/features/settings/llm-api.ts`
- [X] T006 [P] Add API helper tests for provider models, utilization bands, mock data, and unsupported credential behavior in `src/web/src/features/settings/llm-api.test.ts`
- [X] T007 Add shared LLM settings tab shell that composes provider config, limits, dashboard, and log in `src/web/src/features/settings/components/llm-settings-tab.tsx`
- [X] T008 Add tab shell tests for mock and empty states in `src/web/src/features/settings/components/llm-settings-tab.test.tsx`

**Checkpoint**: Shared data and shell exist, use the shared API client boundary, and do not persist real secrets locally.

---

## Phase 3: User Story 1 - Configure Provider Settings (Priority: P1) MVP

**Goal**: A settings user can open AI / LLM provider configuration, select providers and models, enter a password-type API key, and see a safe unsupported backend gap state.

**Independent Test**: Render the tab, interact with provider dropdown, model selector, temperature, max tokens, password API key input, save, and disabled test connection state.

### Tests for User Story 1

- [X] T009 [P] [US1] Add provider configuration component tests in `src/web/src/features/settings/components/llm-provider-config.test.tsx`
- [X] T010 [P] [US1] Extend Settings page tests for AI / LLM tab navigation and Brain-labeled tab in `src/web/src/features/settings/settings-page.test.tsx`

### Implementation for User Story 1

- [X] T011 [US1] Implement provider configuration form in `src/web/src/features/settings/components/llm-provider-config.tsx`
- [X] T012 [US1] Add AI / LLM tab import, tab registration, query-param support, and tab rendering in `src/web/src/features/settings/settings-page.tsx`

**Checkpoint**: User Story 1 works independently with safe secret handling.

---

## Phase 4: User Story 2 - Manage Usage Limits (Priority: P2)

**Goal**: A settings user can configure local LLM budget windows, budget amount, soft threshold, hard threshold, unlimited mode, and summary.

**Independent Test**: Render usage limits, change limit type, budget, soft threshold, hard threshold, and unlimited mode, then verify summary updates.

### Tests for User Story 2

- [X] T013 [P] [US2] Add usage limits component tests in `src/web/src/features/settings/components/llm-usage-limits.test.tsx`

### Implementation for User Story 2

- [X] T014 [US2] Implement usage limits controls and summary in `src/web/src/features/settings/components/llm-usage-limits.tsx`
- [X] T015 [US2] Wire usage limit state through `src/web/src/features/settings/components/llm-settings-tab.tsx`

**Checkpoint**: User Story 2 works independently without backend enforcement claims.

---

## Phase 5: User Story 3 - Review Usage Activity (Priority: P3)

**Goal**: A settings user can review mock or empty LLM usage data, dashboard cards, utilization colors, manual refresh, and a usage log table.

**Independent Test**: Render dashboard and log, verify card values, progress state colors, refresh behavior, table columns, mock rows, and empty state.

### Tests for User Story 3

- [X] T016 [P] [US3] Add usage dashboard component tests in `src/web/src/features/settings/components/llm-usage-dashboard.test.tsx`
- [X] T017 [P] [US3] Add usage log table component tests in `src/web/src/features/settings/components/llm-usage-log.test.tsx`

### Implementation for User Story 3

- [X] T018 [US3] Implement usage dashboard cards, utilization progress, and manual refresh button in `src/web/src/features/settings/components/llm-usage-dashboard.tsx`
- [X] T019 [US3] Implement local usage log table, simple filter or sort controls, and empty state in `src/web/src/features/settings/components/llm-usage-log.tsx`
- [X] T020 [US3] Wire usage dashboard refresh and usage log data through `src/web/src/features/settings/components/llm-settings-tab.tsx`

**Checkpoint**: User Story 3 works independently with mock or empty data and no polling.

---

## Phase 6: Documentation, Demo, and Safety Verification

**Purpose**: Complete docs, validation, and visual verification required by the goal and constitution.

- [X] T021 [P] Update AI / LLM Settings entries in `docs/design/ui-layout.md` Appendix A/B only
- [X] T022 [P] Audit `src/web/src/features/settings/`, `src/apps/`, `src/db/`, and docs for raw API key display, localStorage secret storage, hardcoded API URLs, token logging, backend Python changes, database changes, and trading config changes
- [X] T023 Run `npm run build` from `src/web` using `src/web/package.json`
- [X] T024 Run `npm test -- --passWithNoTests` from `src/web` using `src/web/package.json`
- [ ] T025 Run Browser verification at `http://localhost:5176/settings` and capture screenshots under `specs/014-llm-settings/screenshots/`
- [ ] T026 Summarize files changed, docs updated, tests added, demo added, commands used, backend gaps, and remaining non-blocking warnings in `specs/014-llm-settings/tasks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational.
- **User Story 2 (Phase 4)**: Depends on Foundational and can integrate through the tab shell after US1.
- **User Story 3 (Phase 5)**: Depends on Foundational and can integrate through the tab shell after US1.
- **Documentation, Demo, and Safety Verification (Phase 6)**: Depends on all desired user stories.

### Parallel Opportunities

- T003 and T004 can run in parallel.
- T005 and T006 can run in parallel after setup.
- T009 and T010 can run in parallel.
- T016 and T017 can run in parallel.
- T021 and T022 can run in parallel after implementation.

## Implementation Strategy

### MVP First

1. Complete setup and foundational tasks.
2. Implement US1 provider configuration and Settings tab registration.
3. Validate US1 independently before usage limit and usage activity work.

### Incremental Delivery

1. Add local usage limits as US2.
2. Add dashboard and usage log as US3.
3. Update docs, run build and tests, run Browser visual verification, and capture screenshots.

## Notes

- Use the shared `api` client for any credential API attempt.
- Do not persist real provider secrets in localStorage.
- Keep the usage table local and merge-compatible because the shared DataTable is not available on this branch.
- The existing backend credential constraint is a documented gap, not something to change in this task.

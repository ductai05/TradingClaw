# Tasks: Reports API Integration

**Input**: Design documents from `specs/014-reports-api/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/reports-api.md`, `quickstart.md`

**Tests**: Frontend tests are required for data mapping, mock mode selection, period selection, loading states, error states, empty states, unauthorized states, and malformed-response states.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm scope and create the Reports integration surface.

- [x] T001 Confirm Reports implementation stays under `src/web/src/features/reports/` and does not modify out-of-scope pages listed in `docs/codex-goals/tier2-reports-api.md`
- [x] T002 Add `VITE_USE_MOCK_DATA` frontend type support in `src/web/src/vite-env.d.ts`
- [x] T003 [P] Create Reports API directory structure under `src/web/src/features/reports/api/`
- [x] T004 [P] Confirm existing shared client usage through `src/web/src/lib/api-client.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tests and shared report data primitives that block all user stories.

- [x] T005 [P] Add failing mapper and mock flag tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [x] T006 [P] Add failing React Query hook tests in `src/web/src/features/reports/api/use-report-data.test.tsx`
- [x] T007 [P] Add failing Reports page state tests in `src/web/src/features/reports/reports-page.test.tsx`
- [x] T008 Implement report period, data state, and backend DTO types in `src/web/src/features/reports/types.ts`
- [x] T009 Implement Reports API fetch, mock flag, validation, and mapper primitives in `src/web/src/features/reports/api/reports-api.ts`
- [x] T010 Implement Reports React Query hooks in `src/web/src/features/reports/api/use-report-data.ts`

**Checkpoint**: Report data primitives exist, use the shared API client, and have red-green test coverage.

---

## Phase 3: User Story 1 - View market forecast from live report data (Priority: P1) MVP

**Goal**: Forecast chart uses real OHLCV data when available, supports period selection, and renders required states.

**Independent Test**: Controlled OHLCV responses drive forecast chart data; period selection updates data range; loading, error, empty, unauthorized, malformed, and mock states render without crashes.

### Tests for User Story 1

- [x] T011 [P] [US1] Add forecast mapper and period behavior tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [x] T012 [P] [US1] Add forecast hook loading, error, empty, and mock tests in `src/web/src/features/reports/api/use-report-data.test.tsx`
- [x] T013 [P] [US1] Add period selector and forecast panel render tests in `src/web/src/features/reports/reports-page.test.tsx`

### Implementation for User Story 1

- [x] T014 [US1] Implement `PeriodSelector` in `src/web/src/features/reports/components/period-selector.tsx`
- [x] T015 [US1] Update `PriceForecastChart` to accept report data and panel state in `src/web/src/features/reports/components/price-forecast-chart.tsx`
- [x] T016 [US1] Wire forecast hook and period selector into `src/web/src/features/reports/index.tsx`

**Checkpoint**: User Story 1 works independently in mock mode and controlled API tests.

---

## Phase 4: User Story 2 - Review alerts and simulated signals from backend report sources (Priority: P2)

**Goal**: Anomaly panel maps monitor alerts and signal table maps bot simulations with independent panel states.

**Independent Test**: Controlled alert and simulation responses populate the correct panels; failures in one source do not crash the full Reports page.

### Tests for User Story 2

- [x] T017 [P] [US2] Add monitor alert mapping tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [x] T018 [P] [US2] Add bot simulation signal mapping tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [x] T019 [P] [US2] Add anomaly and signal panel state tests in `src/web/src/features/reports/reports-page.test.tsx`

### Implementation for User Story 2

- [x] T020 [US2] Update `AnomalyDetectionPanel` to accept mapped report alerts and panel state in `src/web/src/features/reports/components/anomaly-detection-panel.tsx`
- [x] T021 [US2] Update `SignalHistoryTable` to accept mapped report signals and panel state in `src/web/src/features/reports/components/signal-history-table.tsx`
- [x] T022 [US2] Wire alerts and simulations hooks into `src/web/src/features/reports/index.tsx`

**Checkpoint**: User Story 2 works independently in mock mode and controlled API tests.

---

## Phase 5: User Story 3 - Use demo fallback and sentiment placeholder safely (Priority: P3)

**Goal**: Explicit mock mode powers demo data, while real mode uses honest sentiment empty state when no sentiment API exists.

**Independent Test**: Mock mode uses `reports-mock-data.ts`; real mode does not silently substitute mock sentiment or mock data after failed real API calls.

### Tests for User Story 3

- [x] T023 [P] [US3] Add mock mode selection tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [x] T024 [P] [US3] Add sentiment empty and mock state tests in `src/web/src/features/reports/reports-page.test.tsx`

### Implementation for User Story 3

- [x] T025 [US3] Update `SentimentTimeline` to accept mock sentiment or real-mode empty state in `src/web/src/features/reports/components/sentiment-timeline.tsx`
- [x] T026 [US3] Ensure real-mode API failures do not silently use demo data in `src/web/src/features/reports/api/use-report-data.ts`
- [x] T027 [US3] Wire explicit mock fallback into `src/web/src/features/reports/index.tsx`

**Checkpoint**: User Story 3 works independently with explicit mock mode and real-mode empty sentiment.

---

## Phase 6: Documentation, Demo, and Safety Verification

**Purpose**: Final work required by the goal and constitution.

- [x] T028 [P] Update Reports integration notes in `docs/design/ui-layout.md` Appendix A/B only
- [x] T029 [P] Verify no backend code, database scripts, live trading settings, credential flow, Bots page, Alerts page, Journal page, Settings page, or LLM Settings files changed using `git status --short`
- [x] T030 [P] Verify no hardcoded Supabase keys, API URLs, WebSocket URLs, browser-exposed secrets, or auth token logging were introduced in `src/web/src/features/reports/`
- [x] T031 Run Reports-focused tests from `src/web/package.json`
- [x] T032 Run frontend build from `src/web/package.json`
- [x] T033 Run full frontend test gate from `src/web/package.json`
- [x] T034 Run Browser visual verification against `http://localhost:5175/reports`
- [x] T035 Summarize worktree path, branch, changed files, docs updated, tests added or modified, build status, test status, Browser verification, APIs verified live, APIs not verified live, and remaining non-blocking warnings in the final response

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **User Story 2 (Phase 4)**: Depends on Foundational completion and can be validated after US1 wiring
- **User Story 3 (Phase 5)**: Depends on Foundational completion and integrates with all panels
- **Documentation, Demo, and Safety Verification (Phase 6)**: Depends on selected user stories

### Parallel Opportunities

- T003 and T004 can run in parallel.
- T005, T006, and T007 can run in parallel.
- T011, T012, and T013 can run in parallel.
- T017, T018, and T019 can run in parallel.
- T023 and T024 can run in parallel.
- T028, T029, and T030 can run in parallel after implementation.

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete setup and foundational tests.
2. Implement report types, API mappers, hooks, period selector, and forecast panel.
3. Validate US1 with focused tests before moving to alerts, signals, and sentiment.

### Incremental Delivery

1. Add report data primitives and tests.
2. Add forecast API integration and period selection.
3. Add anomaly and signal API integration.
4. Add sentiment empty state and explicit mock fallback.
5. Update documentation and run quality gates.
6. Run Browser visual verification.

## Notes

- Tests must fail before implementation satisfies them.
- Report components should stop importing mock data directly.
- Mock fallback is explicit through `VITE_USE_MOCK_DATA=true`.
- Real-mode API failures must produce visible panel states unless fallback is explicitly labeled.

# Tasks: Credential Flow

**Input**: Design documents from `specs/014-credential-flow/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/credential-flow.md`, `quickstart.md`

**Tests**: Frontend tests are required for add, rotate, delete, loading, error, and secret hygiene behavior. No backend tests are required because this feature does not change backend behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup

**Purpose**: Confirm the isolated worktree, baseline gates, and existing credential API boundaries.

- [X] T001 Confirm worktree branch and path with `git status --short --branch` in `D:\Y3S2\[SE4AI]_TradingClaw\.worktrees\tier2-credential-flow`
- [X] T002 Confirm baseline frontend build with `npm run build` in `src/web`
- [X] T003 Confirm baseline frontend tests with `npm test -- --passWithNoTests` in `src/web`
- [X] T004 [P] Verify existing credential API helpers in `src/web/src/features/settings/credentials-api.ts`
- [X] T005 [P] Verify existing credential UI and tests in `src/web/src/features/settings/components/credentials-settings-tab.tsx` and `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`

## Phase 2: Foundational

**Purpose**: Add shared test expectations and toast capabilities before user-story implementation.

- [X] T006 [P] Add failing toast tests for credential add success and add failure wording in `src/web/src/features/settings/credential-toasts.test.ts`
- [X] T007 [P] Add failing AddCredentialDialog tests for exchange selection, required fields, password secret input, submit payload, loading state, and close clearing in `src/web/src/features/settings/components/add-credential-dialog.test.tsx`
- [X] T008 [P] Add failing Settings tab add-flow integration test in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`
- [X] T009 [P] Add failing credential card expectation for edit label, exchange name, optional label, masked value, and created or updated dates in `src/web/src/features/settings/components/credential-management.test.tsx`
- [X] T010 Implement credential add toast events and operation-specific failure wording in `src/web/src/components/shared/toast-events.tsx`

## Phase 3: User Story 1 - Add a Credential (Priority: P1) MVP

**Goal**: Users can add Binance or Binance Testnet credentials from Settings > Credentials.

**Independent Test**: The AddCredentialDialog and Settings tab add-flow tests pass without relying on backend changes.

### Tests for User Story 1

- [X] T011 [US1] Verify AddCredentialDialog tests fail for missing component behavior in `src/web/src/features/settings/components/add-credential-dialog.test.tsx`
- [X] T012 [US1] Verify Settings tab add-flow test fails for current unavailable-toast behavior in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`

### Implementation for User Story 1

- [X] T013 [US1] Create AddCredentialDialog component in `src/web/src/features/settings/components/add-credential-dialog.tsx`
- [X] T014 [US1] Update useRotateCredential to support add versus rotate toast behavior in `src/web/src/features/settings/use-credentials.ts`
- [X] T015 [US1] Wire AddCredentialDialog into CredentialsSettingsTab and remove unavailable add placeholder in `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- [X] T016 [US1] Verify focused add-flow tests pass in `src/web`

## Phase 4: User Story 2 - Review and Rotate Credentials (Priority: P2)

**Goal**: Users can review credential cards and edit or rotate credentials without exposing stored secrets.

**Independent Test**: Credential card and rotate tests pass with masked metadata and no raw secret rendering.

### Tests for User Story 2

- [X] T017 [US2] Verify credential card test fails for required edit label and date behavior in `src/web/src/features/settings/components/credential-management.test.tsx`

### Implementation for User Story 2

- [X] T018 [US2] Redesign credential card metadata, edit action label, and date rendering in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T019 [US2] Verify focused credential management and rotate tests pass in `src/web`

## Phase 5: User Story 3 - Delete Credentials Safely (Priority: P3)

**Goal**: Users can delete credentials only after explicit confirmation.

**Independent Test**: Existing and updated delete confirmation tests pass, including cancel and confirm paths.

### Tests for User Story 3

- [X] T020 [P] [US3] Confirm delete dialog tests cover cancel and confirm behavior in `src/web/src/features/settings/components/credential-confirm-dialog.test.tsx`
- [X] T021 [P] [US3] Confirm Settings tab delete integration remains covered in `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`

### Implementation for User Story 3

- [X] T022 [US3] Preserve delete confirmation exchange naming and mutation state in `src/web/src/features/settings/components/credential-management.tsx`
- [X] T023 [US3] Verify focused delete tests pass in `src/web`

## Phase 6: Documentation, Visual Verification, and Safety

**Purpose**: Complete docs, browser verification, safety audit, and final quality gates.

- [X] T024 [P] Update credential-related Appendix A/B entries only in `docs/design/ui-layout.md`
- [X] T025 [P] Audit no raw credential examples, hardcoded frontend secrets, storage writes, URL writes, or console logging in `src/web/src/features/settings`
- [X] T026 [P] Audit no backend code, database scripts, or live trading behavior changed in `src/apps`, `src/db`, and trading config files
- [X] T027 Run `npm run build` in `src/web`
- [X] T028 Run `npm test -- --passWithNoTests` in `src/web`
- [X] T029 Start dev server with `npm run dev -- --port 5173` in `src/web`
- [X] T030 Use Browser to verify `http://localhost:5173/settings` Settings > Credentials flow and capture screenshots for empty state, add dialog, credential card list, and delete confirmation
- [X] T031 Run post-implementation `speckit-analyze` equivalent and fix blocking findings in `specs/014-credential-flow`

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 has no dependencies.
- Phase 2 depends on Phase 1 and blocks user-story implementation.
- User Story 1 depends on Phase 2 and is the MVP.
- User Story 2 depends on Phase 2 and can follow User Story 1 because it shares Settings files.
- User Story 3 depends on Phase 2 and can be verified after card controls are stable.
- Phase 6 depends on all selected user stories.

### User Story Dependencies

- **US1**: Required first because it creates the add workflow and parent tab state.
- **US2**: Depends on card rendering and edit action in the same component as existing rotate/delete controls.
- **US3**: Can remain largely existing behavior but must be regression-verified after card changes.

### Parallel Opportunities

- T004 and T005 can run in parallel.
- T006 through T009 can be drafted in parallel because they touch different test files.
- T020 and T021 can run in parallel.
- T024 through T026 can run in parallel after implementation.

## Implementation Strategy

### MVP First

1. Complete setup verification.
2. Write failing tests for add dialog and Settings tab add flow.
3. Implement AddCredentialDialog and Settings tab wiring.
4. Pass focused add-flow tests.

### Incremental Delivery

1. Finish US1 add flow.
2. Update and verify US2 card and edit/rotate behavior.
3. Regression-verify US3 delete confirmation.
4. Update docs, run safety audits, run final gates, and perform Browser verification.

---

description: "Task list template for TradingClaw feature implementation"
---

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED for every backend feature. Include unit tests for service logic, validation, error handling, and safety boundaries. HTTP features also require route or contract tests that verify FastAPI OpenAPI request and response documentation. Frontend features require build or test validation plus coverage of loading and error states.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions
- Backend code paths must be under `src/apps`
- Database scripts must be under `src/db`
- Frontend application code paths must be under `src/web/src`
- Backend documentation must be under `docs/backend`
- Frontend run or integration documentation must be in the relevant README or feature quickstart

## Path Conventions

- **Backend application code**: `src/apps/`
- **FastAPI routes**: `src/apps/api/routes/`
- **Request and response models**: `src/apps/schemas/`
- **Business services**: `src/apps/services/`
- **External adapters**: `src/apps/external/`
- **Backend tests**: `src/apps/tests/`
- **Database scripts**: `src/db/`
- **Frontend application code**: `src/web/src/`
- **Frontend shared clients**: `src/web/src/lib/`
- **Frontend feature code**: `src/web/src/features/`
- **Frontend UI components**: `src/web/src/components/`
- **Backend docs**: `docs/backend/`
- **Frontend docs**: `src/web/README.md`, root `README.md`, or feature quickstart
- **Forbidden new paths**: `backend/app/`, `backend/migrations/`

<!--
  ============================================================================
  IMPORTANT: The tasks below are SAMPLE TASKS for illustration only.

  The /speckit-tasks command MUST replace these with actual tasks based on:
  - User stories from spec.md
  - Feature requirements from plan.md
  - Entities from data-model.md
  - Endpoints from contracts/
  - Constitution gates from .specify/memory/constitution.md

  DO NOT keep these sample tasks in the generated tasks.md file.
  ============================================================================
-->

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and constitution-safe structure

- [ ] T001 Confirm backend implementation paths are under `src/apps`
- [ ] T002 Confirm database scripts, if any, will be under `src/db`
- [ ] T003 [P] Confirm `LIVE_TRADING_ENABLED=false` remains the default in config and examples
- [ ] T004 [P] Confirm no raw secrets are present in planned examples, docs, demos, or collections
- [ ] T005 [P] Confirm frontend application paths, if any, are under `src/web/src`
- [ ] T006 [P] Confirm frontend API URLs, WebSocket URLs, Supabase keys, and exposed config use `VITE_*` environment variables

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete.

Examples of foundational tasks (adjust based on the plan):

- [ ] T007 [P] Define request and response models in `src/apps/schemas/[feature].py`
- [ ] T008 [P] Add unit tests for validation and safety boundaries in `src/apps/tests/test_[feature].py`
- [ ] T009 Implement service boundary in `src/apps/services/[feature].py`
- [ ] T010 Add FastAPI route skeleton in `src/apps/api/routes/[feature].py`
- [ ] T011 Add OpenAPI tags, summaries, response models, and error response documentation
- [ ] T012 Add logging that excludes raw secrets and tokens
- [ ] T013 [P] Wire frontend data access through the shared API client in `src/web/src/lib/[client].ts`
- [ ] T014 [P] Add frontend loading and error state primitives using shadcn/ui, Radix UI, and TailwindCSS components

**Checkpoint**: Foundation ready. Tests for the foundational behavior exist and fail before implementation completion.

---

## Phase 3: User Story 1 - [Title] (Priority: P1) MVP

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 1

> Write these tests before or alongside implementation and ensure they fail before the behavior is complete.

- [ ] T015 [P] [US1] Unit test for [service behavior] in `src/apps/tests/test_[feature].py`
- [ ] T016 [P] [US1] Route or contract test for [endpoint] and OpenAPI schema in `src/apps/tests/test_[feature]_routes.py`
- [ ] T017 [P] [US1] Safety test for no live trading or raw secret exposure in `src/apps/tests/test_[feature]_safety.py`

### Implementation for User Story 1

- [ ] T018 [P] [US1] Implement [schema/model] in `src/apps/schemas/[feature].py`
- [ ] T019 [US1] Implement [service behavior] in `src/apps/services/[feature].py`
- [ ] T020 [US1] Implement [endpoint/feature] in `src/apps/api/routes/[feature].py`
- [ ] T021 [US1] Add validation and structured error handling
- [ ] T022 [US1] Update OpenAPI examples and response model declarations

**Checkpoint**: User Story 1 is fully functional, testable independently, and documented in OpenAPI.

---

## Phase 4: User Story 2 - [Title] (Priority: P2)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 2

- [ ] T023 [P] [US2] Unit test for [service behavior] in `src/apps/tests/test_[feature].py`
- [ ] T024 [P] [US2] Route or contract test for [endpoint] and OpenAPI schema in `src/apps/tests/test_[feature]_routes.py`

### Implementation for User Story 2

- [ ] T025 [P] [US2] Implement [schema/model] in `src/apps/schemas/[feature].py`
- [ ] T026 [US2] Implement [service behavior] in `src/apps/services/[feature].py`
- [ ] T027 [US2] Implement [endpoint/feature] in `src/apps/api/routes/[feature].py`
- [ ] T028 [US2] Update OpenAPI examples and response model declarations

**Checkpoint**: User Stories 1 and 2 work independently.

---

## Phase 5: User Story 3 - [Title] (Priority: P3)

**Goal**: [Brief description of what this story delivers]

**Independent Test**: [How to verify this story works on its own]

### Tests for User Story 3

- [ ] T029 [P] [US3] Unit test for [service behavior] in `src/apps/tests/test_[feature].py`
- [ ] T030 [P] [US3] Route or contract test for [endpoint] and OpenAPI schema in `src/apps/tests/test_[feature]_routes.py`

### Implementation for User Story 3

- [ ] T031 [P] [US3] Implement [schema/model] in `src/apps/schemas/[feature].py`
- [ ] T032 [US3] Implement [service behavior] in `src/apps/services/[feature].py`
- [ ] T033 [US3] Implement [endpoint/feature] in `src/apps/api/routes/[feature].py`

**Checkpoint**: All requested user stories work independently.

---

[Add more user story phases as needed, following the same pattern]

---

## Phase N: Documentation, Demo, and Safety Verification

**Purpose**: Final work required by the constitution

- [ ] TXXX [P] Update backend docs in `docs/backend/`
- [ ] TXXX [P] Add or update demo or quickstart steps
- [ ] TXXX [P] Verify FastAPI OpenAPI schema includes all new request and response models
- [ ] TXXX [P] Audit for raw secrets in source, logs, docs, demos, Bruno/test collections
- [ ] TXXX [P] Audit for forbidden paths: no new `backend/app` or `backend/migrations`
- [ ] TXXX [P] Audit frontend paths: application code stays under `src/web/src`
- [ ] TXXX [P] Audit frontend config: no hardcoded Supabase keys, API URLs, WebSocket URLs, secrets, or production token logging
- [ ] TXXX [P] Audit frontend data access: all API calls go through the shared API client with loading and error states
- [ ] TXXX [P] Audit frontend UI: new UI uses shadcn/ui, Radix UI, and TailwindCSS conventions
- [ ] TXXX [P] Audit trading safety: `LIVE_TRADING_ENABLED=false` default preserved
- [ ] TXXX Run relevant unit, route, and contract tests
- [ ] TXXX Run relevant frontend build or test validation for frontend changes
- [ ] TXXX Summarize files changed, docs updated, tests added, demo added, and validation commands

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories
- **User Stories (Phase 3+)**: Depend on Foundational completion
- **Documentation, Demo, and Safety Verification**: Depends on all desired user stories

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational
- **User Story 2 (P2)**: Can start after Foundational and may integrate with US1
- **User Story 3 (P3)**: Can start after Foundational and may integrate with US1 or US2

### Within Each User Story

- Tests before or alongside implementation
- Schemas before services
- Services before routes
- Core implementation before integration
- OpenAPI and docs before story completion
- Story complete before moving to the next priority if work is sequential

### Parallel Opportunities

- Setup tasks marked [P] can run in parallel
- Foundational tests and schema work marked [P] can run in parallel
- Tests for a user story marked [P] can run in parallel
- Different user stories can be worked on in parallel if they do not edit the same files

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup.
2. Complete Foundational work.
3. Add User Story 1.
4. Stop and validate User Story 1 independently.
5. Update OpenAPI, docs, and demo for that slice.

### Incremental Delivery

1. Complete Setup and Foundational work.
2. Add User Story 1, test independently, update docs and demo.
3. Add User Story 2, test independently, update docs and demo.
4. Add User Story 3, test independently, update docs and demo.
5. Run final safety and regression checks.

---

## Notes

- [P] tasks use different files and have no dependencies.
- [Story] label maps task to a specific user story for traceability.
- Each user story must be independently completable and testable.
- Avoid vague tasks, forbidden paths, raw secret examples, and live-trading behavior outside a dedicated approved spec.
- Avoid ad hoc frontend API calls, hardcoded frontend runtime configuration, production token logging, and UI outside the established component library.

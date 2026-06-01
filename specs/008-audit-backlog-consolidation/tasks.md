# Tasks: Audit Backlog Consolidation

**Input**: Design documents from `/specs/008-audit-backlog-consolidation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/audit-artifacts.md, quickstart.md

**Tests**: No new unit tests are created for this audit-only feature. Existing backend tests and security scans are run in Phase 6 to confirm no runtime regression.

**Organization**: Tasks are grouped by setup, foundation, user story, and polish phases. User story phases are independently reviewable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel after prerequisites in the same phase are complete
- **[Story]**: Maps task to US1, US2, or US3 from `specs/008-audit-backlog-consolidation/spec.md`
- Include exact file paths in descriptions
- Backend code paths under `src/apps/` are read-only evidence for this feature
- Database scripts under `src/db/` are read-only evidence for this feature
- No new backend code, frontend code, database migration, trading logic, or secret configuration is allowed

## Phase 1: Setup

**Purpose**: Load Spec 004 tasks and active backend documentation sources before verification begins.

- [x] T001 Load all task definitions T001 through T035 from `specs/004-market-data-websocket/tasks.md`
- [x] T002 [P] Load feature 008 requirements and scope from `specs/008-audit-backlog-consolidation/spec.md`
- [x] T003 [P] Load planning decisions and current-state inventory from `specs/008-audit-backlog-consolidation/plan.md` and `specs/008-audit-backlog-consolidation/research.md`
- [x] T004 [P] Load audit record and backlog item field rules from `specs/008-audit-backlog-consolidation/data-model.md`
- [x] T005 [P] Load artifact format requirements from `specs/008-audit-backlog-consolidation/contracts/audit-artifacts.md`
- [x] T006 [P] Load active backend documentation source files under `docs/backend/`
- [x] T007 [P] Load current backend file inventory under `src/apps/` for read-only verification evidence
- [x] T008 [P] Load current database file inventory under `src/db/` for read-only verification evidence

**Checkpoint**: All audit inputs are loaded and no source files have been modified.

---

## Phase 2: Foundation

**Purpose**: Build verification criteria and evidence rules that block all user story work.

**CRITICAL**: Do not update Spec 004 checkboxes or create the backlog before this phase is complete.

- [x] T009 Define the verification criteria matrix for T001 through T035 in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T010 Define relocated-test mapping for Spec 004 root test paths in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T011 Define VNDirect supersession criteria for T007 and T009 in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T012 Define allowed outcomes `complete`, `superseded`, `unresolved`, and `contextual` in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T013 Define future-item catalog categories, priorities, effort scale, dependencies, and next-action rules in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T014 Define final validation command list in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T015 Verify planned mutable file scope excludes `src/apps/`, `src/db/`, frontend code, and secret configuration in `specs/008-audit-backlog-consolidation/audit-results.md`

**Checkpoint**: Verification criteria are complete and every later checkbox or backlog entry can be traced to a rule.

---

## Phase 3: User Story 1 - Verify Spec 004 Completion State (Priority: P1)

**Goal**: Verify Spec 004 tasks T001 through T035 against the current repository and update task checkboxes with evidence or supersession notes.

**Independent Test**: Review `specs/004-market-data-websocket/tasks.md` and `specs/008-audit-backlog-consolidation/audit-results.md` to confirm every task T001 through T035 has exactly one outcome and every checked task has evidence or a supersession note.

### Implementation for User Story 1

- [x] T016 [US1] Verify setup tasks T001 through T005 against `src/apps/core/config.py`, `src/apps/schemas/market_data.py`, `src/apps/external/__init__.py`, `src/apps/external/errors.py`, `src/apps/external/interface.py`, and `src/apps/external/registry.py`
- [x] T017 [US1] Verify Binance connector tasks T006 and T008 against `src/apps/tests/external/test_binance_client.py` and `src/apps/external/binance_client.py`
- [x] T018 [US1] Verify VNDirect tasks T007 and T009 as superseded using `src/apps/tests/api/test_market_data_routes.py`, `src/apps/tests/services/test_credentials.py`, and absence of `src/apps/external/vndirect_client.py`
- [x] T019 [US1] Verify fixture task T010 against `src/apps/tests/conftest.py`
- [x] T020 [US1] Verify market data service and route tasks T011 through T015 against `src/apps/tests/services/test_market_data_service.py`, `src/apps/tests/api/test_market_data_routes.py`, `src/apps/services/market_data_service.py`, `src/apps/api/routes/market_data.py`, and `src/apps/main.py`
- [x] T021 [US1] Verify WebSocket tasks T016 through T020 against `src/apps/tests/services/test_websocket_manager.py`, `src/apps/tests/external/test_binance_ws.py`, `src/apps/external/binance_ws.py`, `src/apps/services/websocket_manager.py`, `src/apps/api/routes/ws_market.py`, and `src/apps/main.py`
- [x] T022 [US1] Verify extensibility and dispatch edge-case tasks T021 and T022 against `src/apps/tests/services/test_market_data_service.py`
- [x] T023 [US1] Verify documentation tasks T023 through T030 and T035 against `.env.example`, `requirements.txt`, `docs/backend/api/endpoints.md`, `docs/backend/services/connectors.md`, `docs/backend/api/websocket.md`, `docs/backend/deployment/environment-variables.md`, `docs/backend/testing/testing-strategy.md`, `docs/backend/testing/demo-guide.md`, and `docs/backend/getting-started.md`
- [x] T024 [US1] Verify validation tasks T031 through T034 using command references recorded in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T025 [US1] Record a 35-row Spec 004 verification table in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T026 [US1] Update checkboxes and audit notes for T001 through T035 in `specs/004-market-data-websocket/tasks.md`
- [x] T027 [US1] Confirm no unresolved Spec 004 task lacks a missing-evidence note in `specs/004-market-data-websocket/tasks.md`

**Checkpoint**: Spec 004 task status is accurate, with T007 and T009 marked checked only through supersession notes.

---

## Phase 4: User Story 2 - Catalog Future and Deferred Work (Priority: P1)

**Goal**: Scan active backend documentation and catalog every relevant Future, Planned, Out of scope, TODO, and Deferred item.

**Independent Test**: Re-run the documentation scan and confirm every relevant match under `docs/backend/` appears in the catalog or is explicitly dismissed as context in `specs/008-audit-backlog-consolidation/audit-results.md`.

### Implementation for User Story 2

- [x] T028 [P] [US2] Scan future test-file references in `docs/backend/testing/testing-strategy.md`
- [x] T029 [P] [US2] Scan future demo references Demo 10 through Demo 14 in `docs/backend/testing/demo-guide.md`
- [x] T030 [P] [US2] Scan future order execution scope in `docs/backend/services/order-execution.md`
- [x] T031 [P] [US2] Scan future ML and model ensemble scope in `docs/backend/architecture/ml-models.md`
- [x] T032 [P] [US2] Scan future Insight Agent scope in `docs/backend/services/agents/insight-agent.md`
- [x] T033 [P] [US2] Scan future database schema items in `docs/backend/architecture/database-design.md`
- [x] T034 [P] [US2] Scan future DTO and API contract items in `docs/backend/api/data-contracts.md` and `docs/backend/api/endpoints.md`
- [x] T035 [P] [US2] Scan future agent orchestration, Monitor Agent, and Tutor Agent items in `docs/backend/services/agents/overview.md`, `docs/backend/services/agents/monitor-agent.md`, and `docs/backend/services/agents/tutor-agent.md`
- [x] T036 [P] [US2] Scan future provider key and LLM context in `docs/backend/deployment/environment-variables.md`, `docs/backend/api/llm-providers.md`, and `docs/backend/testing/testing-strategy.md`
- [x] T037 [US2] Run exhaustive scan command `rg -n "Future|Planned|Out of scope|out of scope|TODO|Deferred|planned|future" docs/backend` and capture every match in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T038 [US2] Assign P1 through P4 priority, S through XL effort, dependencies, and next action for each cataloged item in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T039 [US2] Record dismissed context-only future references with rationale in `specs/008-audit-backlog-consolidation/audit-results.md`

**Checkpoint**: Future catalog coverage is complete for active `docs/backend/` sources.

---

## Phase 5: User Story 3 - Produce Consolidated Backlog (Priority: P2)

**Goal**: Create the consolidated backlog at `specs/backlog-audit.md` with completed spec summaries, Spec 004 verification results, future catalog, and recommended next feature specs.

**Independent Test**: Review `specs/backlog-audit.md` and confirm it contains summaries for specs 003 through 007, a Spec 004 verification summary, all future items, and prioritized recommendations.

### Implementation for User Story 3

- [x] T040 [US3] Summarize completed Spec 003 from `specs/003-backend-foundation/plan.md` and related artifacts into `specs/backlog-audit.md`
- [x] T041 [US3] Summarize completed Spec 004 from `specs/004-market-data-websocket/plan.md`, `specs/004-market-data-websocket/tasks.md`, and audit findings into `specs/backlog-audit.md`
- [x] T042 [US3] Summarize completed Spec 005 from `specs/005-bot-engine-agents/plan.md` and related artifacts into `specs/backlog-audit.md`
- [x] T043 [US3] Summarize completed Spec 006 from `specs/006-binance-sandbox-migration/plan.md` and related artifacts into `specs/backlog-audit.md`
- [x] T044 [US3] Summarize completed Spec 007 from `specs/007-vndirect-retirement-bot-engine-completion/plan.md` and related artifacts into `specs/backlog-audit.md`
- [x] T045 [US3] Add Spec 004 completed, superseded, and unresolved verification summary from `specs/008-audit-backlog-consolidation/audit-results.md` into `specs/backlog-audit.md`
- [x] T046 [US3] Add future item catalog from `specs/008-audit-backlog-consolidation/audit-results.md` into `specs/backlog-audit.md`
- [x] T047 [US3] Add recommended next feature specs with priority, dependencies, covered item ids, and rationale into `specs/backlog-audit.md`
- [x] T048 [US3] Add deferred or context-only item rationale into `specs/backlog-audit.md`
- [x] T049 [US3] Add validation summary placeholder and audit command list into `specs/backlog-audit.md`
- [x] T050 [US3] Add a backlog audit section and link to `specs/backlog-audit.md` in `docs/backend/README.md`

**Checkpoint**: Consolidated backlog is complete and usable as the next-spec planning source.

---

## Phase 6: Polish

**Purpose**: Run final validation, backend regression, and security scans without changing runtime code.

- [x] T051 Run full backend regression command `python -m pytest src/apps/tests/ -v` and record result in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T052 Run security test command `python -m pytest src/apps/tests/security/test_secret_hygiene.py -v` and record result in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T053 Run documentation future scan command against `docs/backend/` and record coverage result in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T054 Run VNDirect retirement scan command against `src/apps/`, `.env.example`, and `docs/backend/` and record allowed references in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T055 Run `rg -n "LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend` and record default-safety evidence in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T056 Run `git diff --name-only` and confirm changed scope in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T057 Run `git diff --check` and record whitespace validation in `specs/008-audit-backlog-consolidation/audit-results.md`
- [x] T058 Update final validation summary in `specs/backlog-audit.md`
- [x] T059 Summarize files changed, docs updated, tests added, demo or quickstart added, validation commands, and written justification for no runtime code, database migrations, OpenAPI changes, new tests, or runnable backend demo code in `specs/008-audit-backlog-consolidation/audit-results.md`

**Checkpoint**: Backend is green, security scan is complete, and audit artifacts explain all changed files.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup**: No dependencies
- **Phase 2 Foundation**: Depends on Setup completion and blocks all user stories
- **Phase 3 US1**: Depends on Foundation and can complete independently
- **Phase 4 US2**: Depends on Foundation and can run after or alongside US1, except final integration tasks depend on scan results
- **Phase 5 US3**: Depends on US1 and US2
- **Phase 6 Polish**: Depends on US1, US2, and US3

### User Story Dependencies

- **US1 Verify Spec 004 Completion State**: Required for backlog accuracy
- **US2 Catalog Future and Deferred Work**: Required for backlog accuracy
- **US3 Produce Consolidated Backlog**: Depends on US1 verification and US2 catalog

### Parallel Opportunities

- Setup loading tasks T002 through T008 can run in parallel after T001 starts
- Future scans T028 through T036 can run in parallel; T037 must run before T038 and T039
- Spec summaries T040 through T044 run sequentially because they write to `specs/backlog-audit.md`
- Validation tasks T051 through T055 can run independently, but final summaries T058 and T059 depend on their results

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 Setup.
2. Complete Phase 2 Foundation.
3. Complete Phase 3 US1 to correct Spec 004 task state.
4. Stop and verify all 35 Spec 004 tasks have outcomes.

### Incremental Delivery

1. Complete US1 and review `specs/004-market-data-websocket/tasks.md`.
2. Complete US2 and review future catalog coverage.
3. Complete US3 and review `specs/backlog-audit.md`.
4. Complete Phase 6 validation and record results.

## Notes

- This task list intentionally avoids new backend unit tests because no runtime behavior is added or changed.
- `src/apps/` and `src/db/` are verification inputs only.
- `LIVE_TRADING_ENABLED=false` must remain the default throughout validation.
- Do not copy raw secret values into `specs/008-audit-backlog-consolidation/audit-results.md` or `specs/backlog-audit.md`.

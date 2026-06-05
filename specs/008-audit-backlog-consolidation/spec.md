# Feature Specification: Audit Backlog Consolidation

**Feature Branch**: `008-audit-backlog-consolidation`

**Created**: 2026-06-01

**Status**: Draft

**Input**: User description: "Audit and consolidate all incomplete, deferred, and future-planned tasks across the TradingClaw project. This feature covers Spec 004 Task Verification, Future Items Catalog, and Consolidated Backlog. Actors: Project maintainer, development team. Constraints: audit-only feature; no new backend or frontend code; only tasks.md checkbox updates, documentation verification, and backlog artifact creation. Backend code lives under src/apps/, database under src/db/. No secrets or trading logic changes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Verify Spec 004 Completion State (Priority: P1)

As a project maintainer, I need every task in the Market Data and WebSocket task list to reflect the current repository state so that the project backlog is not blocked by stale unchecked work.

**Why this priority**: Spec 004 still presents 35 unchecked tasks even though later specs appear to have implemented or superseded the work. The false incomplete state obscures actual remaining scope.

**Independent Test**: Review the Spec 004 task list and the resulting audit notes. Confirm that every task from T001 through T035 has a verification outcome, that completed or superseded tasks are marked checked, and that any unchecked task has explicit evidence explaining why it remains incomplete. This story has no HTTP behavior and therefore requires no OpenAPI verification.

**Acceptance Scenarios**:

1. **Given** a Spec 004 task whose target files exist and contain the expected behavior or documentation, **When** the audit records its verification result, **Then** the task is marked checked and the evidence is traceable to current repository files.
2. **Given** Spec 004 VNDirect tasks T007 and T009, **When** the audit compares them against the VNDirect retirement completed in Spec 007, **Then** the tasks are marked checked with a supersession note instead of requiring retired connector code.
3. **Given** a Spec 004 task whose target file or expected output cannot be verified, **When** the audit records the result, **Then** the task remains unchecked and includes the missing evidence or discrepancy.

---

### User Story 2 - Catalog Future and Deferred Work (Priority: P1)

As a development team member, I need all future, planned, deferred, TODO, and out-of-scope backend documentation items cataloged in one place so that future work can be prioritized without repeatedly rediscovering the same notes.

**Why this priority**: Future work is currently distributed across backend documentation, including known test, demo, order execution, ML model, and Insight Agent references. Without a catalog, dependencies and priority are implicit.

**Independent Test**: Run a documentation review over active backend documentation only. Confirm that all matching items under `docs/backend/` are represented in the catalog with source location, priority, effort estimate, dependencies, and recommended backlog grouping. Legacy backend documentation is excluded unless explicitly cited as historical context.

**Acceptance Scenarios**:

1. **Given** backend documentation text containing "Future", "Planned", "Out of scope", "TODO", or "Deferred", **When** the audit catalog is produced, **Then** each relevant item is included or explicitly dismissed with a reason.
2. **Given** known future items such as future test files, Demo 10 through Demo 14, order execution, ML models, and the Insight Agent, **When** the audit catalog is reviewed, **Then** each known item appears with priority, effort, and dependencies.
3. **Given** a future item that depends on safety, credentials, database persistence, LLM providers, or live trading controls, **When** the catalog assigns dependencies, **Then** those dependencies are stated before the item is recommended for implementation.

---

### User Story 3 - Produce Consolidated Backlog (Priority: P2)

As a project maintainer, I need a consolidated backlog that summarizes completed specs, Spec 004 verification results, and future work so that the next feature specs can be created in a rational order.

**Why this priority**: The project has completed specs 003 through 007 and accumulated future scope. A prioritized backlog turns the audit into an actionable planning artifact.

**Independent Test**: Review the backlog artifact and confirm it contains summaries for specs 003 through 007, a Spec 004 verification summary, all cataloged future items, and recommended next feature specs. Confirm that recommendations are ordered by priority and dependencies, and that no backend or frontend implementation files are changed.

**Acceptance Scenarios**:

1. **Given** the completed feature specs 003 through 007, **When** the backlog artifact summarizes them, **Then** each summary identifies delivered scope, current status, and any remaining follow-on work.
2. **Given** the Spec 004 verification results, **When** the backlog artifact is produced, **Then** it separates completed, superseded, and unresolved tasks.
3. **Given** the future items catalog, **When** recommended next specs are proposed, **Then** each recommendation includes priority, rationale, dependencies, and expected audit source items covered.

### Edge Cases

- If later specs implemented a task with renamed files or relocated tests, the audit must record the current equivalent path and mark the task complete only when the expected behavior is still present.
- If a task was intentionally removed by a later feature, the audit must use a supersession note rather than recreating retired behavior.
- If documentation uses future-facing language for context rather than actual backlog work, the catalog must identify it as contextual and avoid inflating the backlog.
- If active docs disagree with current code or later specs, the audit must record the discrepancy rather than changing backend behavior.
- If a catalog item implies live trading, credential decryption, or secret handling, the backlog must preserve the safety boundary and list required guards before implementation.
- If scanning finds potential secret values, the audit must stop short of copying those values into documentation and record only redacted evidence.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The audit MUST evaluate every Spec 004 task from T001 through T035 exactly once.
- **FR-002**: The audit MUST mark a Spec 004 task checked only when current repository evidence verifies the expected output, or when the task is explicitly superseded by a later accepted spec.
- **FR-003**: The audit MUST mark Spec 004 VNDirect tasks T007 and T009 checked with a supersession note when the current repository has retired active VNDirect connector behavior under Spec 007.
- **FR-004**: The audit MUST leave unverifiable Spec 004 tasks unchecked and document the missing file, missing behavior, or conflicting evidence.
- **FR-005**: The audit MUST scan active files under `docs/backend/` for "Future", "Planned", "Out of scope", "TODO", and "Deferred" references.
- **FR-006**: The audit MUST exclude `docs/backend-legacy/` from source-of-truth scanning unless a backlog item explicitly requires historical context.
- **FR-007**: The future items catalog MUST include the known future test files in the testing strategy, Demo 10 through Demo 14, the order execution service document, the ML models architecture document, and the Insight Agent service document when those items are present in active docs.
- **FR-008**: Every catalog item MUST include a source reference, short description, priority from P1 through P4, effort estimate from S through XL, dependencies, and recommended next action.
- **FR-009**: Priority assignments MUST separate safety and correctness blockers from optional enhancements and speculative research.
- **FR-010**: Effort estimates MUST be comparable across backlog items and use S, M, L, and XL consistently.
- **FR-011**: Dependencies MUST identify prerequisite specs, documentation decisions, safety controls, database persistence, credential handling, external provider access, or user-facing contracts where relevant.
- **FR-012**: The consolidated backlog MUST summarize completed specs 003 through 007, including delivered scope and any follow-on work relevant to future specs.
- **FR-013**: The consolidated backlog MUST summarize Spec 004 verification as completed, superseded, or unresolved work.
- **FR-014**: The consolidated backlog MUST recommend the next feature specs to create, ordered by priority and dependency readiness.
- **FR-015**: The audit MUST NOT create or modify backend application code, frontend code, database migrations, trading logic, exchange credentials, or secret configuration.
- **FR-016**: The audit MUST preserve the default live-trading safety posture; `LIVE_TRADING_ENABLED=false` remains the expected default and no live execution path is added.
- **FR-017**: The audit MUST NOT expose raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, provider keys, prompts, completions, or signed exchange payloads in any audit artifact.
- **FR-018**: The audit MUST update only the Spec 004 task checklist, documentation verification notes, backlog artifacts, and a `docs/backend/README.md` pointer to the consolidated backlog needed to complete the audit.
- **FR-019**: The audit MUST include a validation summary listing files changed, docs updated, tests added or intentionally not added, demo or review procedure added, and commands used for validation.
- **FR-020**: Because this is an audit-only feature with no runtime behavior change, the feature MUST justify why no new backend unit tests, database migrations, OpenAPI changes, or runnable backend demo code are required.

### Key Entities

- **Spec Task Verification Record**: One task-level outcome for a Spec 004 task, including task id, original target, current evidence, status, and supersession note when applicable.
- **Future Item**: A future, planned, deferred, TODO, or out-of-scope item discovered under active backend docs, including source, priority, effort, dependencies, and next action.
- **Completed Spec Summary**: A concise summary for specs 003 through 007, including delivered scope and remaining follow-on work.
- **Backlog Recommendation**: A proposed next feature spec with priority, rationale, dependencies, covered future items, and expected outcome.
- **Audit Artifact**: A documentation deliverable that consolidates verification results, future catalog entries, and backlog recommendations.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 35 Spec 004 tasks have a documented verification outcome, and every checked task has evidence or a supersession note.
- **SC-002**: 100% of relevant active `docs/backend/` matches for "Future", "Planned", "Out of scope", "TODO", and "Deferred" are cataloged or explicitly dismissed as non-backlog context.
- **SC-003**: 100% of cataloged future items include priority, effort estimate, dependencies, source reference, and recommended next action.
- **SC-004**: The consolidated backlog includes completed-spec summaries for specs 003, 004, 005, 006, and 007.
- **SC-005**: The backlog recommends at least three next feature specs unless the audit finds fewer than three viable future work groups.
- **SC-006**: A maintainer can determine the next highest-priority feature spec from the backlog in under 15 minutes without reopening scattered source documents.
- **SC-007**: Final validation shows no changes under `src/apps/`, `src/db/`, frontend application code, secret files, or trading execution logic.
- **SC-008**: Final audit documentation includes the commands or checks used for task verification, documentation scanning, secret-safety review, and changed-file review.

## Assumptions

- The audit is performed against the current repository state at execution time.
- Specs 003 through 007 are treated as the completed recent feature sequence unless the audit finds evidence that a spec is incomplete.
- VNDirect connector implementation tasks from Spec 004 can be treated as superseded when current active code and documentation reflect Spec 007 retirement.
- Active backend documentation under `docs/backend/` is the source of truth; `docs/backend-legacy/` is historical reference only.
- No backend unit tests are added because the feature changes audit documentation and task state only; existing tests may still be run as validation where relevant.
- No database changes are required.
- No live trading behavior, exchange credential behavior, or secret handling behavior is changed.

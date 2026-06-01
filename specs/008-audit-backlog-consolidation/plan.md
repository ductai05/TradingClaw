# Implementation Plan: Audit Backlog Consolidation

**Branch**: `008-audit-backlog-consolidation` | **Date**: 2026-06-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-audit-backlog-consolidation/spec.md`

**Note**: This is a docs and audit feature. It verifies existing repository state, updates task status, and creates backlog documentation. It does not implement backend runtime behavior.

## Summary

Audit and consolidate stale work tracking across TradingClaw by verifying all Spec 004 Market Data and WebSocket tasks against the current codebase, cataloging future and deferred backend documentation items, and producing a prioritized backlog document. The technical approach is evidence-first: every checkbox update and backlog entry must cite current files, current documentation, or a supersession decision from later specs. The implementation is limited to task-list updates, audit artifacts, and backend documentation artifacts.

## Technical Context

**Language/Version**: N/A for runtime implementation. Verification commands run in the existing repository using PowerShell, `rg`, git, and existing Python test commands where needed.

**Primary Dependencies**: Existing repository files, Spec Kit artifacts, `rg`, git, PowerShell, and optional existing pytest commands for validation. No new packages.

**Storage**: Markdown artifacts only. No database changes.

**Testing**: Audit verification commands, static file scans, changed-file review, optional existing pytest commands for behavior checks. No new unit tests because no runtime behavior changes.

**Target Platform**: Local development repository and maintainer review workflow.

**Project Type**: Backend documentation and audit feature.

**Performance Goals**:

- Complete static file existence and future-item scans in under 5 minutes on a normal local checkout.
- Let a maintainer review the consolidated backlog and identify the next highest-priority spec in under 15 minutes.
- Keep the audit artifact compact enough to review without reopening every source document for routine planning.

**Constraints**:

- Audit-only feature. Do not create or modify backend runtime code, frontend code, database migrations, trading logic, credentials, or secret configuration.
- Backend path discipline still applies: active backend code remains under `src/apps`; database SQL remains under `src/db`.
- Active backend docs under `docs/backend/` are source of truth. `docs/backend-legacy/` is historical only.
- Spec 004 tasks must be verified against current files and behavior, not against assumptions from older plans.
- VNDirect tasks T007 and T009 are eligible for supersession notes because Spec 007 retired active VNDirect connector behavior.
- Do not copy raw secrets, tokens, credentials, prompts, completions, or signed payloads into audit artifacts.

**Scale/Scope**:

- 35 Spec 004 tasks, T001 through T035.
- Active `docs/backend/` tree only for future-item scanning.
- Completed spec summaries for specs 003 through 007.
- One consolidated backlog artifact at `specs/backlog-audit.md`.
- One backend documentation pointer in `docs/backend/README.md`.

**Trading Safety**: No trading behavior is changed. `LIVE_TRADING_ENABLED=false` remains the expected default. Future live-trading backlog items must stay blocked behind a separate spec, guard chain, tests, and demo.

**Secret Handling**: Audit artifacts must reference only file paths, redacted findings, and command names. They must not include raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, provider keys, prompts, completions, or signed exchange payloads.

**FastAPI/OpenAPI Contract**: N/A. This feature adds no HTTP endpoints and changes no request or response models. Existing OpenAPI assertions may be run only as validation evidence if needed.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | No backend code changes are planned. Verification only reads `src/apps`. |
| Database scripts under `src/db` | N/A | No SQL or migration changes are planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Feature does not change config or execution behavior. Audit must verify the default remains documented. |
| No raw secrets exposed | PASS | Plan requires redacted evidence only and no secret-bearing output in artifacts. |
| Unit tests planned | PASS | No new tests are appropriate for docs-only work; validation uses static scans and optional existing pytest commands. |
| FastAPI OpenAPI docs planned | N/A | No HTTP surface changes. Existing OpenAPI checks may be cited only as verification evidence. |
| Backend docs update planned | PASS | Consolidated backlog artifact is created at `specs/backlog-audit.md` from active `docs/backend/` sources, with a pointer added to `docs/backend/README.md`. |
| Demo or minimal runnable example planned | PASS | Feature quickstart documents the audit and review procedure. |

## Phase 0 Research

Phase 0 researches the current state of every file referenced by Spec 004 tasks before any checkbox is changed.

Research outputs:

- `research.md` with decisions, rationale, alternatives, and current-state inventory.
- File existence matrix for exact Spec 004 paths and known relocated equivalents.
- Supersession policy for VNDirect tasks.
- Documentation scan policy for future, planned, out-of-scope, TODO, and deferred items.

Required research commands include:

```powershell
rg --files src/apps
rg --files docs/backend
rg -n "Future|Planned|Out of scope|out of scope|TODO|Deferred|planned|future" docs/backend
rg -n "VNDIRECT|vndirect|VNDirectClient|provider_retired|retired provider" src/apps .env.example docs/backend
rg -n "BINANCE_BASE_URL|BINANCE_WS_URL|WS_PING_INTERVAL|WS_RECONNECT_DELAY|WS_POLLING_FALLBACK_TIMEOUT|LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend/deployment/environment-variables.md
```

Current research findings already established during planning:

- Most Spec 004 implementation targets exist under `src/apps`.
- Original root-level test targets such as `src/apps/tests/test_market_data_routes.py` are absent because tests are now organized under `src/apps/tests/api`, `src/apps/tests/services`, and `src/apps/tests/external`.
- `src/apps/external/vndirect_client.py` and `src/apps/tests/test_vndirect_client.py` are absent, consistent with Spec 007 retirement. Active VNDirect references in `src/apps` are limited to negative rejection tests.
- `docs/backend/services/connectors.md`, `docs/backend/api/websocket.md`, endpoint docs, environment docs, testing strategy, demo guide, and getting-started docs all exist.
- Active backend docs contain many future/planned references beyond the known items, including database design, data contracts, agent overview, monitor and tutor future scopes, and LLM provider notes. The catalog must begin from an exhaustive `rg` scan and include or explicitly dismiss each relevant match.

## Phase 1 Design

Phase 1 designs the verification checklist and backlog catalog format before implementation tasks are generated.

Design outputs:

- `data-model.md` defining audit records, catalog items, completed spec summaries, backlog recommendations, and validation summaries.
- `contracts/audit-artifacts.md` defining the required Markdown structure for `specs/008-audit-backlog-consolidation/audit-results.md`, `specs/backlog-audit.md`, the `docs/backend/README.md` pointer, and Spec 004 task-list updates.
- `quickstart.md` with maintainer commands for running the audit procedure and validating changed-file scope.
- Updated `AGENTS.md` Speckit plan reference to this plan.

The verification checklist format must include:

| Field | Purpose |
| --- | --- |
| Task ID | Spec 004 task id T001 through T035 |
| Original target | Target path or command from Spec 004 |
| Current evidence | Existing file, relocated equivalent, test, doc, or command output |
| Outcome | Complete, superseded, unresolved, or contextual |
| Notes | Short explanation with no secrets |

The backlog catalog format must include:

| Field | Purpose |
| --- | --- |
| Item ID | Stable audit id such as `FUT-001` |
| Source | File path and heading or line reference |
| Description | Concise future item summary |
| Priority | P1 through P4 |
| Effort | S, M, L, or XL |
| Dependencies | Required safety, docs, schema, credential, provider, or spec prerequisites |
| Recommended next action | Create feature spec, defer, merge with another item, or dismiss as context |

## Project Structure

### Documentation (this feature)

```text
specs/008-audit-backlog-consolidation/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- audit-artifacts.md
|-- audit-results.md             # Phase 2 implementation output
`-- tasks.md                     # Phase 2 output from /speckit-tasks
```

### Audit Targets (repository root)

```text
specs/004-market-data-websocket/
`-- tasks.md                     # Checkbox and supersession-note updates only

specs/
`-- backlog-audit.md             # Consolidated future catalog and recommended next specs

docs/backend/
`-- README.md                    # Pointer to specs/backlog-audit.md

src/apps/                        # Read-only verification source
src/db/                          # Read-only verification source
```

**Structure Decision**: Runtime source and database files are read-only audit evidence. The only planned mutable targets are Spec 004 task status, feature 008 planning/audit artifacts, the consolidated backlog document at `specs/backlog-audit.md`, and a pointer from `docs/backend/README.md`.

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | Design keeps `src/apps` read-only. |
| Database scripts under `src/db` | N/A | No database files are added or modified. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Design includes verification but no config mutation. |
| No raw secrets exposed | PASS | Artifact contracts require redacted evidence only. |
| Unit tests planned | PASS | No new tests; static verification and optional existing tests are sufficient for docs-only scope. |
| FastAPI OpenAPI docs planned | N/A | No HTTP contract changes. |
| Backend docs update planned | PASS | `specs/backlog-audit.md` is the planned backlog artifact built from active backend docs, and `docs/backend/README.md` links to it. |
| Demo or minimal runnable example planned | PASS | `quickstart.md` documents the runnable audit procedure. |

## Complexity Tracking

No constitution violations are present.

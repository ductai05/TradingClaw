# Audit Artifact Contracts

This feature has no HTTP API, CLI, database, or runtime contract. The contract is the structure of the audit artifacts that maintainers will review.

## Contract: Spec 004 Task Updates

**File**: `specs/004-market-data-websocket/tasks.md`

### Required Behavior

- Every task from T001 through T035 must be evaluated exactly once.
- A task can be changed from `[ ]` to `[x]` only when the audit has current evidence or a valid supersession decision.
- T007 and T009 must include a supersession note when marked complete.
- Any task left `[ ]` must include a note explaining missing evidence or conflicting evidence.
- Notes must be brief and secret-safe.

### Supersession Note Format

```markdown
  - **Audit note**: Superseded by Spec 007 VNDirect retirement. Active VNDirect connector code remains removed; current active behavior is provider rejection.
```

### Verification Note Format

```markdown
  - **Audit note**: Verified in `<path>` and `<path>`; current equivalent test path is `<relocated-path>`.
```

## Contract: Detailed Audit Results

**File**: `specs/008-audit-backlog-consolidation/audit-results.md`

### Required Sections

```markdown
# Audit Results: Audit Backlog Consolidation

## Spec 004 Verification Summary

## Spec 004 Task Verification

| Task | Outcome | Checkbox | Evidence | Notes |
| --- | --- | --- | --- | --- |

## Future Item Scan Summary

## Future Item Catalog

| ID | Source | Priority | Effort | Dependencies | Recommended Action |
| --- | --- | --- | --- | --- | --- |

## Completed Spec Summaries

## Validation Summary
```

### Required Rules

- The task table must contain 35 task rows.
- The future catalog must include all known future items from the spec when present.
- The validation summary must list commands used.
- No raw secrets or token values may appear.

## Contract: Consolidated Backlog Audit

**File**: `specs/backlog-audit.md`

### Required Sections

```markdown
# TradingClaw Backlog Audit

## Scope

## Completed Specs 003-007

## Spec 004 Verification Results

## Future Item Catalog

## Recommended Next Feature Specs

## Deferred Or Context-Only Items

## Validation
```

### Future Item Table

```markdown
| ID | Source | Item | Priority | Effort | Dependencies | Next Action |
| --- | --- | --- | --- | --- | --- | --- |
```

### Recommendation Table

```markdown
| Rank | Proposed Spec | Priority | Covers | Dependencies | Rationale |
| --- | --- | --- | --- | --- | --- |
```

### Required Rules

- The backlog must be self-contained enough for a maintainer to choose the next spec without reopening all source docs.
- Completed specs 003 through 007 must be summarized.
- Future item priorities and effort estimates must use the model in `data-model.md`.
- Items that imply live trading must preserve the safety boundary and list required guard dependencies.
- Items dismissed as context must include a reason.

## Contract: Validation Commands

The final implementation must record equivalent commands for:

```powershell
rg -n "Future|Planned|Out of scope|out of scope|TODO|Deferred|planned|future" docs/backend
rg -n "VNDIRECT|vndirect|VNDirectClient|provider_retired|retired provider" src/apps .env.example docs/backend
rg -n "LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend
git diff --name-only
git diff --check
```

Existing pytest commands can be added when task verification depends on behavior rather than file or documentation existence.

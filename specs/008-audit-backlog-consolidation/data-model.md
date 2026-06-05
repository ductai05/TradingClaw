# Data Model: Audit Backlog Consolidation

This feature uses Markdown records only. No runtime models, database tables, or API contracts are added.

## Entity: Spec Task Verification Record

Represents one verification outcome for one Spec 004 task.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `task_id` | string | Yes | Must be one of `T001` through `T035`. |
| `task_title` | string | Yes | Original task title from Spec 004. |
| `original_target` | string | Yes | Original path, command, or documentation target from Spec 004. |
| `current_evidence` | list | Yes | Current file paths, relocated equivalents, command outputs, or docs references. |
| `outcome` | enum | Yes | `complete`, `superseded`, `unresolved`, or `contextual`. |
| `checkbox_state` | enum | Yes | `checked` or `unchecked`. Must match the outcome rule. |
| `superseded_by` | string | No | Required when outcome is `superseded`. Example: `Spec 007 VNDirect retirement`. |
| `notes` | string | Yes | Concise evidence summary with no raw secrets. |

### Validation Rules

- Exactly 35 records must exist.
- Each task id must appear once.
- `complete` and `superseded` outcomes map to `checked`.
- `unresolved` maps to `unchecked`.
- `contextual` can be checked only when the task target is a validation command or documentation context and the audit explains why no runtime artifact exists.
- T007 and T009 can be `superseded` only if the audit confirms active VNDirect connector code remains retired and active tests prove rejection behavior.

## Entity: Source Evidence

Represents a file, command, or documentation reference used to support an audit decision.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `kind` | enum | Yes | `file`, `relocated_file`, `command`, `test`, `doc`, or `supersession`. |
| `reference` | string | Yes | Repository-relative path, command, or spec reference. |
| `summary` | string | Yes | What the evidence proves. |
| `secret_safe` | boolean | Yes | Must be true before inclusion in an artifact. |

### Validation Rules

- Evidence must not include raw secret values or tokens.
- File references use repository-relative paths.
- Commands must be reproducible from the repository root.

## Entity: Future Item

Represents one future, planned, deferred, TODO, or out-of-scope item from active backend docs.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `item_id` | string | Yes | Stable id such as `FUT-001`. |
| `source` | string | Yes | Repository-relative path plus heading or line reference. |
| `category` | enum | Yes | `tests`, `demo`, `execution`, `ml`, `agent`, `database`, `api-contract`, `security`, `docs`, or `context`. |
| `description` | string | Yes | One concise backlog item. |
| `priority` | enum | Yes | `P1`, `P2`, `P3`, or `P4`. |
| `effort` | enum | Yes | `S`, `M`, `L`, or `XL`. |
| `dependencies` | list | Yes | Can be `none`, but must be explicit. |
| `recommended_action` | enum | Yes | `create-spec`, `merge-into-spec`, `defer`, or `dismiss-context`. |
| `rationale` | string | Yes | Why the item has this priority and action. |

### Priority Rules

- `P1`: Correctness, safety, or project-tracking blockers needed before other work can proceed.
- `P2`: High-value backend feature work with clear dependencies and likely near-term implementation value.
- `P3`: Useful but dependent on larger architecture, provider, persistence, or UX decisions.
- `P4`: Speculative, research-heavy, or context-only work with no immediate implementation path.

### Effort Rules

- `S`: Small documentation, audit, or test-only item.
- `M`: Narrow feature slice touching one domain area.
- `L`: Multi-module feature requiring docs, tests, contracts, and migration or provider integration.
- `XL`: Cross-cutting program of work with several specs or major safety review.

## Entity: Completed Spec Summary

Represents one completed recent feature spec from specs 003 through 007.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `spec_id` | string | Yes | `003`, `004`, `005`, `006`, or `007`. |
| `spec_name` | string | Yes | Directory suffix or feature name. |
| `delivered_scope` | list | Yes | Concise completed capabilities. |
| `status` | enum | Yes | `completed`, `completed-with-supersession`, or `needs-review`. |
| `follow_on_work` | list | Yes | Future or unresolved items tied to the spec. |
| `evidence` | list | Yes | Spec files, docs, or current source references. |

## Entity: Backlog Recommendation

Represents a proposed next feature spec.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `recommendation_id` | string | Yes | Stable id such as `NEXT-001`. |
| `title` | string | Yes | Proposed feature spec name. |
| `priority` | enum | Yes | `P1` through `P4`. |
| `covered_items` | list | Yes | Future item ids or audit findings addressed. |
| `dependencies` | list | Yes | Prerequisite specs, safety decisions, docs, data model, credentials, providers, or test gates. |
| `expected_outcome` | string | Yes | What the spec would deliver. |
| `rationale` | string | Yes | Why this should or should not be next. |

## Entity: Validation Summary

Represents the final verification performed before closing the feature.

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `files_changed` | list | Yes | Generated from git status or diff. |
| `docs_updated` | list | Yes | Must include the backlog artifact. |
| `tests_added` | string | Yes | Should state none for this docs-only feature. |
| `demo_added` | string | Yes | Should identify the quickstart or review procedure. |
| `commands_used` | list | Yes | Static scans, task verification, future scan, changed-file review, and optional pytest commands. |
| `no_runtime_changes_confirmed` | boolean | Yes | Must be true before completion. |

## Relationships

- One consolidated backlog contains many Future Items, Completed Spec Summaries, and Backlog Recommendations.
- One Spec Task Verification Record can reference many Source Evidence entries.
- One Future Item can be covered by zero or more Backlog Recommendations.
- One Backlog Recommendation can cover many Future Items.
- One Validation Summary closes the audit.

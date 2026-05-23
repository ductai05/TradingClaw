# Data Model: Backend Documentation Migration

**Feature**: `002-backend-docs-migration` | **Date**: 2026-05-23

## Entities

This feature operates on documentation files, not database entities. The "data model" here is the **file inventory** — every documentation file involved in the migration, its current state, target state, and relationships.

### Entity: Documentation File

| Attribute | Type | Description |
| --- | --- | --- |
| `path` | string | Relative path from project root |
| `disposition` | enum | `KEEP`, `ARCHIVE`, `MIGRATE`, `NEW`, `UPDATE` |
| `source` | string \| null | Original file path (for MIGRATE/ARCHIVE) |
| `target` | string \| null | Destination file path (for MIGRATE/ARCHIVE) |
| `content_status` | enum | `reusable`, `outdated`, `mixed`, `new` |
| `transformations` | list | Path replacements, section removals, additions |

### Entity: Path Mapping

| Attribute | Type | Description |
| --- | --- | --- |
| `old_pattern` | string | Pattern to search for (e.g., `backend/app/`) |
| `new_pattern` | string | Replacement pattern (e.g., `src/apps/`) |
| `scope` | enum | `all_files`, `specific_file` |

### Entity: Migration Log Entry

| Attribute | Type | Description |
| --- | --- | --- |
| `date` | date | When the migration was performed |
| `source_path` | string | Original file path |
| `dest_path` | string | New file path |
| `action` | enum | `COPY`, `REWRITE`, `NEW`, `UPDATE` |
| `transformations` | string | Summary of changes applied |

---

## File Inventory

### Files to Archive (COPY to `docs/backend-legacy/`)

| Current Path | Archive Path | Size |
| --- | --- | --- |
| `docs/api/backend-endpoints.md` | `docs/backend-legacy/api/backend-endpoints.md` | 10,274 B |
| `docs/api/data-contracts.md` | `docs/backend-legacy/api/data-contracts.md` | 6,500 B |
| `docs/api/llm-providers.md` | `docs/backend-legacy/api/llm-providers.md` | 9,061 B |
| `docs/architecture/overview.md` | `docs/backend-legacy/architecture/overview.md` | 6,372 B |
| `docs/architecture/database-design.md` | `docs/backend-legacy/architecture/database-design.md` | 11,635 B |
| `docs/architecture/ml-models.md` | `docs/backend-legacy/architecture/ml-models.md` | 5,447 B |
| `docs/specs/001-update-documentation/spec.md` | `docs/backend-legacy/specs/001-update-documentation/spec.md` | 14,663 B |

**Total archive**: 7 files, ~63,952 bytes

### Files to Migrate (REWRITE to `docs/backend/`)

| Source Path | Destination Path | Action |
| --- | --- | --- |
| `docs/architecture/overview.md` | `docs/backend/architecture/overview.md` | REWRITE (fix Next.js, add src/apps note) |
| `docs/architecture/database-design.md` | `docs/backend/architecture/database-design.md` | REWRITE (update all backend/ paths) |
| `docs/architecture/ml-models.md` | `docs/backend/architecture/ml-models.md` | REWRITE (add agent-to-service mapping) |
| `docs/api/backend-endpoints.md` | `docs/backend/api/endpoints.md` | REWRITE (update paths, remove PA2 section) |
| `docs/api/data-contracts.md` | `docs/backend/api/data-contracts.md` | REWRITE (remove broken class-diagram ref) |
| `docs/api/llm-providers.md` | `docs/backend/api/llm-providers.md` | REWRITE (update all backend/ paths) |

**Total migrated**: 6 files

### Files to Create (NEW in `docs/backend/`)

| Path | Category |
| --- | --- |
| `docs/backend/README.md` | Index |
| `docs/backend/getting-started.md` | Setup |
| `docs/backend/api/websocket.md` | API |
| `docs/backend/services/auth-iam.md` | Service |
| `docs/backend/services/bot-engine.md` | Service |
| `docs/backend/services/order-execution.md` | Service |
| `docs/backend/services/connectors.md` | Service |
| `docs/backend/services/agents/overview.md` | Service |
| `docs/backend/services/agents/insight-agent.md` | Service |
| `docs/backend/services/agents/monitor-agent.md` | Service |
| `docs/backend/services/agents/tutor-agent.md` | Service |
| `docs/backend/deployment/environment-variables.md` | Deployment |
| `docs/backend/deployment/deployment-guide.md` | Deployment |
| `docs/backend/testing/testing-strategy.md` | Testing |
| `docs/backend/testing/demo-guide.md` | Testing |
| `docs/backend/migration-log.md` | Audit |
| `docs/backend-legacy/README.md` | Archive |

**Total new**: 17 files

### Files to Update (MODIFY in place)

| Path | Changes |
| --- | --- |
| `docs/README.md` | Update cross-references from `backend/` to `src/apps/` and `docs/backend/` |

**Total updated**: 1 file

### Files to Keep (no changes)

| Path | Reason |
| --- | --- |
| `docs/nfr.md` | Cross-cutting, technology-agnostic |
| `docs/design/scenarios.md` | Business-level, shared |
| `docs/design/wireframes.md` | Frontend-focused, shared |
| `docs/specs/README.md` | Speckit index, shared |
| `docs/testing/.gitkeep` | Empty placeholder |

**Total unchanged**: 5 files

---

## Relationships

```
docs/backend-legacy/   ←── COPY ──→   docs/api/, docs/architecture/ (originals)
                                        ↓
docs/backend/          ←── REWRITE ──→  docs/api/, docs/architecture/ (content extracted)
                                        ↓
docs/README.md         ←── UPDATE ───→  cross-references point to docs/backend/
```

## State Transitions

```
Original docs/api/*.md  ──→  Archived in docs/backend-legacy/api/
                             (unmodified + archive header)
                         ──→  Rewritten in docs/backend/api/
                             (paths updated, outdated content removed)
                         ──→  Originals left in place (removed in follow-up PR)
```

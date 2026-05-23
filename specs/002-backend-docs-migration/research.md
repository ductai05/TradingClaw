# Research: Backend Documentation Migration

**Feature**: `002-backend-docs-migration` | **Date**: 2026-05-23

## Research Tasks

### 1. Migration file locations

**Decision**: Migrations live at `src/db/`, not `backend/migrations/`.

**Rationale**: Direct inspection of `src/db/` confirmed two SQL migration files:
- `src/db/001_backend_tables.sql` (13,055 bytes)
- `src/db/002_v1_schema.sql` (15,244 bytes)

No `backend/` directory exists at the project root.

**Alternatives considered**: None — this is a factual finding, not a design choice.

---

### 2. Backend code location

**Decision**: Backend will be implemented under `src/apps/`, which is currently empty.

**Rationale**: `src/apps/` exists as an empty directory. The user explicitly stated the backend is being rebuilt under `src/apps`.

**Alternatives considered**: None — user requirement.

---

### 3. Frontend framework identification

**Decision**: The frontend is "Vite + React 19 + TypeScript" — NOT "Next.js".

**Rationale**: `docs/architecture/overview.md` Section 2.1 explicitly states: _"Web user interface built with Vite + React 19 + TypeScript."_ The "Next.js" reference in Section 3, Data Flow item 2 is a typo/error.

**Alternatives considered**: None — correcting a factual error.

---

### 4. Broken cross-references

**Decision**: `class-diagram.md` does not exist. This reference in `data-contracts.md` must be removed.

**Rationale**: `docs/architecture/` contains only `overview.md`, `database-design.md`, and `ml-models.md`. No `class-diagram.md` file exists anywhere in the repository.

**Alternatives considered**: Creating `class-diagram.md` — rejected because it is out of scope for a documentation migration feature.

---

### 5. Constitution status

**Decision**: The constitution (`.specify/memory/constitution.md`) is an unfilled template. No project-specific gates are defined.

**Rationale**: The file contains placeholder text like `[PRINCIPLE_1_NAME]` and `[PRINCIPLE_1_DESCRIPTION]`. No actual principles, constraints, or gates have been codified.

**Alternatives considered**: Filling in the constitution as part of this feature — rejected because it is a separate governance concern.

---

### 6. Testing directory status

**Decision**: `docs/testing/` is effectively empty (contains only `.gitkeep`). No testing documentation exists to migrate.

**Rationale**: Direct inspection confirmed only a `.gitkeep` placeholder file.

**Alternatives considered**: None — factual finding.

---

### 7. Best practices for documentation migration

**Decision**: Archive-then-rewrite approach with source attribution.

**Rationale**: Industry best practices for documentation migration favor:
1. **Archive first** — never modify originals until copies are safely stored
2. **Atomic operations** — each file operation (copy, create, update) is independently verifiable
3. **Source attribution** — every migrated document tracks its origin
4. **Link-first deletion** — originals are only removed after all cross-references are updated (separate PR)
5. **Verification checks** — automated grep searches validate no old paths leak through

**Alternatives considered**:
- In-place editing of existing docs — rejected because it destroys historical reference
- Symlinks from old locations to new — rejected because it doesn't address path reference updates
- Delete old docs immediately — rejected by user constraint

---

## Summary

All unknowns are resolved. No NEEDS CLARIFICATION items remain. The migration can proceed to Phase 1 design.

# Feature Specification: Backend Documentation Migration

**Feature Branch**: `002-backend-docs-migration`

**Created**: 2026-05-23

**Status**: Draft

**Input**: User description: "Create a documentation migration specification for the backend docs. The docs/ folder currently contains old backend documentation. The backend is being rebuilt under src/apps using FastAPI, Supabase Auth/IAM, LangGraph Agent communication, Binance/VNDirect connectors, WebSocket streaming, Bot Engine, Monitor Agent, Tutor Agent, and dry-run-first Order Execution Engine. Inspect existing docs/, classify backend documents, propose new structure under docs/backend, archive old docs to docs/backend-legacy, and produce a complete migration plan."

---

## 1. Existing Backend Documentation Inventory

The following files in `docs/` contain backend-relevant content. Each is classified by its migration disposition.

### 1.1 Documents to Keep (reference value, no backend-specific rewrite needed)

| File | Reason to Keep |
| --- | --- |
| [`docs/nfr.md`](../../docs/nfr.md) | Cross-cutting NFRs (performance, security, trading safety). Referenced by both frontend and backend. Content is technology-agnostic and version-stable. Keep in place as a shared document. |
| [`docs/design/scenarios.md`](../../docs/design/scenarios.md) | SC-01 through SC-10 acceptance scenarios. These are business-level flows, not backend implementation docs. Keep in place as a shared design artifact. |
| [`docs/design/wireframes.md`](../../docs/design/wireframes.md) | Frontend-focused wireframes with API contract references. No backend-specific content to migrate. Keep in place. |
| [`docs/specs/README.md`](../../docs/specs/README.md) | Speckit feature index. Not backend-specific. Keep in place. |
| [`docs/README.md`](../../docs/README.md) | Developer workflow hub. References backend paths that will need updating (see "Documents to Update" below), but the document itself stays as the docs root index. |

### 1.2 Documents to Update (contain useful content but reference the old `backend/` path or old architecture)

| File | What Needs Updating | Reusable Content |
| --- | --- | --- |
| [`docs/README.md`](../../docs/README.md) | Section 3.1 "Backend (FastAPI)" references `backend/app/` folder structure; Section "Repository Links" references `backend/` and `backend/migrations/`. All paths must change to `src/apps/`. Step 4 "Before Opening a PR" references `backend/migrations/` and `backend/tests/`. The coding matrix references `backend/app/schemas/`. | Developer workflow process, Spec Kit chain documentation, reading-order matrices, PR quality gates — all still valid. |
| [`docs/api/backend-endpoints.md`](../../docs/api/backend-endpoints.md) | Folder structure section references `app/main.py`, `app/core/`, `app/api/routes/`, etc. — all under old `backend/` root. Endpoint table, database table definitions, environment variables, and security decisions need reconciliation with the new `src/apps` structure. | API endpoint inventory, database table schemas and RLS policies, environment variable catalog, security design decisions — all still architecturally valid. |
| [`docs/api/data-contracts.md`](../../docs/api/data-contracts.md) | Code references to `backend/app/schemas/` and backend import paths. References to class-diagram.md which may not exist. | All DTO definitions (enumerations, Pydantic models for signals, orders, portfolio, exchange, notifications, risk, psychology, backtest, market data, LLM cost) — these are the canonical type contracts. |
| [`docs/api/llm-providers.md`](../../docs/api/llm-providers.md) | File path references like `backend/app/core/llm/interface.py`, `backend/app/core/llm/rule_based.py`, `backend/app/core/llm/prompts/`. References to `backend/.env.example` and `backend/migrations/002_v1_schema.sql`. | Complete LLM provider chain specification, fallback semantics, per-attempt budgets, interface contracts, per-agent routing, semantic cache design, quota governance, error contracts, testing strategy — all architecturally valid and must be preserved. |
| [`docs/architecture/overview.md`](../../docs/architecture/overview.md) | References "Next.js" in Data Flow section (should be Vite+React). The MVC-extended description is generic enough to survive but needs a note about `src/apps` as the new backend root. | Four-layer architecture model, data flow descriptions, component separation rationale. |
| [`docs/architecture/database-design.md`](../../docs/architecture/database-design.md) | References `backend/migrations/`, `backend/app/schemas/`, `backend/tests/test_*.py`. Migration policy section assumes `backend/migrations/` path. | Complete v1 database schema, design decisions (audit_logs, assets, signals, smart_orders, balances, semantic_cache, quota_config, system_logs), RLS policies, ERD-to-code naming map, performance considerations, migration policy principles. This is the most valuable backend doc to preserve. |
| [`docs/architecture/ml-models.md`](../../docs/architecture/ml-models.md) | No direct backend path references, but agent location descriptions reference abstract module names that may need mapping to new `src/apps` services. | Complete ML model documentation (Kronos, FinBERT, Llama-3, Isolation Forest) with rationale, advantages/limitations, and ensemble interaction description. |

### 1.3 Documents to Archive (moved to `docs/backend-legacy/`)

| File | Reason to Archive |
| --- | --- |
| [`docs/specs/001-update-documentation/spec.md`](../../docs/specs/001-update-documentation/spec.md) | Prior documentation update spec. May contain outdated decisions superseded by this migration. Archive for historical reference but do not use as a source of truth. |

### 1.4 Documents Safe to Delete

**None.** Per the project constraint, no documents are deleted during this migration. All old backend docs that are superseded will be moved to `docs/backend-legacy/` rather than deleted. The `docs/testing/.gitkeep` placeholder has no content and can remain as-is.

---

## 2. Proposed New `docs/backend/` Structure

```
docs/backend/
├── README.md                        # Backend documentation index and reading order
├── getting-started.md               # Local dev setup, env vars, running the backend
├── architecture/
│   ├── overview.md                  # Updated system architecture (src/apps structure)
│   ├── database-design.md           # Migrated and updated from docs/architecture/
│   └── ml-models.md                 # Migrated from docs/architecture/
├── api/
│   ├── endpoints.md                 # Migrated and updated from docs/api/backend-endpoints.md
│   ├── data-contracts.md            # Migrated from docs/api/data-contracts.md
│   ├── llm-providers.md             # Migrated from docs/api/llm-providers.md
│   └── websocket.md                 # NEW: WebSocket streaming protocol documentation
├── services/
│   ├── auth-iam.md                  # NEW: Supabase Auth/IAM integration guide
│   ├── bot-engine.md                # NEW: Bot Engine (SmartOrderEngine) documentation
│   ├── order-execution.md           # NEW: Dry-run-first Order Execution Engine
│   ├── connectors.md                # NEW: Binance/VNDirect connector documentation
│   └── agents/
│       ├── overview.md              # NEW: LangGraph agent communication architecture
│       ├── monitor-agent.md         # NEW: Monitor Agent documentation
│       ├── tutor-agent.md           # NEW: Tutor Agent documentation
│       └── insight-agent.md         # NEW: Insight Agent (XAI) documentation
├── deployment/
│   ├── environment-variables.md     # Consolidated env var reference (extracted from multiple docs)
│   └── deployment-guide.md          # NEW: Deployment configuration and CI/CD
├── testing/
│   ├── testing-strategy.md          # NEW: Backend testing approach, coverage requirements
│   └── demo-guide.md               # NEW: How to demo each backend feature
└── migration-log.md                 # Tracks what was migrated from where, with dates
```

### Legacy archive structure

```
docs/backend-legacy/
├── README.md                        # Explains this is an archive, not active documentation
├── api/
│   ├── backend-endpoints.md         # Original copy before migration
│   ├── data-contracts.md            # Original copy before migration
│   └── llm-providers.md             # Original copy before migration
├── architecture/
│   ├── overview.md                  # Original copy before migration
│   ├── database-design.md           # Original copy before migration
│   └── ml-models.md                 # Original copy before migration
└── specs/
    └── 001-update-documentation/    # Archived prior spec
        └── spec.md
```

---

## 3. User Scenarios & Testing

### User Story 1 — Classify and Inventory Existing Backend Docs (Priority: P1)

A documentation maintainer needs to understand which existing docs are backend-related, which contain reusable information, and which are outdated, so that the migration can proceed without losing valuable content.

**Why this priority**: Without accurate classification, the migration risks destroying useful information or carrying forward outdated content that conflicts with the new architecture. This is the prerequisite for all other stories.

**Independent Test**: Can be verified by a manual review of the inventory tables in this specification against the actual `docs/` folder contents.

**Acceptance Scenarios**:

1. **Given** the `docs/` folder with its current contents, **When** a maintainer reads Section 1 of this specification, **Then** every file in `docs/` that contains backend-relevant content is listed with a clear disposition (keep / update / archive / safe-to-delete).
2. **Given** a file classified as "to update," **When** a maintainer reads its row in the inventory table, **Then** they can identify exactly which sections contain outdated path references and which sections contain reusable content.

---

### User Story 2 — Create the New Backend Documentation Structure (Priority: P1)

A backend developer joining the project needs a well-organized `docs/backend/` folder so they can find documentation for any backend feature (auth, agents, connectors, order execution, etc.) without reading the entire docs tree.

**Why this priority**: The new backend under `src/apps` has no dedicated documentation. Developers will be blocked from contributing without a clear documentation structure to follow.

**Independent Test**: Can be verified by checking that the `docs/backend/` directory tree matches the proposed structure in Section 2 and that each file has at least a title, purpose statement, and placeholder sections.

**Acceptance Scenarios**:

1. **Given** the proposed structure in Section 2, **When** the backend documentation is created, **Then** every backend feature (FastAPI, Supabase Auth/IAM, LangGraph agents, Binance/VNDirect connectors, WebSocket streaming, Bot Engine, Monitor Agent, Tutor Agent, Order Execution Engine) has a dedicated documentation file.
2. **Given** the new `docs/backend/` structure, **When** a new developer reads `docs/backend/README.md`, **Then** they can locate any backend-specific documentation within two clicks/scrolls.
3. **Given** a new backend feature being implemented under `src/apps`, **When** the developer checks the documentation, **Then** the feature documentation includes usage examples, unit test references, and a demo procedure.

---

### User Story 3 — Migrate Reusable Content from Old Docs (Priority: P2)

A documentation maintainer needs to extract still-valid content from old backend docs (environment variables, Supabase schema, auth flow, API conventions, deployment notes, known issues) and incorporate it into the new `docs/backend/` files, while leaving the originals archived.

**Why this priority**: Reusable content (especially env vars, database schema, and security decisions) took significant effort to produce and remains architecturally valid. Rewriting from scratch is wasteful and error-prone.

**Independent Test**: Can be verified by checking that every item listed in Section 4 "Reusable Information" appears in the corresponding new `docs/backend/` file, and that path references have been updated from `backend/` to `src/apps/`.

**Acceptance Scenarios**:

1. **Given** old docs containing environment variable catalogs, **When** they are migrated, **Then** `docs/backend/deployment/environment-variables.md` contains a consolidated, de-duplicated list of all backend environment variables with no hardcoded API keys or secrets.
2. **Given** old docs containing database schema documentation, **When** it is migrated, **Then** `docs/backend/architecture/database-design.md` preserves all table definitions, RLS policies, design decisions, and migration policy, with all file path references updated to `src/apps/`.
3. **Given** old docs archived in `docs/backend-legacy/`, **When** a maintainer opens any archived file, **Then** it is the unmodified original with a header noting "Archived on [DATE]. Active documentation is at docs/backend/".

---

### User Story 4 — Purge Outdated and Conflicting Information (Priority: P2)

A backend developer needs assurance that the new documentation does not carry forward information that conflicts with the new `src/apps` architecture, so they do not build against an obsolete specification.

**Why this priority**: Conflicting documentation is worse than no documentation. Developers may implement against stale contracts, creating bugs and rework.

**Independent Test**: Can be verified by searching new `docs/backend/` files for any reference listed in Section 5 "Outdated/Conflicting Information" and confirming none remain.

**Acceptance Scenarios**:

1. **Given** the new `docs/backend/` documentation, **When** a developer searches for `backend/app/`, **Then** zero matches are found (all paths reference `src/apps/`).
2. **Given** the new documentation, **When** it references the frontend framework, **Then** it consistently says "Vite + React" and never "Next.js".
3. **Given** order execution documentation, **When** a developer reads it, **Then** it clearly states that live trading is disabled by default (`LIVE_TRADING_ENABLED=false`) and explains the full guard chain required to enable it.

---

### User Story 5 — Validate Documentation Completeness for Every Backend Feature (Priority: P3)

A project lead needs to verify that every backend feature implemented under `src/apps` has corresponding documentation, unit tests, and a demo procedure, in accordance with the project's "every feature must include docs, unit tests, and a demo" constraint.

**Why this priority**: This is a governance check that ensures ongoing compliance. It can be verified after the initial migration is complete.

**Independent Test**: Can be verified by cross-referencing `src/apps/` module list against `docs/backend/` file list and confirming 1:1 coverage.

**Acceptance Scenarios**:

1. **Given** a backend feature module under `src/apps/`, **When** a project lead checks `docs/backend/`, **Then** there exists a documentation file that covers the feature's purpose, API surface, configuration, unit test locations, and demo steps.
2. **Given** the acceptance criteria checklist, **When** a PR introduces a new backend feature, **Then** the PR includes a corresponding documentation update under `docs/backend/`.

---

### Edge Cases

- What happens when a document contains both frontend and backend content (e.g., `docs/README.md`, `docs/architecture/overview.md`)? → The shared document stays in its original location. Backend-specific sections are extracted into `docs/backend/` and the shared doc links to the new backend doc rather than duplicating content.
- What happens when archived docs are accidentally referenced in new code? → The `docs/backend-legacy/README.md` clearly states these are archived. CI linting should flag references to `docs/backend-legacy/` in source code.
- How does the migration handle the `docs/api/` folder which currently mixes backend-only docs? → The entire `docs/api/` folder content is backend-specific and gets migrated into `docs/backend/api/`. The original `docs/api/` files are copied to `docs/backend-legacy/api/` and the originals are left in place until all cross-references from other docs are updated, then removed in a follow-up PR.
- What if a backend feature exists in `src/apps/` but has no corresponding old documentation? → A new documentation file is created from scratch under `docs/backend/services/` using the standard template (purpose, API surface, configuration, testing, demo).

---

## 4. Reusable Information (must be preserved during migration)

### 4.1 Environment Variables

Source: [`docs/api/backend-endpoints.md`](../../docs/api/backend-endpoints.md) (Section "Environment Variables") and [`docs/api/llm-providers.md`](../../docs/api/llm-providers.md) (Section 9)

| Variable | Source Doc | Status |
| --- | --- | --- |
| `APP_NAME`, `ENVIRONMENT`, `API_PREFIX`, `CORS_ORIGINS` | backend-endpoints.md | Still valid — migrate as-is |
| `LIVE_TRADING_ENABLED` | backend-endpoints.md | Still valid — critical safety flag, must be documented as `false` by default |
| `MONTHLY_LLM_BUDGET_USD` | backend-endpoints.md | Still valid |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_AUDIENCE`, `SUPABASE_JWT_SECRET`, `SUPABASE_JWT_ISSUER` | backend-endpoints.md | Still valid — never hardcode values |
| `CREDENTIAL_ENCRYPTION_KEY` | backend-endpoints.md | Still valid — Fernet key, never hardcode |
| `AGENT_INGEST_API_KEY` | backend-endpoints.md | Still valid |
| `BINANCE_BASE_URL`, `VNDIRECT_BASE_URL` | backend-endpoints.md | Still valid |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY` | llm-providers.md | Still valid — never hardcode |
| `LLM_DEFAULT_PROVIDER`, `LLM_TOTAL_TIMEOUT_S`, `LLM_MONTHLY_BUDGET_USD` | llm-providers.md | Still valid |

**Migration action**: Consolidate into `docs/backend/deployment/environment-variables.md` with clear categories. All values must be documented as `=<placeholder>` or `=<description>`, never with actual secrets.

### 4.2 Supabase Database Schema

Source: [`docs/architecture/database-design.md`](../../docs/architecture/database-design.md)

All v1 table definitions, column descriptions, RLS policies, design decisions (Sections 1-7), migration policy, and ERD-to-code naming map are architecturally valid. The schema itself does not change with the `backend/` → `src/apps/` path migration.

**Migration action**: Copy full content to `docs/backend/architecture/database-design.md`, update all `backend/migrations/` references to `src/db/migrations/` (or wherever migrations land under the new structure), and update `backend/app/schemas/` to `src/apps/schemas/`.

### 4.3 Auth Flow and Security Decisions

Source: [`docs/api/backend-endpoints.md`](../../docs/api/backend-endpoints.md) (Section "Security Decisions")

The complete auth flow — Supabase JWT verification (RS256 via JWKS), user_id derivation from JWT, exchange key encryption (AES-256-GCM via Fernet), credential audit trail, RLS enforcement, agent ingestion auth (X-Agent-Api-Key), withdrawal rejection — is all still valid.

**Migration action**: Extract into `docs/backend/services/auth-iam.md` with expanded detail about the Supabase Auth integration for the new `src/apps` structure.

### 4.4 API Endpoint Contracts

Source: [`docs/api/backend-endpoints.md`](../../docs/api/backend-endpoints.md) (Section "API Endpoints")

The 30+ endpoint definitions with auth requirements and purposes are the canonical API surface. These remain architecturally valid.

**Migration action**: Migrate to `docs/backend/api/endpoints.md`. Verify against actual `src/apps` route implementations as features are built.

### 4.5 LLM Provider Chain and Cost Governance

Source: [`docs/api/llm-providers.md`](../../docs/api/llm-providers.md)

The complete LLM fallback chain (Groq → OpenRouter → Gemini → OpenAI → rule-based), per-attempt budgets, ILLMProvider interface, per-agent routing, semantic cache design, quota governance, and error contracts are all architecturally valid and represent significant design effort.

**Migration action**: Migrate to `docs/backend/api/llm-providers.md`. Update file path references from `backend/app/core/llm/` to `src/apps/core/llm/` (or the new equivalent path).

### 4.6 Data Contracts / DTOs

Source: [`docs/api/data-contracts.md`](../../docs/api/data-contracts.md)

All Pydantic model definitions (enumerations, signal types, order types, portfolio models, exchange permissions, notifications, risk settings, psychology flags, backtest models, market data models, LLM cost models) are the canonical type contracts.

**Migration action**: Migrate to `docs/backend/api/data-contracts.md`. Update import path references.

### 4.7 ML Models Design

Source: [`docs/architecture/ml-models.md`](../../docs/architecture/ml-models.md)

Complete ML model documentation (Kronos, FinBERT, Llama-3, Isolation Forest) with selection rationale. No path references to update.

**Migration action**: Migrate to `docs/backend/architecture/ml-models.md` with no content changes.

---

## 5. Outdated or Conflicting Information (must NOT be reused)

| Information | Source | Why It's Outdated/Conflicting |
| --- | --- | --- |
| All `backend/app/` file path references | backend-endpoints.md, llm-providers.md, data-contracts.md, database-design.md, README.md | Backend is being rebuilt under `src/apps/`, not `backend/app/`. Every path reference must be updated. |
| `backend/migrations/` path references | database-design.md, backend-endpoints.md, README.md | Migrations may live under `src/db/migrations/` in the new structure. Path must be verified against actual `src/` layout. |
| `backend/tests/` path references | database-design.md, README.md | Test paths will change with the `src/apps/` restructure. |
| "Next.js" frontend reference | architecture/overview.md (Section 3, Data Flow item 2) | The frontend is Vite + React, not Next.js. This is a factual error in the old docs. |
| `backend/.env.example` reference | llm-providers.md (Section 9) | The `.env.example` location will change with the new project structure. |
| Old `agent_results` table as primary agent output bucket | backend-endpoints.md (Database Tables section) | Described as "legacy; new code uses typed tables" in database-design.md. New docs should not recommend using `agent_results` for new features. |
| `class-diagram.md` reference | data-contracts.md (header note) | This file is referenced but does not exist in `docs/`. Do not carry forward this broken reference. |
| Folder structure showing `app/main.py`, `app/core/`, `app/dependencies/`, `app/api/routes/`, `app/schemas/`, `app/services/`, `app/repositories/`, `app/external/` | backend-endpoints.md | These paths assume the old `backend/` root. The new structure under `src/apps/` may differ. Document the actual structure once implemented. |
| PA2 SAD Component Mapping section | backend-endpoints.md | References old architecture terminology that may not apply to the new structure. Archive but do not migrate. |

---

## 6. Migration Plan

### Phase 1: Prepare (no content changes to existing docs)

1. Create `docs/backend-legacy/` directory with a README explaining it is an archive.
2. Copy all backend-relevant files from `docs/api/` and `docs/architecture/` into `docs/backend-legacy/` preserving the original directory structure.
3. Copy `docs/specs/001-update-documentation/` into `docs/backend-legacy/specs/`.
4. Each archived file gets a header: `<!-- ARCHIVED: [DATE]. Active documentation at docs/backend/. Do not edit this file. -->`.
5. Create the `docs/backend/` directory tree as specified in Section 2.

### Phase 2: Migrate reusable content

1. For each file identified in Section 4 ("Reusable Information"):
   a. Create the corresponding new file under `docs/backend/`.
   b. Copy reusable sections (as identified in the inventory tables).
   c. Update all file path references from `backend/` to `src/apps/`.
   d. Remove or flag all items listed in Section 5 ("Outdated/Conflicting Information").
   e. Add "Source: migrated from `docs/<original-path>` on [DATE]" attribution.
2. Consolidate environment variables from multiple sources into `docs/backend/deployment/environment-variables.md`.
3. Ensure no hardcoded API keys or secrets appear anywhere in the new documentation.
4. Document `LIVE_TRADING_ENABLED=false` as the default in `docs/backend/services/order-execution.md`.

### Phase 3: Create new documentation

1. For each backend feature that has no existing documentation:
   - `docs/backend/services/auth-iam.md` — Supabase Auth/IAM integration (extracted from security decisions + new content)
   - `docs/backend/services/bot-engine.md` — SmartOrderEngine documentation
   - `docs/backend/services/order-execution.md` — Dry-run-first order execution with safety guards
   - `docs/backend/services/connectors.md` — Binance/VNDirect connector interfaces
   - `docs/backend/services/agents/overview.md` — LangGraph agent communication architecture
   - `docs/backend/services/agents/monitor-agent.md` — Monitor Agent
   - `docs/backend/services/agents/tutor-agent.md` — Tutor Agent
   - `docs/backend/services/agents/insight-agent.md` — Insight Agent (XAI)
   - `docs/backend/api/websocket.md` — WebSocket streaming protocol
   - `docs/backend/testing/testing-strategy.md` — Backend testing approach
   - `docs/backend/testing/demo-guide.md` — Feature demo procedures
2. Each new doc file follows the standard template: Purpose, API Surface, Configuration, Unit Test References, Demo Procedure.

### Phase 4: Update cross-references

1. Update `docs/README.md` to reference `docs/backend/` instead of `backend/`.
2. Update reading matrices and role-based guides to point to new doc locations.
3. Update `docs/specs/README.md` if needed.
4. Verify all internal links in new `docs/backend/` files resolve correctly.

### Phase 5: Verify and clean up

1. Run acceptance criteria checks (Section 8).
2. Remove the original `docs/api/` backend-specific files only after confirming all cross-references have been updated (separate PR).
3. Update `docs/backend/migration-log.md` with the complete migration record.

---

## 7. Requirements

### Functional Requirements

- **FR-001**: System MUST create a `docs/backend/` directory tree matching the proposed structure in Section 2.
- **FR-002**: System MUST archive all old backend documentation to `docs/backend-legacy/` before any modifications, preserving original content unmodified.
- **FR-003**: System MUST migrate all reusable content identified in Section 4 into the corresponding new `docs/backend/` files with updated path references.
- **FR-004**: System MUST NOT carry forward any outdated or conflicting information identified in Section 5 into new documentation.
- **FR-005**: System MUST document `LIVE_TRADING_ENABLED=false` as the default configuration in the order execution documentation and mark real order execution as disabled by default.
- **FR-006**: System MUST ensure that no API keys, secrets, or credentials appear as hardcoded values in any documentation file (use `=<placeholder>` notation).
- **FR-007**: System MUST create new documentation for each backend feature that lacks existing documentation (auth-iam, bot-engine, order-execution, connectors, agents, WebSocket, testing).
- **FR-008**: System MUST include in each backend feature documentation: purpose, configuration, unit test references, and demo procedure.
- **FR-009**: System MUST create a `docs/backend/migration-log.md` that records which documents were migrated from where and when.
- **FR-010**: System MUST update `docs/README.md` cross-references to point to `docs/backend/` instead of `backend/`.
- **FR-011**: System MUST add a header to each archived file in `docs/backend-legacy/` noting it is archived and pointing to the active documentation location.

### Key Entities

- **Backend Documentation File**: A markdown file under `docs/backend/` that documents a specific backend feature, service, or architectural component. Key attributes: title, purpose, last-updated date, source attribution (if migrated).
- **Archived Documentation File**: An unmodified copy of an old backend documentation file stored under `docs/backend-legacy/` with an archive header. Key attributes: original path, archive date, pointer to replacement doc.
- **Migration Log Entry**: A record in `docs/backend/migration-log.md` tracking the source file, destination file, migration date, and any content transformations applied.
- **Environment Variable Entry**: A documented configuration variable with name, purpose, default value (never a real secret), and the service/feature that uses it.

---

## 8. Success Criteria

### Measurable Outcomes

- **SC-001**: Every backend-relevant file in the old `docs/` folder is classified in Section 1 of this specification with a clear disposition, and a reviewer can verify the classification is complete by listing `docs/` contents.
- **SC-002**: The `docs/backend/` directory tree matches the proposed structure in Section 2, with every planned file present (even if initially containing only section headers and purpose statements).
- **SC-003**: Zero references to `backend/app/` or `backend/migrations/` exist in any file under `docs/backend/` — all paths reference `src/apps/` or `src/db/`.
- **SC-004**: Every backend feature listed in the user's description (FastAPI, Supabase Auth/IAM, LangGraph agents, Binance/VNDirect connectors, WebSocket streaming, Bot Engine, Monitor Agent, Tutor Agent, Order Execution Engine) has a dedicated documentation file under `docs/backend/`.
- **SC-005**: A new developer can locate documentation for any backend feature within 30 seconds by starting from `docs/backend/README.md`.
- **SC-006**: No hardcoded API keys, secrets, or credentials appear in any documentation file under `docs/backend/`.
- **SC-007**: The order execution documentation explicitly states that live trading is disabled by default and documents the full guard chain required to enable it.
- **SC-008**: Every archived file in `docs/backend-legacy/` contains an unmodified copy of the original content plus an archive header with the date and a link to the replacement document.
- **SC-009**: The migration log (`docs/backend/migration-log.md`) contains an entry for every file that was migrated, with source path, destination path, date, and a summary of content transformations.
- **SC-010**: Each backend feature documentation includes sections for purpose, configuration, unit test references, and demo procedure.

---

## 9. Acceptance Criteria for New Backend Documentation

Each new backend documentation file under `docs/backend/` must satisfy:

1. **Completeness**: Contains purpose, configuration requirements, API surface (if applicable), unit test file locations, and a demo procedure.
2. **Path accuracy**: All file path references point to `src/apps/` (or appropriate `src/` subdirectory), not `backend/`.
3. **Security compliance**: No hardcoded secrets; all sensitive values documented as `=<placeholder>` with a note to use environment variables.
4. **Trading safety**: Any documentation touching order execution explicitly states `LIVE_TRADING_ENABLED=false` as default and documents the guard chain.
5. **Traceability**: If content was migrated from an old doc, the new doc includes a "Source" attribution line.
6. **Testability**: Each feature's documentation references specific unit test files/patterns so a developer knows where to add tests.
7. **Demo readiness**: Each feature's documentation includes a "Demo" section explaining how to demonstrate the feature works (even in dry-run mode for trading features).

---

## Assumptions

- The new backend code will be implemented under `src/apps/` as stated by the user. The exact subdirectory structure within `src/apps/` is not yet finalized and documentation paths may need adjustment once implementation begins.
- Database migrations will either remain at their current location or move to `src/db/migrations/`. The documentation will use `src/db/migrations/` as the assumed path and update if needed.
- The existing `docs/` shared documents (nfr.md, scenarios.md, wireframes.md) will remain in place as cross-cutting design artifacts, not duplicated into `docs/backend/`.
- The speckit workflow and constitution remain the governing process for feature development; this migration spec does not alter those processes.
- The frontend documentation under `docs/design/wireframes.md` is not affected by this backend documentation migration.
- The `docs/api/` directory currently contains exclusively backend documentation; if future frontend API docs are added, they would go elsewhere.

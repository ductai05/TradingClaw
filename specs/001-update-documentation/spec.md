# Feature Specification: Documentation Update

**Feature Branch**: `001-update-documentation`

**Created**: 2026-05-22

**Status**: Draft

**Input**: User description: "Update the documentation"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Project contributor reads the SAD and immediately understands what to build (Priority: P1)

A new team member (or lecturer evaluating the project) opens the Software Architecture Document (`docs/SAD.md`) and, without any verbal explanation, can answer: what does the system do, how are its layers connected, what does the database look like, what does each screen look like, and which ML models power the AI features. The document is complete, consistent with the actual code, and fully occupies the SAD template defined in `docs/SAD-template.md`.

**Why this priority**: The SAD is the primary deliverable for the PA3/PA4 assessment. If it is empty or inconsistent with the implementation, the project fails the academic evaluation regardless of how good the code is.

**Independent Test**: Open `docs/SAD.md` and verify: (1) Sections 1–4 are filled, (2) the class diagram embedded in Section 4 renders without errors, (3) the DB schema in Section 4 matches `docs/architecture/database-design.md`, (4) at least 5 UI wireframe images are included, (5) Section 7 (ML models) covers all 4 models from `docs/architecture/ml-models.md`.

**Acceptance Scenarios**:

1. **Given** an empty `docs/SAD.md`, **When** this feature is complete, **Then** all 7 sections of the SAD template are filled with content that matches the architecture described in `docs/architecture/overview.md`, `docs/architecture/class-diagram.md`, `docs/architecture/database-design.md`, and `docs/architecture/ml-models.md`.
2. **Given** the SAD's Section 4.Database, **When** a reviewer compares it to `docs/architecture/database-design.md`, **Then** every v1 table and its key columns are accounted for in the SAD, with implementation-status annotations (v1 vs deferred).
3. **Given** the SAD's Section 4 UI Design, **When** a reviewer inspects it, **Then** at least 5 distinct screens (Dashboard, Market/XAI, Smart Order builder, Exchange Onboarding, Admin Cost Dashboard) are present as wireframe images with captions.
4. **Given** the SAD's Section 7 (ML), **When** a reviewer reads it, **Then** Kronos, FinBERT, Llama-3-8B, and Isolation Forest are each described with mechanism, rationale, advantages, and limitations.

---

### User Story 2 — Developer reads `docs/requirements/` and knows exactly what to build and how to verify it (Priority: P1)

A developer picks up any user story from the backlog and can answer: what are the functional requirements, what are the acceptance criteria, who are the actors, and which non-functional constraints apply. The `docs/requirements/` folder (or `docs/nfr.md` at repo root of docs) contains NFR; use-cases may live in `docs/requirements/use-cases.md` when added.

**Why this priority**: Without complete requirements, developers build against ambiguous targets. The use-case diagram and functional requirement list are prerequisites to the planning and implementation phases.

**Independent Test**: Open `docs/requirements/use-cases.md` and verify: (1) a use-case diagram covering all 10 scenarios (SC-01…SC-10) exists, (2) each use case lists actors, trigger, pre-conditions, main flow, and alternative flows, (3) functional requirements are tagged with the scenario they satisfy.

**Acceptance Scenarios**:

1. **Given** an empty `docs/requirements/` folder (other than `nfr.md`), **When** this feature is complete, **Then** `docs/requirements/use-cases.md` exists with a use-case diagram and detailed specifications for all 10 scenarios.
2. **Given** `docs/requirements/use-cases.md`, **When** a developer reads SC-04 (RiskGuard), **Then** they can identify the actor (RiskGuard Agent), trigger (threshold breach), main flow (cancel → close → lock), alternative flows (exchange timeout → retry), and at least 2 acceptance scenarios.
3. **Given** a functional requirement in `use-cases.md`, **When** compared to `docs/architecture/class-diagram.md`, **Then** every FR maps to at least one class or method visible in the diagram.

---

### User Story 3 — Developer opens `docs/api/openapi.yaml` and generates a typed API client without writing any types by hand (Priority: P2)

Every backend endpoint (including the new SC-01/02 signals and news routes added in Phase 2) is described in a single OpenAPI 3.1 document. The frontend team uses `openapi-typescript` to generate `src/web/src/lib/api/types.ts` with zero manual type definitions.

**Why this priority**: The OpenAPI contract is the boundary agreement between backend and frontend. Without it, both sides drift apart and runtime bugs go undetected until integration.

**Independent Test**: Run `npx openapi-typescript docs/api/openapi.yaml -o /tmp/types.ts` and verify it exits 0 and emits non-empty TypeScript. Cross-check that every route in `docs/api/backend-endpoints.md` has a matching path in the YAML.

**Acceptance Scenarios**:

1. **Given** no `docs/api/openapi.yaml`, **When** this feature is complete, **Then** the file exists and passes `npx @redocly/cli lint docs/api/openapi.yaml` with zero errors.
2. **Given** `docs/api/openapi.yaml`, **When** compared to the FastAPI-generated `/openapi.json` from the running backend, **Then** all paths, methods, and required fields match (schema diff exits 0).
3. **Given** a new endpoint for `GET /api/v1/signals/{symbol}`, **When** it is added to the YAML, **Then** its request/response schemas match the pydantic models in `backend/app/schemas/`.

---

### User Story 4 — QA engineer reads `docs/testing/test-plan.md` and knows which tests to write and what coverage is required (Priority: P2)

The test plan documents the testing strategy at unit, integration, contract, end-to-end, load, and security levels. It maps each scenario (SC-01…SC-10) to concrete test cases, tools, and pass/fail thresholds from `docs/nfr.md`.

**Why this priority**: The SAD template Section 5/6 cites test plans. Without this document, automated test suites lack targets and the PA4 submission is incomplete.

**Independent Test**: Open `docs/testing/test-plan.md` and verify: (1) testing pyramid levels are defined, (2) at least SC-01, SC-04, SC-05, SC-06 have named test cases, (3) each P0 NFR has a corresponding test type and tool.

**Acceptance Scenarios**:

1. **Given** an empty `docs/testing/` folder, **When** this feature is complete, **Then** `docs/testing/test-plan.md` exists with sections for unit, integration, contract, E2E, load, and security testing.
2. **Given** the test plan's SC-06 section (exchange onboarding), **When** read by a QA engineer, **Then** they can identify: the tool (pytest), the class under test (`ExchangeOnboardingService`), the happy-path case, and the withdrawal-permission rejection case.
3. **Given** NFR-SEC-03 ("reject withdrawal-capable keys"), **When** the test plan is searched, **Then** a corresponding test case exists and is marked P0.

---

### User Story 5 — Admin/PM opens `docs/management/` and tracks project scope and open decisions (Priority: P3)

The management folder contains a project charter or scope document that lists the in-scope features (v1 scenarios), deferred features (v2), open architectural decisions (e.g., self-host vs external LLM, resolved as external), and team responsibilities.

**Why this priority**: Lower priority than the technical docs but required for a complete PA submission. Also prevents scope creep during implementation.

**Independent Test**: Open `docs/management/project-charter.md` and verify: (1) v1 and v2 scope tables are present, (2) the LLM hosting decision is recorded as "external, Groq primary", (3) team member names match `README.md`.

**Acceptance Scenarios**:

1. **Given** an empty `docs/management/` folder, **When** this feature is complete, **Then** `docs/management/project-charter.md` lists v1 scope, v2 scope, team responsibilities, and resolved decisions.
2. **Given** the charter's "Resolved Decisions" section, **When** read by any team member, **Then** the LLM hosting choice (external-only, Groq primary) is documented with rationale.

---

### Edge Cases

- What if a diagram in the SAD references a table that was deferred to v2? The SAD must clearly annotate the diagram with "v1 implemented" vs "v2 planned" labels to avoid misleading reviewers.
- What if the FastAPI OpenAPI export and the hand-authored YAML diverge after backend code changes? A CI step must detect the diff; if CI is not yet set up, the discrepancy must be flagged in a "Known Gaps" section of the OpenAPI file.
- What if a `[NEEDS CLARIFICATION]` marker left over from a previous draft appears in any doc? All such markers must be resolved before this feature is marked complete.
- What if wireframe images referenced by the SAD cannot be rendered inline in Markdown? Provide ASCII wireframes as fallback (already done in `docs/design/wireframes.md`) and note that Figma links will be added in v2.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The repository MUST contain a completed `docs/SAD.md` that fully satisfies the SAD template from `docs/SAD-template.md` (Sections 1–4, plus Section 7 for ML).
- **FR-002**: `docs/SAD.md` MUST embed or reference the class diagram from `docs/architecture/class-diagram.md` with no rendering errors.
- **FR-003**: `docs/SAD.md` MUST embed or reference the DB schema from `docs/architecture/database-design.md` with implementation-status annotations (v1 vs deferred).
- **FR-004**: `docs/SAD.md` MUST include at least 5 UI wireframe screens with captions mapping to the v1 scenarios.
- **FR-005**: `docs/SAD.md` MUST include a Machine Learning section describing all 4 models (Kronos, FinBERT, Llama-3-8B, Isolation Forest) covering mechanism, rationale, advantages, and limitations sourced from `docs/architecture/ml-models.md`.
- **FR-006**: `docs/requirements/use-cases.md` MUST contain use-case specifications for all 10 scenarios (SC-01…SC-10), each with actors, trigger, main flow, and at least 2 acceptance scenarios.
- **FR-007**: `docs/api/openapi.yaml` MUST exist and pass linting with zero errors, covering every endpoint listed in `docs/api/backend-endpoints.md` plus the new SC-01/02 signal and news endpoints.
- **FR-008**: `docs/testing/test-plan.md` MUST describe the testing strategy at unit, integration, contract, E2E, load, and security levels, with concrete test cases for SC-01, SC-04, SC-05, SC-06, and every P0 NFR in `docs/nfr.md`.
- **FR-009**: `docs/management/project-charter.md` MUST list v1 scope, v2 scope, team responsibilities, and resolved architectural decisions.
- **FR-010**: All existing documentation files MUST be internally consistent: no document may reference a class, table, endpoint, or tool that contradicts another document in the same repo.
- **FR-011**: Every `[NEEDS CLARIFICATION]` marker across all documents MUST be resolved or removed.
- **FR-012**: `docs/architecture/database-design.md` MUST stay in sync with `backend/migrations/` — every new migration must have a corresponding entry in the physical schema table (§1) and a design decision note if non-trivial.

### Key Entities

- **SAD (Software Architecture Document)**: The primary deliverable artifact. Contains the architecture overview, use-case model reference, logical view with component diagrams, database ERD, UI wireframes, and ML model descriptions.
- **Use-Case Specification**: A document in `docs/requirements/` that translates the 10 design scenarios into formal use-case descriptions consumable by developers and testers.
- **OpenAPI Contract**: A machine-readable YAML document at `docs/api/openapi.yaml` that is the single source of truth for all backend endpoint shapes, used to generate frontend types.
- **Test Plan**: A document in `docs/testing/` that maps requirements and NFRs to concrete, executable test cases with tools and thresholds.
- **Project Charter**: A management document in `docs/management/` capturing scope, decisions, and team responsibilities.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new team member who has never seen the project can answer 10 questions about the architecture (one per scenario) using only `docs/SAD.md` without any verbal assistance, with an accuracy of 100%.
- **SC-002**: `npx @redocly/cli lint docs/api/openapi.yaml` exits with 0 errors and 0 warnings after this feature is merged.
- **SC-003**: The generated TypeScript client from `openapi.yaml` covers 100% of the routes listed in `docs/api/backend-endpoints.md` — zero routes are missing.
- **SC-004**: A QA engineer can identify a concrete test case for every P0 NFR in `docs/nfr.md` by reading `docs/testing/test-plan.md` — 0 P0 NFRs are uncovered.
- **SC-005**: No `[NEEDS CLARIFICATION]` markers remain in any file under `docs/`, `backend/`, or `src/`.
- **SC-006**: The SAD passes a structural completeness check: all 7 template sections are present and non-empty, and at least 5 wireframe images/ASCII blocks are included.
- **SC-007**: All cross-document references (class diagram ↔ ERD ↔ backend architecture) are consistent — a spot-check of 10 random entities finds 0 contradictions.

## Assumptions

- The target audience for the SAD is the course lecturers (PA3/PA4 assessment) and future team members joining the project. The document should be readable by a software engineer who is not familiar with the TradingClaw domain.
- Wireframes in the SAD may be ASCII-art (already produced in `docs/design/wireframes.md`) since Figma exports are out of scope for this documentation-only feature. The wireframes will be upgraded to Figma images in a separate v2 task.
- The OpenAPI YAML will be hand-authored to cover the existing backend (from `docs/api/backend-endpoints.md`) plus the planned SC-01/02 endpoints. Full round-trip validation against a running server is a CI task, not a documentation task.
- The `docs/architecture/overview.md` architecture is authoritative. Any contradictions found in other documents must be resolved in favour of `docs/architecture/overview.md` (which was updated in Phase 0 to reflect the Vite + React + Groq decisions).
- Sections 5 and 6 of the SAD template (`docs/SAD-template.md`) are explicitly left blank for PA3 per the template instructions ("Leave this section blank for PA3").
- Project documentation should now use English consistently. Diagrams and code references may retain technical identifiers, but human-readable headings and prose should be in English.

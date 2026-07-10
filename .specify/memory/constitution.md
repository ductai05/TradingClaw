<!--
SYNC IMPACT REPORT
- Version change: 1.1.0 -> 1.2.0
- Modified principles: None.
- Modified sections:
  - Title broadened from backend constitution to engineering constitution.
  - Governance authority and compliance review broadened from backend scope to backend and frontend work.
- Added sections:
  - VII. Frontend Code Discipline.
  - Explicit frontend root, environment-variable, token logging, component-library, and shared API client gates.
- Removed sections: None.
- Templates requiring updates:
  - .specify/templates/plan-template.md (updated)
  - .specify/templates/spec-template.md (updated)
  - .specify/templates/tasks-template.md (updated)
  - .specify/templates/checklist-template.md (updated)
  - .specify/templates/constitution-template.md (updated)
- Runtime guidance requiring updates:
  - README.md (updated)
  - AGENTS.md (updated)
  - docs/README.md (updated)
  - specs/009-fullstack-api-integration/plan.md (updated)
- Follow-up TODOs: None.
-->

# TradingClaw Engineering Constitution

## Core Principles

### I. Backend and Database Path Discipline
All backend application code MUST live under `src/apps`. Database migrations,
schema files, seed files, or SQL scripts MUST live under `src/db`. Developers
MUST NOT recreate the old `backend/app` structure, use `backend/migrations`, or
place new backend code outside the approved backend roots.

Rationale: TradingClaw has already migrated its backend architecture. Keeping
code and database artifacts in stable locations prevents legacy drift and keeps
Spec Kit plans, tests, documentation, and reviews traceable.

### II. Documentation Source of Truth
The `docs/backend/` directory is the single source of truth for backend design,
endpoints, configuration, deployment, testing, and demo procedures. Legacy
backend documentation under `docs/backend-legacy/` is historical reference only
and MUST NOT be used as an implementation source unless a task explicitly says
so. Every backend feature MUST update the relevant `docs/backend/` files.

Rationale: Backend behavior changes quickly. A single documentation source
reduces contradictory implementation guidance.

### III. Tests, Demos, and FastAPI Contracts
Every backend feature MUST include comprehensive unit tests for service logic,
validation, error handling, and security boundaries. Features that expose HTTP
behavior MUST include route or contract tests proving the FastAPI OpenAPI schema
documents request models, response models, error responses, and authentication
requirements. Every backend feature MUST also include a demo or minimal runnable
example under `docs/backend/testing/demo-guide.md` or a feature quickstart.

Rationale: Trading features are high risk. Tests prove behavior, OpenAPI proves
the public contract, and demos prove a developer can run the workflow.

### IV. Secret Handling and Response Hygiene
API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, and raw
tokens MUST NOT be hardcoded in source code, committed in examples, exposed in
HTTP or WebSocket responses, written to application logs, or stored in Bruno,
curl, demo, or test collection files. Secret-bearing values MUST be accepted
only through approved environment variables or encrypted credential storage and
MUST be masked before any user-visible output.

Rationale: Secret leakage is a direct account and platform compromise risk.

### V. Trading Safety and Sandbox Defaults
Real trading MUST be disabled by default. `LIVE_TRADING_ENABLED` MUST default to
`false` in configuration, examples, tests, and documentation. Any live execution
feature MUST require a separate specification, explicit guard chain, dry-run or
paper-trading validation first, and tests proving live trading remains blocked
when the flag is false. Features scoped to sandbox or simulation MUST NOT treat
`LIVE_TRADING_ENABLED=true` as permission to execute live trades.

Rationale: TradingClaw must fail closed. A configuration mistake must not become
a live exchange order.

### VI. Isolated Unit Testing
External exchange APIs, Supabase dependencies, and other network providers MUST
be mocked or replaced with local fakes in unit tests. Unit tests MUST run
offline, deterministically, and without real Binance, VN Direct, Supabase, LLM,
or other external network calls. Integration tests that use external services
MUST be clearly labeled and excluded from the default unit-test path.

Rationale: Deterministic tests keep safety gates reliable and prevent accidental
network or credential use during routine development.

### VII. Frontend Code Discipline
All frontend application code MUST live under `src/web/src/`. Frontend code
MUST NOT contain hardcoded Supabase keys, API URLs, or secrets. These values
MUST come from `VITE_*` environment variables. Auth tokens MUST NOT be logged to
console in production builds. Frontend UI MUST use the established component
library: shadcn/ui, Radix UI, and TailwindCSS. All API calls MUST go through the
shared API client with proper error handling and loading states.

Rationale: Frontend code is shipped to browsers. Environment-backed
configuration, consistent UI primitives, shared client behavior, and explicit
loading and error states keep the application auditable and reduce integration
drift.

## Technical Constraints & Security

- **Runtime**: Backend services use Python 3.12+ and FastAPI.
- **Frontend runtime**: Frontend uses Vite, React, TypeScript, shadcn/ui, Radix
  UI, and TailwindCSS.
- **Approved backend roots**: Application code under `src/apps`; database scripts
  under `src/db`.
- **Approved frontend root**: Frontend application code under `src/web/src/`.
- **Forbidden legacy roots**: New code MUST NOT use `backend/app` or
  `backend/migrations`.
- **Frontend configuration**: Supabase keys, API URLs, WebSocket URLs, and other
  frontend-exposed configuration MUST be read from `VITE_*` environment
  variables.
- **Frontend data access**: Browser HTTP and WebSocket calls MUST use the shared
  API or WebSocket client layer, not ad hoc fetch or Axios instances in feature
  components.
- **Credential storage**: Exchange credentials MUST be encrypted before database
  persistence and MUST be masked in all output.
- **OpenAPI**: HTTP features MUST define explicit request and response models so
  FastAPI can generate accurate automated API documentation.
- **Observability**: Logs MUST support debugging without exposing raw secrets,
  tokens, credentials, or exchange request signatures.

## Development Workflow & Quality Gates

The Spec Kit feature lifecycle consists of:

1. **Specify**: Define user value, scope, safety boundaries, secret-handling
   expectations, frontend integration boundaries if applicable, tests, docs,
   and demo requirements.
2. **Plan**: Perform a Constitution Check before research and again after
   design. Plans MUST list backend paths, database paths if applicable,
   frontend paths if applicable, live-trading controls, secret controls, test
   strategy, OpenAPI contract checks, frontend client usage, docs updates, and
   demo updates.
3. **Tasks**: Generate tasks that include unit tests, route or contract tests
   for HTTP features, docs updates, demo or quickstart updates, and safety
   audits before implementation is complete. Frontend tasks MUST include shared
   client usage, environment-variable configuration, loading states, error
   states, and established component-library usage when applicable.
4. **Implement**: Implement under approved paths only. Write tests before or
   alongside the code they validate. Do not add live trading, network, or secret
   behavior outside the feature scope.
5. **Verify**: Run the relevant tests, inspect OpenAPI for HTTP features, audit
   for forbidden paths and secret exposure, and summarize files changed, docs
   updated, tests added, demo added, and validation commands.

## Governance

- **Authority**: This constitution supersedes conflicting templates, plans,
  tasks, and legacy documentation for backend and frontend work.
- **Amendment Procedure**: Amendments MUST update this file, record a Sync Impact
  Report, update dependent templates, and state the version bump rationale.
- **Versioning Policy**:
  - **MAJOR**: Backward-incompatible governance changes, principle removals, or
    weakened safety requirements.
  - **MINOR**: New principles, new required gates, or materially expanded
    guidance.
  - **PATCH**: Wording changes, clarifications, typo fixes, or non-semantic
    refinements.
- **Compliance Review**: Every backend or frontend spec, plan, task list,
  implementation, and review MUST verify applicable path discipline, trading
  safety, secret hygiene, test coverage, API contract documentation, frontend
  client discipline, docs updates, and demos.

**Version**: 1.2.0 | **Ratified**: 2026-05-23 | **Last Amended**: 2026-06-01

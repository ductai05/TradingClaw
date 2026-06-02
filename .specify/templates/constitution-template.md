# TradingClaw Engineering Constitution

## Core Principles

### I. Backend and Database Path Discipline
All backend application code MUST live under `src/apps`. Database migrations,
schema files, seed files, or SQL scripts MUST live under `src/db`. Developers
MUST NOT recreate the old `backend/app` structure, use `backend/migrations`, or
place new backend code outside the approved backend roots.

### II. Documentation Source of Truth
The `docs/backend/` directory is the single source of truth for backend design,
endpoints, configuration, deployment, testing, and demo procedures. Legacy
backend documentation under `docs/backend-legacy/` is historical reference only
and MUST NOT be used as an implementation source unless a task explicitly says
so. Every backend feature MUST update the relevant `docs/backend/` files.

### III. Tests, Demos, and FastAPI Contracts
Every backend feature MUST include comprehensive unit tests for service logic,
validation, error handling, and security boundaries. Features that expose HTTP
behavior MUST include route or contract tests proving the FastAPI OpenAPI schema
documents request models, response models, error responses, and authentication
requirements. Every backend feature MUST also include a demo or minimal runnable
example under `docs/backend/testing/demo-guide.md` or a feature quickstart.

### IV. Secret Handling and Response Hygiene
API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, and raw
tokens MUST NOT be hardcoded in source code, committed in examples, exposed in
HTTP or WebSocket responses, written to application logs, or stored in Bruno,
curl, demo, or test collection files. Secret-bearing values MUST be accepted
only through approved environment variables or encrypted credential storage and
MUST be masked before any user-visible output.

### V. Trading Safety and Sandbox Defaults
Real trading MUST be disabled by default. `LIVE_TRADING_ENABLED` MUST default to
`false` in configuration, examples, tests, and documentation. Any live execution
feature MUST require a separate specification, explicit guard chain, dry-run or
paper-trading validation first, and tests proving live trading remains blocked
when the flag is false. Features scoped to sandbox or simulation MUST NOT treat
`LIVE_TRADING_ENABLED=true` as permission to execute live trades.

### VI. Isolated Unit Testing
External exchange APIs, Supabase dependencies, and other network providers MUST
be mocked or replaced with local fakes in unit tests. Unit tests MUST run
offline, deterministically, and without real Binance, VN Direct, Supabase, LLM,
or other external network calls.

### VII. Frontend Code Discipline
All frontend application code MUST live under `src/web/src/`. Frontend code
MUST NOT contain hardcoded Supabase keys, API URLs, or secrets. These values
MUST come from `VITE_*` environment variables. Auth tokens MUST NOT be logged to
console in production builds. Frontend UI MUST use the established component
library: shadcn/ui, Radix UI, and TailwindCSS. All API calls MUST go through the
shared API client with proper error handling and loading states.

## Technical Constraints & Security

- Backend services use Python 3.12+ and FastAPI.
- Frontend uses Vite, React, TypeScript, shadcn/ui, Radix UI, and TailwindCSS.
- Application code lives under `src/apps`.
- Database scripts live under `src/db`.
- Frontend application code lives under `src/web/src`.
- New backend code MUST NOT use `backend/app` or `backend/migrations`.
- Frontend Supabase keys, API URLs, WebSocket URLs, and exposed configuration
  MUST come from `VITE_*` environment variables.
- Frontend API calls MUST go through the shared API client with loading and
  error states.
- HTTP features MUST define explicit request and response models for FastAPI OpenAPI generation.
- Logs MUST support debugging without exposing raw secrets, tokens, credentials, or exchange request signatures.

## Development Workflow & Quality Gates

The Spec Kit feature lifecycle consists of:

1. **Specify**: Define value, scope, safety boundaries, secret-handling expectations, frontend boundaries if applicable, tests, docs, and demo requirements.
2. **Plan**: Perform a Constitution Check before research and after design.
3. **Tasks**: Include unit tests, OpenAPI contract checks, frontend client and UI checks when applicable, docs, demo, and safety audits.
4. **Implement**: Implement under approved paths only.
5. **Verify**: Run tests, inspect OpenAPI, audit for forbidden paths, frontend client discipline, and secret exposure, and summarize validation.

## Governance

- This constitution supersedes conflicting templates, plans, tasks, and legacy documentation for backend and frontend work.
- Amendments MUST update this file, record a Sync Impact Report, update dependent templates, and state the version bump rationale.
- Versioning follows semantic versioning: MAJOR for incompatible governance changes, MINOR for new principles or required gates, PATCH for clarifications.
- Every backend or frontend review MUST verify applicable path discipline, trading safety, secret hygiene, test coverage, API contract documentation, frontend client discipline, docs updates, and demos.

**Version**: [CONSTITUTION_VERSION] | **Ratified**: [RATIFICATION_DATE] | **Last Amended**: [LAST_AMENDED_DATE]

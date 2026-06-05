# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See
`.specify/templates/plan-template.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement plus technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here guides the planning process.
-->

**Language/Version**: [Python 3.12+, TypeScript/React/Vite, or NEEDS CLARIFICATION]

**Primary Dependencies**: [FastAPI, Pydantic, pytest, React, Vite, shadcn/ui, Radix UI, TailwindCSS, provider libraries, or NEEDS CLARIFICATION]

**Storage**: [PostgreSQL/Supabase, in-memory, files, or N/A]

**Testing**: [pytest unit tests, route or contract tests, OpenAPI assertions, frontend build/tests, or NEEDS CLARIFICATION]

**Target Platform**: [backend service, frontend app, full-stack local dev, deployment target, or NEEDS CLARIFICATION]

**Project Type**: [backend service, frontend app, full-stack web application, or NEEDS CLARIFICATION]

**Performance Goals**: [domain-specific target or NEEDS CLARIFICATION]

**Constraints**: [security, offline unit tests, sandbox-only behavior, latency, or NEEDS CLARIFICATION]

**Scale/Scope**: [feature scope and expected volume or NEEDS CLARIFICATION]

**Trading Safety**: `LIVE_TRADING_ENABLED=false` by default. State whether the feature is simulation, sandbox, paper-trading, or live-trading scope. Live trading requires a separate guard chain.

**Secret Handling**: Confirm no raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, or tokens are exposed in responses, logs, source code, docs, demos, or collections.

**FastAPI/OpenAPI Contract**: For HTTP features, list request models, response models, error models, auth requirements, and OpenAPI examples to add or update.

**Frontend Discipline**: For frontend features, confirm application code stays under `src/web/src/`, API and Supabase configuration comes from `VITE_*` environment variables, UI uses shadcn/ui, Radix UI, and TailwindCSS, auth tokens are not logged in production builds, and all API calls use the shared API client with loading and error states.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | [PASS/FAIL] | No new `backend/app` structure |
| Database scripts under `src/db` | [PASS/FAIL/N/A] | No `backend/migrations` usage |
| `LIVE_TRADING_ENABLED=false` default preserved | [PASS/FAIL] | Live trading remains disabled by default |
| No raw secrets exposed | [PASS/FAIL] | Covers source, responses, logs, docs, demos, Bruno/test collections |
| Frontend code under `src/web/src` | [PASS/FAIL/N/A] | Required for frontend application code |
| Frontend config from `VITE_*` env vars | [PASS/FAIL/N/A] | No hardcoded Supabase keys, API URLs, WebSocket URLs, or secrets |
| No production auth token logging | [PASS/FAIL/N/A] | Frontend production builds must not log auth tokens |
| Frontend uses shared API client | [PASS/FAIL/N/A] | API calls include proper error handling and loading states |
| Frontend uses established UI library | [PASS/FAIL/N/A] | shadcn/ui, Radix UI, and TailwindCSS |
| Unit tests planned | [PASS/FAIL] | Comprehensive service, validation, error, and safety-boundary tests |
| FastAPI OpenAPI docs planned | [PASS/FAIL/N/A] | Required for all HTTP endpoints |
| Docs update planned | [PASS/FAIL] | Backend behavior updates under `docs/backend`; frontend run or integration updates in relevant README or quickstart |
| Demo or minimal runnable example planned | [PASS/FAIL] | Demo guide or feature quickstart |

Any FAIL requires a Complexity Tracking entry and must be resolved before implementation.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
|-- plan.md              # This file (/speckit-plan command output)
|-- research.md          # Phase 0 output (/speckit-plan command)
|-- data-model.md        # Phase 1 output (/speckit-plan command)
|-- quickstart.md        # Phase 1 output (/speckit-plan command)
|-- contracts/           # Phase 1 output (/speckit-plan command)
`-- tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

<!--
  ACTION REQUIRED: Replace or expand this tree with the concrete layout for
  the feature. New backend code must stay under src/apps. New database scripts
  must stay under src/db. New frontend application code must stay under
  src/web/src.
-->

```text
src/apps/
|-- api/routes/          # FastAPI route handlers
|-- schemas/             # Request and response models
|-- services/            # Business logic and integrations
|-- external/            # Provider adapters, if needed
`-- tests/               # Unit, route, and contract tests

src/db/                  # Database scripts, migrations, seed SQL, if needed
src/web/src/             # Frontend application code, shared API client, UI
docs/backend/            # Backend documentation updates
```

**Structure Decision**: [Document the selected structure and reference the real directories captured above.]

## Complexity Tracking

> Fill ONLY if Constitution Check has violations that must be justified.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., live trading scope] | [current need] | [why sandbox or paper mode is insufficient] |
| [e.g., database migration] | [specific need] | [why in-memory or existing table is insufficient] |

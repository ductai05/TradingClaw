# Implementation Plan: Credential Flow

**Branch**: `tier2/credential-flow` | **Date**: 2026-06-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-credential-flow/spec.md`

**Note**: `.specify/scripts/powershell/setup-plan.ps1 -Json` was unavailable for this mandated branch because it rejects non-numeric feature branch names. This file is the equivalent manual `speckit-plan` output and uses `.specify/feature.json` as the feature-directory source of truth.

## Summary

Implement the Settings > Credentials add, rotate, card, and delete workflow using the existing frontend credential API functions. The feature remains frontend-only: no backend endpoints, database migrations, live trading behavior, or exchange execution paths are added. The implementation will add an Add Credential dialog, connect it to the current rotate/upsert API, keep secret inputs short-lived, refresh credential metadata after mutations, update focused UI docs, and verify the flow with unit tests, build, tests, and browser screenshots.

## Technical Context

**Language/Version**: TypeScript with React 19 and Vite 8 for frontend code. Python backend is unchanged.

**Primary Dependencies**: React, TanStack Query, shadcn/ui-compatible local components, Radix/Base UI primitives, TailwindCSS, lucide-react, sonner, Vitest, Testing Library.

**Storage**: Existing backend credential persistence only. The frontend stores form values in transient component state and stores no credential secrets in browser storage.

**Testing**: Vitest and Testing Library for component, hook integration, toast, and secret hygiene behavior. Required gates: `npm run build` and `npm test -- --passWithNoTests` from `src/web`.

**Target Platform**: TradingClaw Vite frontend running locally at `http://localhost:5173/settings` for browser verification.

**Project Type**: Frontend feature within a full-stack web application.

**Performance Goals**: Dialog open, field entry, dropdown selection, and action button state changes should be immediate for a normal Settings page. Submit and delete actions must prevent duplicate requests while pending.

**Constraints**: Scope is limited to Settings credential files and credential-related UI docs. Avoid Reports, Bots, Alerts, Journal, and LLM settings files. Do not log or persist credential secrets. Do not add live trading behavior. Keep API calls in existing shared client path through `credentials-api.ts`.

**Scale/Scope**: Two exchange namespaces, one Settings tab, expected credential metadata list of small single-user size.

**Trading Safety**: `LIVE_TRADING_ENABLED=false` remains the default. This feature only manages credential metadata through existing backend credential APIs and does not execute simulation, sandbox, paper, testnet, or live trades.

**Secret Handling**: Raw API keys, secret keys, auth tokens, and credential secrets must not appear in rendered UI outside active input fields, console output, URLs, browser storage, source examples, docs, demos, or persistent frontend state. Secret inputs are cleared on submit, cancel, and close.

**FastAPI/OpenAPI Contract**: N/A. No backend HTTP endpoints, request models, response models, or OpenAPI docs are added or changed.

**Frontend Discipline**: Application code stays under `src/web/src/`. Runtime config remains sourced from existing `VITE_*` variables. UI uses the existing local component stack and TailwindCSS. Auth tokens are not logged. Credential API calls continue through `src/web/src/features/settings/credentials-api.ts`, which uses the shared API client.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | No backend code is planned. |
| Database scripts under `src/db` | N/A | No database changes are planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading execution behavior is added. |
| No raw secrets exposed | PASS | Secret fields are transient, password-type, and cleared. |
| Frontend code under `src/web/src` | PASS | New component and tests are under the settings feature. |
| Frontend config from `VITE_*` env vars | PASS | No new runtime configuration is introduced. |
| No production auth token logging | PASS | No token logging is introduced. |
| Frontend uses shared API client | PASS | All calls use existing credential API helpers. |
| Frontend uses established UI library | PASS | Uses existing local Dialog, AlertDialog, Select, Input, Button, Badge, and Tailwind classes. |
| Unit tests planned | PASS | Component and integration tests cover add, rotate, delete, errors, loading, and secret hygiene. |
| FastAPI OpenAPI docs planned | N/A | No HTTP backend behavior changes. |
| Docs update planned | PASS | Update `docs/design/ui-layout.md` Appendix A/B for credential components only. |
| Demo or minimal runnable example planned | PASS | Feature quickstart and browser verification steps are included. |

## Project Structure

### Documentation (this feature)

```text
specs/014-credential-flow/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- credential-flow.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/web/src/features/settings/
|-- credentials-api.ts
|-- use-credentials.ts
|-- credential-toasts.test.ts
`-- components/
    |-- add-credential-dialog.tsx
    |-- add-credential-dialog.test.tsx
    |-- credential-management.tsx
    |-- credential-management.test.tsx
    |-- credentials-settings-tab.tsx
    `-- credentials-settings-tab.test.tsx

docs/design/ui-layout.md
```

**Structure Decision**: Implement only under the existing settings feature and update only credential-related design documentation. Existing backend and database directories remain untouched.

## Complexity Tracking

No constitution violations are planned.

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | No backend code in design artifacts. |
| Database scripts under `src/db` | N/A | No database artifacts in design. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Design excludes trading execution. |
| No raw secrets exposed | PASS | Contracts and quickstart avoid concrete secrets and require clearing form state. |
| Frontend code under `src/web/src` | PASS | Design targets `src/web/src/features/settings`. |
| Frontend config from `VITE_*` env vars | PASS | No config changes. |
| No production auth token logging | PASS | No logging added. |
| Frontend uses shared API client | PASS | Contracts bind to existing credential API helpers. |
| Frontend uses established UI library | PASS | Uses existing UI primitives. |
| Unit tests planned | PASS | Tasks will include red tests before production code. |
| FastAPI OpenAPI docs planned | N/A | No backend contracts changed. |
| Docs update planned | PASS | Design doc update included. |
| Demo or minimal runnable example planned | PASS | Quickstart included. |

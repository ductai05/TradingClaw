# Implementation Plan: TradingClaw UI/UX Integration Improvement Program

**Branch**: `016-tradingclaw-ui-program` | **Date**: 2026-06-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-tradingclaw-ui-program/spec.md`

**Planning Status**: Complete for audit, roadmap, phase plan, and tasks. Product implementation is gated on explicit Phase A approval.

## Summary

TradingClaw will be improved through seven reviewable phases: auth/docs/password flows, settings/avatar/provider/notifications, bot and journal modals, market workspace, dashboard real data, ML integration/mock removal, and backend/frontend plus database audits. The plan preserves existing frontend architecture and backend safety constraints, removes misleading states, and defers contract or schema changes until audits document the gap and implementation plan.

## Technical Context

**Language/Version**: TypeScript with React 19 and Vite for frontend. Python 3.12+ and FastAPI for backend work if approved.

**Primary Dependencies**: shadcn/ui, Radix UI, TailwindCSS 4, lucide-react, TanStack Query, Supabase JS, axios shared API client, lightweight-charts, FastAPI, Pydantic, pytest.

**Storage**: Supabase/PostgreSQL for current backend profile, credentials, agent results, audit logs, and existing/planned tables. In-memory backend storage for current bot simulations. Browser localStorage for current explicit journal fallback and notification preferences. No database changes during planning.

**Testing**: Frontend Vitest and Testing Library, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`, Browser or Playwright QA. Backend pytest, route/OpenAPI tests, migration tests, and secret hygiene scans for backend phases if approved.

**Target Platform**: Full-stack web application running locally with Vite frontend and FastAPI backend.

**Project Type**: Full-stack trading web application with simulation/Testnet boundaries.

**Performance Goals**:

- Auth, settings, bots, journal, and dashboard interactions complete without visible layout shift at 375px, 768px, 1024px, and 1440px.
- Market chart interactions remain responsive during pan, zoom, resize, and stream updates.
- Backend and ML status checks must use timeouts and show slow/pending state before error state.

**Constraints**:

- No product code during planning.
- No live trading.
- No hardcoded external endpoints, Supabase keys, provider keys, ML keys, credentials, passwords, JWTs, or secrets.
- All frontend runtime config comes from `VITE_*`.
- All frontend HTTP calls go through `src/web/src/lib/api-client.ts`.
- Market WebSocket usage goes through `src/web/src/lib/websocket-client.ts`.
- No new UI library unless a later plan proves current shadcn/ui, Radix UI, TailwindCSS, and current components cannot satisfy the requirement.

**Scale/Scope**: Seven implementation phases with independent acceptance criteria and validation gates. Phase A is recommended first.

**Trading Safety**: `LIVE_TRADING_ENABLED=false` remains default. All order and bot behavior in this program remains simulation, sandbox, Testnet, dry-run, or paper-trading scope. Live trading requires a separate approved spec and guard chain.

**Secret Handling**: Raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, ML API keys, provider keys, passwords, and tokens must not be exposed in source, responses, browser storage, logs, docs, demos, Bruno files, screenshots, or toasts.

**FastAPI/OpenAPI Contract**: Backend work is not approved in this planning task. Future backend phases must define request models, response models, error models, auth requirements, OpenAPI examples, unit tests, docs, and demos before implementation completion.

**Frontend Discipline**: Frontend code stays under `src/web/src`. UI uses existing shadcn/ui, Radix UI, TailwindCSS, lucide icons, shared components, and existing CSS variables. API calls use the shared API client with loading, empty, error, unauthorized, stale, disabled, success, and retry states.

## Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | No backend product code in planning. Future backend targets stay under `src/apps`. |
| Database scripts under `src/db` | PASS | No database changes in planning. Future scripts stay under `src/db`. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No live trading scope. |
| No raw secrets exposed | PASS | ML deployment examples were reviewed but secret values are not repeated in generated artifacts. |
| Frontend code under `src/web/src` | PASS | No frontend product code in planning. Future targets stay under `src/web/src`. |
| Frontend config from `VITE_*` env vars | PASS | Required in spec and tasks. |
| No production auth token logging | PASS | Required in spec and tasks. |
| Frontend uses shared API client | PASS | Required in spec and tasks. |
| Frontend uses established UI library | PASS | No new UI library planned. |
| Unit tests planned | PASS | Each implementation phase lists tests. |
| FastAPI OpenAPI docs planned | PASS | Required for backend phases. |
| Docs update planned | PASS | Audit, roadmap, backend docs, frontend README, quickstart tasks included. |
| Demo or minimal runnable example planned | PASS | Quickstart and backend demo updates planned for implementation phases. |

## Project Structure

### Documentation

```text
docs/design/
|-- tradingclaw-ui-review.md
|-- tradingclaw-ui-roadmap.md
|-- backend-frontend-api-gap-audit.md      # Phase G implementation target
`-- database-schema-persistence-audit.md  # Phase G implementation target

specs/016-tradingclaw-ui-program/
|-- spec.md
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   |-- frontend-backend-contracts.md
|   `-- ml-service-contract.md
|-- checklists/
|   `-- requirements.md
`-- tasks.md
```

### Source Code Targets For Future Phases

```text
src/web/src/
|-- app-routes.tsx
|-- layouts/
|-- components/
|-- features/auth/
|-- features/docs/
|-- features/settings/
|-- features/profile/
|-- features/bots/
|-- features/journal/
|-- features/market/
|-- features/dashboard/
|-- features/reports/
`-- lib/

src/apps/
|-- api/routes/
|-- schemas/
|-- services/
|-- external/
`-- tests/

src/db/
`-- future migrations only after Phase G audit approval
```

**Structure Decision**: Reuse feature-local frontend modules for page-specific flows and shared components only for cross-feature shell, toast, status, avatar, and docs patterns. Backend routes/services are introduced only when a phase explicitly approves contract changes.

## Phase 0 Research Summary

Detailed decisions are in [research.md](./research.md).

- Keep current frontend stack and shared clients.
- Use backend-mediated ML integration only.
- Treat avatar, provider configuration, portfolio, journal persistence, funding rate, and ML output as contract gaps until audited.
- Preserve explicit mock mode and remove mock data only after verified real replacements.
- Use existing bot simulation endpoints and move wizard into a modal rather than rebuilding it.
- Use existing market chart improvements and add measured interaction work.

## Phase 1 Design Summary

Detailed entities are in [data-model.md](./data-model.md). Contracts are in [contracts/](./contracts/). Browser and validation scenarios are in [quickstart.md](./quickstart.md).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | Not applicable | Constitution gates pass. |

## Tooling Notes

- `.specify/extensions/git/scripts/powershell/create-new-feature.ps1` and `.specify/scripts/powershell/create-new-feature.ps1` failed in this repo path because the scripts use non-literal `Set-Location` with a bracketed path.
- Bash fallback was unavailable in the local environment.
- The feature branch and artifacts were created manually following Spec Kit naming and template rules.

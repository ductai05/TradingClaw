# Implementation Plan: AI / LLM Settings

**Branch**: `tier2/llm-settings` | **Date**: 2026-06-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-llm-settings/spec.md`

**Command Notes**: `speckit.git.feature` failed in this Windows bracketed-path worktree because the extension script resolved `.specify` as the project root and loaded a fallback helper without `Get-RepoRoot`. `setup-plan.ps1` required `SPECIFY_FEATURE_DIRECTORY=specs/014-llm-settings`; it then created this plan path but did not copy the template. This plan is the manual equivalent required by the Spec Kit workflow.

## Summary

Add a frontend-only AI / LLM Settings tab under the existing Settings page. The tab provides provider configuration, usage limit controls, dashboard cards, utilization state, manual refresh, and a usage log. Credential persistence is attempted only through the shared API client boundary, but current backend validation accepts only `binance` and `binance_testnet`, so LLM provider secrets must remain unsaved mock or gap-state UI. Usage metrics use explicit mock data or empty states because no usage read API exists for `llm_token_logs`.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite 8 for frontend. Python 3.12+ and FastAPI are existing backend context only; this feature adds no backend Python code.

**Primary Dependencies**: React, Vite, TanStack Query, lucide-react, shadcn/ui style primitives, Radix/Base UI components, TailwindCSS, existing `api` shared client.

**Storage**: No new persistence. Provider key inputs are cleared after save attempts. Mock UI state lives in React component state only. Existing backend table `exchange_credentials` is constrained to `binance` and `binance_testnet`, so LLM provider keys cannot be persisted by this feature.

**Testing**: Frontend unit and component tests with Vitest, jsdom, Testing Library, and existing API mock utilities. Required validation commands are `npm run build` and `npm test -- --passWithNoTests` under `src/web`.

**Target Platform**: Frontend web application at `/settings`.

**Project Type**: Full-stack web application, frontend-only implementation slice.

**Performance Goals**: The AI / LLM tab should render within the existing Settings page budget and avoid polling. Manual refresh must complete instantly for mock data and must not block tab interaction.

**Constraints**: No backend Python APIs, no database migrations, no SQL changes, no hardcoded runtime config, no raw secret display, no localStorage for real provider secrets, no production token logging, no Settings refactor outside the new tab and content rendering.

**Scale/Scope**: One Settings tab with four feature components and tests. Usage log may render a small local table because the parallel UI redesign DataTable is not guaranteed to exist on this branch.

**Trading Safety**: This feature is not a trading execution feature. `LIVE_TRADING_ENABLED=false` remains unchanged and no order, sandbox, paper, or live trading behavior is added.

**Secret Handling**: Provider API keys are accepted only in password fields, never logged, never displayed in full, never stored in localStorage, and cleared after save attempts. UI may show masked status such as provider configured locally, but not raw values.

**FastAPI/OpenAPI Contract**: No new HTTP endpoints, schemas, route models, or OpenAPI updates. Existing credential endpoints reject LLM provider names, which is documented as a backend gap.

**Frontend Discipline**: Application code stays under `src/web/src`. Existing `VITE_API_URL` handling remains in `src/web/src/lib/api-client.ts`. API calls use the shared `api` client via `src/web/src/features/settings/llm-api.ts`. UI uses existing Button, Input, Select, Progress, Badge, GlassSurface, EmptyState, ErrorState, Skeleton, and lucide icons.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | No backend code is added. Existing backend files were read only for constraints. |
| Database scripts under `src/db` | N/A | No database changes. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading configuration is changed. |
| No raw secrets exposed | PASS | Password inputs, input clearing, no localStorage secret storage, no key logging. |
| Frontend code under `src/web/src` | PASS | New API and component code will live under `src/web/src/features/settings`. |
| Frontend config from `VITE_*` env vars | PASS | Existing shared client already requires `VITE_API_URL`; no new runtime config is added. |
| No production auth token logging | PASS | Feature adds no token logging. |
| Frontend uses shared API client | PASS | LLM credential attempt helper will call existing `api.put`. |
| Frontend uses established UI library | PASS | Use current UI primitives and lucide Brain icon. |
| Unit tests planned | PASS | Frontend component and API tests are planned. |
| FastAPI OpenAPI docs planned | N/A | No new HTTP feature. |
| Docs update planned | PASS | Update `docs/design/ui-layout.md` Appendix A/B only for AI / LLM Settings. |
| Demo or minimal runnable example planned | PASS | Feature quickstart documents `/settings?tab=llm` and Browser verification flow. |

## Project Structure

### Documentation (this feature)

```text
specs/014-llm-settings/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- llm-settings-ui.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/web/src/features/settings/
|-- llm-api.ts
|-- llm-api.test.ts
|-- settings-page.tsx
|-- settings-page.test.tsx
`-- components/
    |-- llm-provider-config.tsx
    |-- llm-provider-config.test.tsx
    |-- llm-usage-limits.tsx
    |-- llm-usage-limits.test.tsx
    |-- llm-usage-dashboard.tsx
    |-- llm-usage-dashboard.test.tsx
    |-- llm-usage-log.tsx
    |-- llm-usage-log.test.tsx
    |-- llm-settings-tab.tsx
    `-- llm-settings-tab.test.tsx

docs/design/ui-layout.md
```

**Structure Decision**: Keep the existing Settings page and add only the `llm` tab, import Brain, and render a new `LLMSettingsTab`. Put feature-specific API helpers and tests under the existing settings feature folder. Use a small local usage table because `DataTable` is listed as missing in `docs/design/ui-layout.md`.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design & Contracts

See [data-model.md](data-model.md), [contracts/llm-settings-ui.md](contracts/llm-settings-ui.md), and [quickstart.md](quickstart.md).

### Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | Design remains frontend-only. |
| Database scripts under `src/db` | N/A | No SQL or migrations. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading behavior. |
| No raw secrets exposed | PASS | UI contract requires password input, clearing, no logging, no localStorage secrets. |
| Frontend code under `src/web/src` | PASS | All planned code paths are under `src/web/src/features/settings`. |
| Frontend config from `VITE_*` env vars | PASS | Shared client remains the only API boundary. |
| No production auth token logging | PASS | No token logging tasks planned. |
| Frontend uses shared API client | PASS | `llm-api.ts` wraps existing credential endpoints through `api`. |
| Frontend uses established UI library | PASS | Existing component stack. |
| Unit tests planned | PASS | Tests cover tab, API helper, provider config, limits, dashboard, usage log, and empty states. |
| FastAPI OpenAPI docs planned | N/A | No HTTP endpoint changes. |
| Docs update planned | PASS | UI layout appendix update. |
| Demo or minimal runnable example planned | PASS | Quickstart plus Browser screenshots. |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |

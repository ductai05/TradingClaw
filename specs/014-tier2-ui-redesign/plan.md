# Implementation Plan: TradingClaw Tier 2 UI Redesign

**Branch**: `tier2/ui-redesign` | **Date**: 2026-06-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-tier2-ui-redesign/spec.md`

## Summary

Redesign the Tier 2 Bots, Alerts, Journal, and Settings surfaces using the existing TradingClaw frontend shell and component stack. The implementation will add reusable shared controls first, then apply them to page-level behavior without changing credential creation, LLM settings, reports data, or backend contracts owned by other parallel tasks.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite 8

**Primary Dependencies**: React Router, TanStack Query, lucide-react, shadcn/ui primitives, Radix UI primitives, TailwindCSS utilities, Vitest, Testing Library

**Storage**: Existing API-backed data for bot simulations, alerts, profile, and credentials. Journal entries remain in browser localStorage because no journal backend API is in scope.

**Testing**: `npm run build` and `npm test -- --passWithNoTests` from `src/web`; focused Vitest and Testing Library tests for shared controls and page behaviors.

**Target Platform**: TradingClaw frontend app served by Vite.

**Project Type**: Frontend web application.

**Performance Goals**: Filtering and view toggles update immediately for local datasets; page layouts remain stable with no horizontal overflow at mobile, tablet, and desktop widths.

**Constraints**: Parallel Tier 2 scope boundaries must be preserved. No AI or LLM settings tab, no Add Credential dialog implementation, no Reports mock-data replacement, no hardcoded browser secrets, and no production auth-token logging.

**Scale/Scope**: Four feature pages, five shared components, local sample or API-backed display datasets, and Browser verification across seven required screenshots.

**Trading Safety**: This is frontend UI scope only. Real trading remains disabled by default and no live execution behavior is introduced.

**Secret Handling**: No raw API keys, JWTs, Fernet keys, exchange credentials, or tokens will be added to source, logs, docs, tests, demos, or screenshots. Existing credential surfaces remain masked.

**FastAPI/OpenAPI Contract**: N/A. No HTTP endpoint or backend contract changes are planned.

**Frontend Discipline**: Frontend code stays under `src/web/src/`. Existing API-backed data continues through shared clients and existing hooks. UI uses existing shadcn/ui, Radix UI, TailwindCSS, GlassSurface, PageHeader, EmptyState, ErrorState, and skeleton conventions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend application code planned |
| Database scripts under `src/db` | N/A | No database scripts planned |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading execution code changed |
| No raw secrets exposed | PASS | Existing credential masking remains, no new secrets |
| Frontend code under `src/web/src` | PASS | All source changes planned under frontend root |
| Frontend config from `VITE_*` env vars | PASS | No new configuration values planned |
| No production auth token logging | PASS | No token logging planned |
| Frontend uses shared API client | PASS | Existing hooks and client-backed flows are preserved |
| Frontend uses established UI library | PASS | shadcn/ui, Radix UI, TailwindCSS, and existing shared components |
| Unit tests planned | PASS | Tests planned for shared controls and page behaviors |
| FastAPI OpenAPI docs planned | N/A | No HTTP endpoint work |
| Docs update planned | PASS | `docs/design/ui-layout.md` Appendix A and B updates |
| Demo or minimal runnable example planned | PASS | Feature quickstart covers local run and Browser verification |

## Project Structure

### Documentation (this feature)

```text
specs/014-tier2-ui-redesign/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- ui-behavior.md
|-- checklists/
|   `-- requirements.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/web/src/components/shared/
|-- card-skeleton.tsx
|-- data-table.tsx
|-- filter-bar.tsx
|-- status-badge.tsx
|-- view-mode-toggle.tsx
`-- tier2-ui-redesign.test.tsx

src/web/src/features/bots/
|-- index.tsx
|-- bots-page.test.tsx
`-- components/bot-card.tsx

src/web/src/features/alerts/
|-- index.tsx
|-- alerts-page.test.tsx
`-- components/alert-limit-controls.tsx

src/web/src/features/journal/
|-- index.tsx
|-- journal-storage.ts
|-- journal-page.test.tsx
|-- journal-storage.test.ts
`-- components/

src/web/src/features/settings/
|-- settings-page.tsx
|-- settings-page.test.tsx
`-- components/

docs/design/ui-layout.md
```

**Structure Decision**: Shared display and control primitives go under `src/web/src/components/shared` because this directory already owns cross-feature UI primitives such as PageHeader, EmptyState, ErrorState, GlassSurface, and skeletons. Page-specific composition remains in each feature directory to minimize conflicts with parallel Tier 2 branches.

## Complexity Tracking

No constitution violations require justification.

## Phase 0 Research

See [research.md](./research.md).

## Phase 1 Design

See [data-model.md](./data-model.md), [contracts/ui-behavior.md](./contracts/ui-behavior.md), and [quickstart.md](./quickstart.md).

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend application code planned |
| Database scripts under `src/db` | N/A | No database scripts planned |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No trading execution code changed |
| No raw secrets exposed | PASS | Existing credential masking and redaction boundaries retained |
| Frontend code under `src/web/src` | PASS | Planned code paths are under frontend root |
| Frontend config from `VITE_*` env vars | PASS | No new config values |
| No production auth token logging | PASS | No token logging |
| Frontend uses shared API client | PASS | Existing API hooks remain the only API-backed data path |
| Frontend uses established UI library | PASS | Existing UI primitives and Tailwind utilities |
| Unit tests planned | PASS | Shared component and page behavior tests included |
| FastAPI OpenAPI docs planned | N/A | No HTTP endpoint work |
| Docs update planned | PASS | Appendix A/B update planned |
| Demo or minimal runnable example planned | PASS | Quickstart planned |

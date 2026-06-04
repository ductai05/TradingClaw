# Implementation Plan: Tier 2 Integration

**Branch**: `015-tier2-integration` | **Date**: 2026-06-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/015-tier2-integration/spec.md`

**Command Note**: `.specify/scripts/powershell/setup-plan.ps1 -Json` resolved the correct feature paths but warned that the plan template was not found in this bracketed Windows workspace path. This file manually follows `.specify/templates/plan-template.md`.

## Summary

Integrate the four Tier 2 worktrees into one frontend release branch while preserving each feature's intended behavior: Credential Flow, UI Redesign, Reports API Integration, and AI / LLM Settings. The merge strategy is sequential and conflict-focused: merge Credential Flow first to establish the credential behavior, merge UI Redesign second to add the shared visual system, merge Reports API third because it is mostly route-local, and merge LLM Settings last to resolve the final Settings tab set after the redesigned Settings shell exists.

The final application must expose `/bots`, `/alerts`, `/journal`, `/reports`, and `/settings`, keep `/profile` redirecting to `/settings?tab=profile`, provide Settings tabs for Profile, API Credentials, AI / LLM, Notifications, and Appearance, and consolidate shared UI components and design documentation.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite 8 for frontend integration. Python backend is unchanged.

**Primary Dependencies**: React Router, TanStack Query, Vitest, Testing Library, shadcn/ui-compatible local components, Radix UI primitives, TailwindCSS, lucide-react, shared frontend API client.

**Storage**: Existing backend credential persistence for exchange credentials, browser localStorage for existing Journal and preference behavior, explicit mock or empty states for Reports and LLM usage where backend data is unavailable. No new database storage is introduced.

**Testing**: Frontend build, lint, and test gates from `src/web`: `npm run build`, `npm run lint`, and `npm test -- --passWithNoTests`. Focused tests must cover Settings tab integration, credential add/rotate/delete, AI / LLM controls, Reports data states, shared UI components, route exposure, and responsive layout expectations.

**Target Platform**: TradingClaw frontend app served locally through Vite, with protected app shell routes.

**Project Type**: Frontend integration within a full-stack web application.

**Performance Goals**: Route transitions and tab switching remain immediate for local UI state. Reports controlled responses render mapped data within 2 seconds after responses resolve. No merged page creates horizontal scrolling at 360 px, 768 px, or desktop widths.

**Constraints**: Preserve branch-local behavior while resolving conflicts in favor of the final integration spec. Do not add backend Python APIs, database migrations, SQL files, live trading, paper trading, sandbox order execution, order execution, hardcoded frontend config, raw secret output, or production auth-token logging.

**Scale/Scope**: Four source branches, five protected frontend routes, one Settings shell, one shared component library, one design appendix, and one validation pipeline.

**Trading Safety**: `LIVE_TRADING_ENABLED=false` remains the default. This integration is frontend UI and read-only reporting scope only. No live, testnet, sandbox, or paper order execution behavior is introduced.

**Secret Handling**: Raw API keys, secret keys, provider keys, auth tokens, Supabase keys, exchange credentials, JWT secrets, and browser-exposed secrets must not appear in rendered UI outside active password inputs, console logs, source examples, docs, demos, screenshots, URLs, localStorage, sessionStorage, or persistent frontend state.

**FastAPI/OpenAPI Contract**: N/A. This plan adds no backend HTTP endpoints, request models, response models, or OpenAPI schema updates. Reports consumes existing backend endpoints through the shared frontend API client.

**Frontend Discipline**: All frontend application code remains under `src/web/src/`. Frontend runtime configuration comes from `VITE_*` values. API calls use the shared frontend API client with loading and error states. UI uses the established shadcn/ui, Radix UI, TailwindCSS, lucide-react, and existing shared component conventions.

## Branch Merge Strategy

### Step 0 - Prepare the integration branch

1. Confirm current branch is `015-tier2-integration`.
2. Commit or otherwise checkpoint the integration spec and plan artifacts before source branch merges.
3. Record baseline validation state with `git status --short`, `cd src/web && npm test -- --passWithNoTests`, and `cd src/web && npm run build` if feasible.
4. Keep `.specify/feature.json` pointed at `specs/015-tier2-integration` throughout the integration.

### Step 1 - Merge Credential Flow

Command intent: `git merge --no-ff tier2/credential-flow`

Reasoning: Credential Flow establishes the functional Credentials behavior before UI Redesign modifies the same tab's layout. It introduces the Add Credential dialog, credential add operation semantics, rotate/delete state refinements, and toast updates.

Expected conflicts:

| File | Conflict Type | Resolution Guideline |
| --- | --- | --- |
| `.specify/feature.json` | Generated metadata | Keep `{"feature_directory":"specs/015-tier2-integration"}`. Do not retain `specs/014-credential-flow`. |
| `AGENTS.md` | Current-plan pointer | Keep the pointer to `specs/015-tier2-integration/plan.md`. Do not point to any 014 plan. |
| `docs/design/ui-layout.md` | Appendix A/B additions | Preserve Credential Flow additions for `AddCredentialDialog`, `CredentialManagement`, and `CredentialConfirmDialog`, but mark them once in the final consolidated appendix. |

Expected non-conflicting additions and edits:

- `src/web/src/features/settings/components/add-credential-dialog.tsx`
- `src/web/src/features/settings/components/add-credential-dialog.test.tsx`
- `src/web/src/features/settings/components/credential-management.tsx`
- `src/web/src/features/settings/components/credential-management.test.tsx`
- `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- `src/web/src/features/settings/components/credentials-settings-tab.test.tsx`
- `src/web/src/features/settings/use-credentials.ts`
- `src/web/src/features/settings/credential-toasts.test.ts`
- `src/web/src/components/shared/toast-events.tsx`
- `specs/014-credential-flow/**`

Post-merge checks:

- Run focused credential tests if available.
- Confirm no credential secret appears in tests, docs, local storage helpers, or console logging.
- Confirm add, rotate, delete, loading, error, retry, and masked metadata states remain represented.

### Step 2 - Merge UI Redesign

Command intent: `git merge --no-ff tier2/ui-redesign`

Reasoning: UI Redesign creates the shared component library and redesigns Bots, Alerts, Journal, and Settings. Merging it after Credential Flow allows the final Credentials tab to combine behavior and visual polish.

Expected conflicts:

| File | Conflict Type | Resolution Guideline |
| --- | --- | --- |
| `.specify/feature.json` | Generated metadata | Keep `specs/015-tier2-integration`. |
| `AGENTS.md` | Current-plan pointer | Keep `specs/015-tier2-integration/plan.md`. |
| `docs/design/ui-layout.md` | Appendix A/B additions and status changes | Consolidate Credential Flow and UI Redesign entries. `FilterBar`, `DataTable`, `StatusBadge`, `ViewModeToggle`, `CardSkeleton`, credential components, and page updates must appear once as implemented. Remove contradictory missing entries for implemented components. |
| `src/web/src/features/settings/components/credentials-settings-tab.tsx` | Functional conflict | Keep Credential Flow's Add Credential dialog and mutation semantics. Apply UI Redesign's polished information panels, spacing, responsive grid, and copy where it does not disable add. Remove `notifyCredentialAddUnavailable` for final integrated behavior. |

Expected integration edits after textual conflict resolution:

- `src/web/src/features/settings/settings-page.tsx`: keep UI Redesign's `tabFromSearch`, query-param replacement, `aria-current`, responsive tab rail, and polished shell.
- `src/web/src/features/settings/settings-page.test.tsx`: keep redesigned tab/state assertions, but do not keep the assertion that AI or LLM tabs are absent because that is branch-local scope.
- Shared components from `src/web/src/components/shared/` become the preferred primitives for later reports and LLM table/log views where behavior fits.

Expected non-conflicting additions and edits:

- `src/web/src/components/shared/card-skeleton.tsx`
- `src/web/src/components/shared/data-table.tsx`
- `src/web/src/components/shared/filter-bar.tsx`
- `src/web/src/components/shared/status-badge.tsx`
- `src/web/src/components/shared/view-mode-toggle.tsx`
- `src/web/src/components/shared/tier2-ui-redesign.test.tsx`
- Bots, Alerts, Journal, Profile, Notifications, and Appearance page/component edits
- `specs/014-tier2-ui-redesign/**`

Post-merge checks:

- Run focused shared UI, Bots, Alerts, Journal, and Settings tests.
- Inspect Settings Credentials manually in code to confirm the Add Credential button opens the dialog, not an unavailable toast.
- Confirm local Journal storage malformed-data fallback remains intact.

### Step 3 - Merge Reports API

Command intent: `git merge --no-ff tier2/reports-api`

Reasoning: Reports API is mostly route-local and can merge after the shared UI library exists. Its `DataTable` or state surfaces should be reviewed against the shared components introduced by UI Redesign.

Expected conflicts:

| File | Conflict Type | Resolution Guideline |
| --- | --- | --- |
| `.specify/feature.json` | Generated metadata | Keep `specs/015-tier2-integration`. |
| `AGENTS.md` | Current-plan pointer | Keep `specs/015-tier2-integration/plan.md`. |
| `docs/design/ui-layout.md` | Appendix A/B additions | Preserve Reports API notes for real data hooks, period selector, explicit mock mode, loading states, empty states, and sentiment gap. Merge them into the consolidated Tier 2 appendix without duplicating shared components. |

Expected integration checkpoints:

| File | Checkpoint | Guideline |
| --- | --- | --- |
| `src/web/src/features/reports/components/signal-history-table.tsx` | Shared table compatibility | Use `DataTable` if it satisfies the signal history behavior. If not, document the local-table exception in the integration plan or tasks. |
| `src/web/src/features/reports/components/period-selector.tsx` | Shared controls compatibility | Use shared select/button conventions and keep all period options: This Week, Last Week, This Month, Custom. |
| `src/web/src/vite-env.d.ts` | Runtime typing | Preserve additive `VITE_USE_MOCK_DATA` typing. Do not hardcode API URLs or secrets. |
| `src/web/src/features/reports/index.tsx` | Route behavior | Preserve explicit real-mode states and mock-mode behavior. No silent fallback in real mode. |

Expected non-conflicting additions and edits:

- `src/web/src/features/reports/api/**`
- Reports component and type updates
- `src/web/src/features/reports/reports-page.test.tsx`
- `src/web/src/vite-env.d.ts`
- `specs/014-reports-api/**`

Post-merge checks:

- Run focused Reports API tests.
- Verify real mode and `VITE_USE_MOCK_DATA=true` mode are distinguishable.
- Confirm Reports page still renders under the existing `/reports` route.

### Step 4 - Merge LLM Settings

Command intent: `git merge --no-ff tier2/llm-settings`

Reasoning: LLM Settings modifies the same Settings shell as UI Redesign, so it should merge after the redesigned Settings shell is established. This final step creates the integrated Settings tab set.

Expected conflicts:

| File | Conflict Type | Resolution Guideline |
| --- | --- | --- |
| `.specify/feature.json` | Generated metadata | Keep `specs/015-tier2-integration`. |
| `AGENTS.md` | Current-plan pointer | Keep `specs/015-tier2-integration/plan.md`. |
| `docs/design/ui-layout.md` | Appendix A/B additions | Preserve LLM component entries and backend-gap notes. Reconcile `DataTable` status with UI Redesign and Reports decisions. |
| `src/web/src/features/settings/settings-page.tsx` | Settings tab set | Start from UI Redesign's responsive shell, `tabFromSearch`, query-param handling, `aria-current`, and polished navigation. Add `Brain`, `LLMSettingsTab`, `llm` tab id, and `AI / LLM` tab rendering. The final `SettingsTab` union is `profile | credentials | llm | notifications | appearance`. |
| `src/web/src/features/settings/settings-page.test.tsx` | Conflicting expectations | Combine UI Redesign state/navigation tests with LLM direct-tab tests. Replace any assertion that AI or LLM is absent with assertions that AI / LLM is present and reachable by click and `/settings?tab=llm`. |

Expected integration checkpoints:

| File | Checkpoint | Guideline |
| --- | --- | --- |
| `src/web/src/features/settings/components/llm-usage-log.tsx` | Shared table compatibility | Prefer `DataTable` when it meets sorting/filtering/table accessibility needs. If keeping local table, document why. |
| `src/web/src/features/settings/llm-api.ts` | Shared client and credential boundary | Confirm calls use the shared API client and show explicit unsupported provider states when backend rejects non-exchange provider names. |
| `src/web/src/features/settings/components/llm-provider-config.tsx` | Secret handling | Password field only, no full provider key display, clear raw input after save or failed-save handling. |

Shared component decision:

- `src/web/src/features/reports/components/signal-history-table.tsx` keeps local expandable row markup because it renders inline XAI explanation panels beneath selected rows. The current shared `DataTable` supports static cells and row click handling but does not provide an expanded detail-row slot.
- `src/web/src/features/settings/components/llm-usage-log.tsx` uses the shared `DataTable` because its filter and sort controls are outside the table and its rows are static token and cost metadata.

Expected non-conflicting additions:

- `src/web/src/features/settings/components/llm-provider-config.tsx`
- `src/web/src/features/settings/components/llm-settings-tab.tsx`
- `src/web/src/features/settings/components/llm-usage-dashboard.tsx`
- `src/web/src/features/settings/components/llm-usage-limits.tsx`
- `src/web/src/features/settings/components/llm-usage-log.tsx`
- Matching LLM tests
- `src/web/src/features/settings/llm-api.ts`
- `src/web/src/features/settings/llm-api.test.ts`
- `specs/014-llm-settings/**`

Post-merge checks:

- Run focused Settings and LLM tests.
- Confirm `/settings?tab=llm` activates the AI / LLM tab.
- Confirm provider secrets are not stored in browser storage or logged.

## Conflict Inventory Summary

### Direct textual conflicts expected

| File | Branches | Final Rule |
| --- | --- | --- |
| `.specify/feature.json` | All four | Always keep `specs/015-tier2-integration`. |
| `AGENTS.md` | All four | Point SPECKIT block to `specs/015-tier2-integration/plan.md`. |
| `docs/design/ui-layout.md` | All four | Consolidate Appendix A/B into one Tier 2 status. No duplicate implemented/missing component statuses. |
| `src/web/src/features/settings/components/credentials-settings-tab.tsx` | Credential Flow, UI Redesign | Keep add/rotate/delete behavior from Credential Flow and visual polish from UI Redesign. |
| `src/web/src/features/settings/settings-page.tsx` | UI Redesign, LLM Settings | Keep UI Redesign shell and query-param logic, add AI / LLM tab from LLM Settings. |
| `src/web/src/features/settings/settings-page.test.tsx` | UI Redesign, LLM Settings | Keep state and polish coverage, add LLM tab coverage, remove branch-local no-AI expectation. |

### Integration checkpoints without expected direct conflict

| Surface | Files | Final Rule |
| --- | --- | --- |
| App routes | `src/web/src/app-routes.tsx`, `src/web/src/App.test.tsx` | Verify `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, and `/profile` redirect remain exposed. |
| Shell layout | `src/web/src/layouts/root-layout.tsx`, `sidebar.tsx`, `topbar.tsx`, `bottom-nav.tsx` | Verify navigation remains readable, protected routes render in the outlet, and mobile bottom nav remains stable. |
| Global styles | `src/web/src/index.css`, `src/web/src/App.css` | Preserve design tokens and prevent layout overflow. Remove stale Vite demo styling only if proven unused by current app. |
| Shared components | `src/web/src/components/shared/*` | Prefer UI Redesign shared primitives for filters, badges, view toggles, data tables, and skeletons. |
| Runtime env typing | `src/web/src/vite-env.d.ts` | Preserve `VITE_USE_MOCK_DATA` typing and existing `VITE_*` conventions. |
| Toast events | `src/web/src/components/shared/toast-events.tsx` | Preserve credential success/error events and existing settings/profile toasts. |

## Verification Pipeline

Run the pipeline after each merge step where feasible, and always after all four merges:

```powershell
git status --short
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm run lint
npm test -- --passWithNoTests
npm run build
```

Focused checks during conflict resolution:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test -- settings-page -- --passWithNoTests
npm test -- credentials -- --passWithNoTests
npm test -- llm -- --passWithNoTests
npm test -- reports -- --passWithNoTests
npm test -- tier2-ui-redesign -- --passWithNoTests
```

Manual and browser verification:

1. Start the frontend dev server from `src/web`.
2. Verify `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, `/settings?tab=credentials`, and `/settings?tab=llm`.
3. Capture screenshots for Bots, Alerts, Journal, Reports, Settings Profile, Settings Credentials, Settings AI / LLM, Settings Notifications, and Settings Appearance.
4. Check 360 px, 768 px, and desktop widths for horizontal scrolling and overlapping controls.
5. Inspect browser console during credential and LLM interactions for absence of raw secrets and auth tokens.
6. Search source and docs for accidental secret examples or stale branch-local guidance.

Recommended audit commands:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw'
rg -n "014-(credential-flow|tier2-ui-redesign|reports-api|llm-settings)/plan\.md" AGENTS.md
rg -n "notifyCredentialAddUnavailable|AI / LLM.*absent|LLM.*absent|Add Credential still uses the existing unavailable-flow toast" src/web/src docs/design/ui-layout.md
rg -n "sk_live|sk-[A-Za-z0-9]|SUPABASE_SERVICE|JWT_SECRET|FERNET|api[_-]?key.*[=:]" src/web/src docs specs
```

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend application code is planned. |
| Database scripts under `src/db` | N/A | No database scripts or migrations are planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Integration does not modify trading execution or defaults. |
| No raw secrets exposed | PASS | Secret hygiene is an explicit conflict-resolution and verification requirement. |
| Frontend code under `src/web/src` | PASS | All frontend source integration remains under approved root. |
| Frontend config from `VITE_*` env vars | PASS | Reports mock mode and existing API config use `VITE_*`; no hardcoded browser config. |
| No production auth token logging | PASS | No token logging is planned. |
| Frontend uses shared API client | PASS | Credential, Reports, and LLM API helpers must use the shared client. |
| Frontend uses established UI library | PASS | Integration keeps shadcn/ui-compatible components, Radix UI primitives, TailwindCSS, and lucide icons. |
| Unit tests planned | PASS | Focused and full frontend tests are required after merges. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP contracts are added. |
| Docs update planned | PASS | `docs/design/ui-layout.md`, this plan, quickstart, and source 014 specs remain aligned. |
| Demo or minimal runnable example planned | PASS | Quickstart and browser verification define the runnable demo path. |

## Project Structure

### Documentation (this feature)

```text
specs/015-tier2-integration/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- integration-merge-contract.md
|-- checklists/
|   `-- requirements.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/web/src/
|-- app-routes.tsx
|-- vite-env.d.ts
|-- index.css
|-- components/
|   |-- shared/
|   `-- ui/
|-- features/
|   |-- alerts/
|   |-- bots/
|   |-- journal/
|   |-- reports/
|   `-- settings/
`-- layouts/

docs/design/ui-layout.md
AGENTS.md
.specify/feature.json
specs/014-credential-flow/
specs/014-tier2-ui-redesign/
specs/014-reports-api/
specs/014-llm-settings/
```

**Structure Decision**: This is an integration feature, not a new product module. New source files come from the four Tier 2 branches and remain in their existing frontend feature or shared-component directories. Integration-specific documentation stays under `specs/015-tier2-integration`.

## Phase 0: Research Summary

See [research.md](./research.md).

Resolved decisions:

- Use sequential branch merges in the order Credential Flow, UI Redesign, Reports API, LLM Settings.
- Treat UI Redesign's no-AI/no-add-credential exclusions as branch-local parallel-work guards.
- Keep final Settings query-param navigation from UI Redesign and add the LLM tab from LLM Settings.
- Use shared Tier 2 components where they fit and document justified page-local exceptions.
- Keep Reports explicit mock mode and real-mode failure states separate.

## Phase 1: Design and Contracts Summary

Design artifacts:

- [data-model.md](./data-model.md)
- [contracts/integration-merge-contract.md](./contracts/integration-merge-contract.md)
- [quickstart.md](./quickstart.md)

## Constitution Check After Design

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | Design remains frontend integration only. |
| Database scripts under `src/db` | N/A | No SQL or migrations. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Merge contract forbids trading execution changes. |
| No raw secrets exposed | PASS | Data model and contract include secret lifecycle requirements. |
| Frontend code under `src/web/src` | PASS | Source layout keeps frontend files under approved root. |
| Frontend config from `VITE_*` env vars | PASS | Runtime config contract requires `VITE_*`. |
| No production auth token logging | PASS | Verification includes console and source audit. |
| Frontend uses shared API client | PASS | Contract requires shared client for Credential, Reports, and LLM API access. |
| Frontend uses established UI library | PASS | Shared component contract aligns with current UI stack. |
| Unit tests planned | PASS | Quickstart and pipeline define focused and full tests. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP changes. |
| Docs update planned | PASS | Design appendix consolidation is required. |
| Demo or minimal runnable example planned | PASS | Quickstart defines browser verification path. |

## Complexity Tracking

No constitution violations require justification.

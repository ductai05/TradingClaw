# Implementation Plan: Frontend Correction Contracts

**Branch**: `011-frontend-polish-and-api-integration`

**Date**: 2026-06-02

**Spec**: `specs/011-frontend-polish-and-api-integration/spec.md`

**Canonical For This Workflow**: Yes. `plan.md` is a compatibility pointer for local Speckit helper scripts.

**Status**: Draft

**Input**: User request to plan the profile API contract correction, market workspace layout removal of `WatchlistSidebar`, stale stream toast suppression, notification preference persistence, and API Credentials UI/test updates.

## Summary

This correction slice updates existing frontend integration contracts without adding backend runtime code. The work changes the profile path contract to `/profiles/me`, removes the market `WatchlistSidebar` panel from the rendered workspace, keeps stale market stream state inline instead of emitting the `Market stream is stale.` toast, persists notification preferences to browser local storage, and standardizes credential terminology and add-action behavior.

The architectural approach is to keep all HTTP traffic behind the shared API client, all WebSocket traffic behind the shared WebSocket client, all user-facing feedback behind shared toast helpers, and all frontend implementation under `src/web/src`.

## Technical Context

**Language/Version**: TypeScript with React 19, Vite 8, and TailwindCSS 4.

**Primary Dependencies**: React Router, TanStack Query, Zustand, Axios through `src/web/src/lib/api-client.ts`, Sonner, shadcn/ui, Radix UI, TailwindCSS, lightweight-charts, Testing Library, and Vitest.

**Storage**: Notification preferences persist to `localStorage` under `tradingclaw-notification-preferences`. Profile and credential data remain server-backed through TanStack Query. Market stream state remains in component or hook state. Existing watchlist symbols can remain in the watchlist store if still needed by ticker/search flows, but the `WatchlistSidebar` panel is removed from the rendered workspace.

**Testing**: Frontend unit and component tests with Vitest and jsdom. HTTP calls use the existing Axios adapter mocks. WebSocket behavior uses fake WebSocket utilities and fake timers. No real network calls are introduced.

**Target Platform**: Vite frontend SPA under `src/web`.

**Project Type**: Frontend correction and integration contract update.

**Performance Goals**:

- Market workspace must remain usable without horizontal scrolling at 360 px, 768 px, and 1440 px.
- Notification preference initialization must be synchronous and not block settings rendering.
- WebSocket stale handling must update state without creating duplicate or noisy toast events.

**Constraints**:

- Frontend application code stays under `src/web/src`.
- API URLs, WebSocket URLs, Supabase values, and browser-exposed values continue to come from `VITE_*`.
- Auth tokens and raw API credentials must not be logged or rendered.
- All HTTP API calls continue through `src/web/src/lib/api-client.ts`.
- All browser WebSocket construction remains isolated in `src/web/src/lib/websocket-client.ts`.
- UI changes use the existing shadcn/ui, Radix UI, TailwindCSS, and shared component stack.

**Scale/Scope**: Targeted correction across profile API, market workspace, shared WebSocket stale behavior, settings notification preferences, credentials UI, and their tests.

**Trading Safety**: This is a frontend correction. `LIVE_TRADING_ENABLED=false` remains the default, and no live execution behavior is introduced.

**Secret Handling**: Credential UI continues to display masked values only. Notification preference storage contains boolean UI preferences only and must not store tokens, credentials, or account secrets.

**FastAPI/OpenAPI Contract**: No backend route implementation is planned. Frontend current-user profile calls must align with the existing backend router path `/profiles/me`.

**Frontend Discipline**: PASS. All changes are under `src/web/src`, use shared clients, avoid token logging, and keep established UI primitives.

## Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend implementation planned. |
| Database scripts under `src/db` | N/A | No database migration or SQL planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No live-trading behavior is touched. |
| No raw secrets exposed | PASS | Credential UI remains masked, and notification storage contains booleans only. |
| Frontend code under `src/web/src` | PASS | All components, helpers, and tests are in the approved frontend root. |
| Frontend config from `VITE_*` env vars | PASS | Existing runtime config boundaries are unchanged. |
| No production auth token logging | PASS | No token logging is introduced. |
| Frontend uses shared API client | PASS | Profile and credential calls remain behind shared API client wrappers. |
| Frontend uses established UI library | PASS | UI uses existing buttons, empty states, surfaces, and toast helpers. |
| Unit tests planned | PASS | Unit and component tests are listed below. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP route implementation planned. |
| Docs update planned | PASS | Spec, this plan, supporting contract notes, and checklist are updated. |
| Demo or minimal runnable example planned | PASS | Existing quickstart validation flow remains applicable with added targeted commands below. |

No constitution violations require complexity justification.

## Architectural Approach

### 1. Profile API Contract

Update the central endpoint source of truth in `src/web/src/lib/api-contracts.ts`:

```ts
profile: "/profiles/me"
```

Do not hardcode `/profiles/me` in feature code. `src/web/src/features/profile/profile-api.ts` continues to call `API_ENDPOINTS.profile` for `getProfile` and `updateProfile`.

Components affected:

- `src/web/src/lib/api-contracts.ts`
- `src/web/src/features/profile/profile-api.ts`
- `src/web/src/features/profile/use-profile.ts`
- `src/web/src/features/profile/profile-page.tsx`
- `src/web/src/features/settings/components/profile-settings-tab.tsx`

Test adaptations:

- Update `src/web/src/features/profile/profile-api.test.ts` to expect `API_ENDPOINTS.profile` equals `/profiles/me` through recorded get and patch requests.
- Add or adjust a guard assertion in `src/web/src/lib/api-client.test.ts` or `profile-api.test.ts` so the old API path `/profile` cannot silently return.
- Keep `/profile` as a frontend route in router tests. Only the API path changes.

### 2. Market Workspace Layout

Remove the rendered `WatchlistSidebar` panel from `src/web/src/features/market/components/market-workspace.tsx`. The primary layout becomes:

- Top `PriceTickerBar`.
- Header row with selected symbol, `SymbolInfoBar`, `SymbolSearch`, and `TimeframeSelector`.
- Full-bleed grid with `CandlestickChart` and `AiSignalPanel`.

The grid should use available space previously allocated to the sidebar:

- Desktop: chart takes the largest track, AI Signal Panel remains a secondary track.
- Tablet and mobile: chart and signal panel stack without horizontal scroll.
- No drawer, stacked panel, or alternate `WatchlistSidebar` instance is introduced.

Components affected:

- `src/web/src/features/market/components/market-workspace.tsx`
- `src/web/src/features/market/components/candlestick-chart.tsx`
- `src/web/src/features/market/components/ai-signal-panel.tsx`
- `src/web/src/features/market/components/price-ticker-bar.tsx`
- `src/web/src/features/market/stores/watchlist-store.ts`

Removal decision:

- Delete `watchlist-sidebar.tsx` and `watchlist-sidebar.test.tsx` if no remaining runtime import needs them.
- Keep `watchlist-store.ts` if `PriceTickerBar`, symbol selection, or future user preferences still use watchlist symbols.
- Do not remove market symbol search or ticker state unless a later spec explicitly removes watchlist data as a concept.

Test adaptations:

- Update `market-workspace.test.tsx` to assert the chart and AI Signal Panel are present and `WatchlistSidebar` content is absent.
- Remove or delete `watchlist-sidebar.test.tsx` if the component file is removed.
- Add responsive visual review for 360 px, 768 px, and 1440 px to confirm no horizontal scroll and no sidebar panel.

### 3. Stale Stream Warning Behavior

In `src/web/src/lib/websocket-client.ts`, stale timeout handling should call `options.onStatus("stale")` only. It must not call:

```ts
notifyStreamWarning("Market stream is stale.")
```

Error and exhausted reconnect warnings remain in scope:

- `Market stream connection failed.`
- `Market stream closed after reconnect attempts.`

Components affected:

- `src/web/src/lib/websocket-client.ts`
- `src/web/src/features/market/market-stream.ts`
- `src/web/src/features/market/hooks/use-market-stream.ts`
- `src/web/src/components/shared/toast-events.tsx` only if tests need toast helper coverage adjusted.

Test adaptations:

- Update `src/web/src/lib/websocket-client.test.ts` so stale timer tests expect `statuses` to contain `stale` and `notifyStreamWarning` not to be called with `Market stream is stale.`.
- Preserve tests proving socket errors and exhausted reconnects still emit warning toasts.
- Update `src/web/src/components/shared/toast-events.test.tsx` only if it directly asserts stale-stream wording.

### 4. Notification Preference Persistence

Notification preferences use local browser persistence with this exact key:

```ts
tradingclaw-notification-preferences
```

Recommended storage helper design:

- Add `NOTIFICATION_PREFERENCES_STORAGE_KEY`.
- Add `loadNotificationPreferences(storage = window.localStorage)`.
- Add `saveNotificationPreferences(preferences, storage = window.localStorage)`.
- Add a narrow parser or sanitizer that merges stored booleans with `defaultNotificationPreferences`.
- Treat missing, malformed, or incompatible stored values as defaults.

Settings page state flow:

1. Initialize preferences with `loadNotificationPreferences`.
2. Update local state when toggles change.
3. Persist either on each change or during `saveSettings`. Use one behavior consistently in tests. The preferred path is to persist on change so a refresh cannot drop a user toggle before the toast button is used.
4. Keep `notifySettingsSaved` for the explicit Save Settings action.

Namespace conflict resolution:

- Avoid importing both a type and component named `NotificationPreferences` into `settings-page.tsx`.
- Prefer a component alias:

```ts
import { NotificationPreferences as NotificationPreferencesPanel } from "./components/notification-preferences"
```

- Prefer a value type alias in schemas/helpers:

```ts
import type { NotificationPreferences as NotificationPreferenceValues } from "./types"
```

Components affected:

- `src/web/src/features/settings/settings-page.tsx`
- `src/web/src/features/settings/settings-schemas.ts`
- `src/web/src/features/settings/types.ts`
- `src/web/src/features/settings/components/notification-preferences.tsx`

Test adaptations:

- Extend `settings-preferences.test.ts` to cover load, save, malformed storage fallback, and default merge.
- Extend `settings-page.test.tsx` to verify preferences initialize from localStorage and persist after changing a toggle.
- Keep tests offline by using local fake storage or jsdom localStorage.

### 5. API Credentials Rename and Add Action

User-facing section labels and tests should use `API Credentials`, not `Exchange API Credentials`.

The empty-state title must remain exactly:

```text
No exchange credentials connected
```

`CredentialManagement` gets a header-level Add Credential button for both empty and populated credential lists. The action triggers an informational toast and does not fake a creation flow.

Recommended component contract:

```ts
interface CredentialManagementProps {
  onAddCredential?: () => void
}
```

Default handler can live in `CredentialsSettingsTab`:

```ts
notifyInfo(
  "Add credential",
  "Credential creation is not available in this flow yet.",
)
```

Components affected:

- `src/web/src/features/settings/settings-page.tsx`
- `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- `src/web/src/features/settings/components/credential-management.tsx`
- `src/web/src/components/shared/toast-events.tsx` only if a named credential add helper is preferred over `notifyInfo`.

Test adaptations:

- Update `settings-page.test.tsx` and `credentials-settings-tab.test.tsx` to expect `API Credentials`.
- Update `credential-management.test.tsx` to assert Add Credential is visible when credentials are empty and when they are populated.
- Add a click test asserting the informational toast helper fires once.
- Preserve existing assertion for `No exchange credentials connected`.

## State Storage Schemes

| State | Storage | Owner | Notes |
| --- | --- | --- | --- |
| Current-user profile | TanStack Query cache | `use-profile.ts` | Reads and writes through `/profiles/me` via shared API client. |
| Credential records | TanStack Query cache | `use-credentials.ts` | Masked metadata only, never raw keys. |
| Notification preferences | `localStorage` key `tradingclaw-notification-preferences` | settings helpers and `settings-page.tsx` | Boolean UI preferences only, with malformed data fallback. |
| Market stream status | React hook state | `use-market-stream.ts` and shared client callbacks | Stale status is inline state, not a stale toast. |
| Watchlist symbols | Existing Zustand watchlist store if still needed | `watchlist-store.ts` | Store may remain for ticker/search data, but sidebar UI is removed. |
| Toast events | Sonner through shared helpers | `toast-events.tsx` | Add Credential uses info toast; stale stream timeout uses no toast. |

## Source Structure

```text
src/web/src/
|-- lib/
|   |-- api-contracts.ts
|   |-- websocket-client.ts
|-- features/
|   |-- profile/
|   |   |-- profile-api.ts
|   |   |-- profile-api.test.ts
|   |-- market/
|   |   |-- components/
|   |   |   |-- market-workspace.tsx
|   |   |   |-- market-workspace.test.tsx
|   |   |   |-- candlestick-chart.tsx
|   |   |   |-- ai-signal-panel.tsx
|   |   |-- hooks/use-market-stream.ts
|   |-- settings/
|   |   |-- settings-page.tsx
|   |   |-- settings-page.test.tsx
|   |   |-- settings-schemas.ts
|   |   |-- settings-preferences.test.ts
|   |   |-- components/
|   |   |   |-- credential-management.tsx
|   |   |   |-- credential-management.test.tsx
|   |   |   |-- credentials-settings-tab.tsx
|   |   |   |-- credentials-settings-tab.test.tsx
|   |   |   |-- notification-preferences.tsx
```

No files are planned under `src/apps`, `src/db`, `backend/app`, or `backend/migrations`.

## Testing Strategy

### Unit and Component Tests

- `profile-api.test.ts`: profile get and patch use `/profiles/me` through `API_ENDPOINTS.profile`.
- `websocket-client.test.ts`: stale timer updates status without stale toast; error and exhausted reconnect warning toasts remain.
- `market-workspace.test.tsx`: rendered workspace contains chart and AI Signal Panel and excludes the watchlist sidebar panel.
- `settings-preferences.test.ts`: toggle, load, save, storage key, malformed JSON fallback, and partial stored preference merge.
- `settings-page.test.tsx`: notification preferences hydrate from localStorage and persist after user changes.
- `credential-management.test.tsx`: Add Credential appears for empty and populated states, emits info toast, and keeps the empty title.
- `credentials-settings-tab.test.tsx`: heading and tab terminology use API Credentials.

### Static Scans

Run from repository root:

```powershell
rg -n 'profile:\s*"/profile"' src/web/src/lib/api-contracts.ts
rg -n "Market stream is stale\\." src/web/src
rg -n "Exchange API Credentials" src/web/src
rg -n "WatchlistSidebar" src/web/src/features/market
rg -n "new WebSocket|WebSocket\\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts" --glob "!src/web/src/test/**" --glob "!**/*.test.*"
```

Expected results after implementation:

- No `profile: "/profile"` endpoint contract.
- No stale stream toast emission or stale-stream toast expectation.
- No `Exchange API Credentials` UI/test label.
- No `WatchlistSidebar` runtime import in market workspace.
- No raw runtime WebSocket construction outside the shared client.

### Validation Commands

Run from `src/web`:

```powershell
npm test -- --run src/web/src/features/profile/profile-api.test.ts src/web/src/lib/websocket-client.test.ts src/web/src/features/market/components/market-workspace.test.tsx src/web/src/features/settings/settings-preferences.test.ts src/web/src/features/settings/settings-page.test.tsx src/web/src/features/settings/components/credential-management.test.tsx src/web/src/features/settings/components/credentials-settings-tab.test.tsx
npm run build
```

Run full validation before closing the implementation:

```powershell
npm test
npm run lint
npm run build
```

## Design Artifacts

Generated or updated planning artifacts for this correction slice:

- `specs/011-frontend-polish-and-api-integration/implementation_plan.md`
- `specs/011-frontend-polish-and-api-integration/research.md`
- `specs/011-frontend-polish-and-api-integration/data-model.md`
- `specs/011-frontend-polish-and-api-integration/contracts/frontend-correction-contract.md`
- `specs/011-frontend-polish-and-api-integration/checklists/frontend-corrections.md`

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | No backend code planned. |
| Database scripts under `src/db` | N/A | No database scripts planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Trading execution is not touched. |
| No raw secrets exposed | PASS | No new secret-bearing storage or rendering. |
| Frontend code under `src/web/src` | PASS | All changes stay under approved frontend root. |
| Frontend config from `VITE_*` env vars | PASS | Existing env-backed runtime config remains. |
| No production auth token logging | PASS | No token logging paths are added. |
| Frontend uses shared API client | PASS | Profile and credentials stay behind shared client wrappers. |
| Frontend uses established UI library | PASS | Existing shared UI components and toast helpers are used. |
| Unit tests planned | PASS | Targeted unit and component tests are specified. |
| FastAPI OpenAPI docs planned | N/A | No backend route implementation. |
| Docs update planned | PASS | Spec, plan, research, data model, contract, and checklist are updated. |
| Demo or minimal runnable example planned | PASS | Existing quickstart remains applicable; targeted validation commands are listed above. |

## Complexity Tracking

No constitution violations require justification.

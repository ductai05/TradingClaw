# Research: Frontend Correction Contracts

**Feature**: 011-frontend-polish-and-api-integration

**Created**: 2026-06-02

## Decision 1: Current-User Profile Path

**Decision**: Use `/profiles/me` as the only current-user profile API path in frontend contracts.

**Rationale**: The frontend already centralizes endpoint strings in `src/web/src/lib/api-contracts.ts`. Updating `API_ENDPOINTS.profile` keeps `profile-api.ts`, settings profile tab, and tests aligned with backend router configuration without scattering literal paths.

**Alternatives considered**:

- Keep `/profile`: rejected because it causes the observed 404.
- Hardcode `/profiles/me` in profile feature code: rejected because it bypasses the shared contract file.

## Decision 2: Market Workspace Without Sidebar

**Decision**: Remove the rendered `WatchlistSidebar` panel from `MarketWorkspace` and expand `CandlestickChart` plus `AiSignalPanel` into the primary grid.

**Rationale**: The requirement removes the panel, not necessarily all watchlist data concepts. Keeping market symbols available to ticker/search flows avoids unnecessary state churn while eliminating the visual panel from the workspace.

**Alternatives considered**:

- Collapse the sidebar into a drawer: rejected because the requirement says completely remove the panel.
- Delete all watchlist store state immediately: rejected because ticker/search behavior may still depend on symbol lists.

## Decision 3: Stale Stream Toast Behavior

**Decision**: Stale timeout updates WebSocket status to `stale` only and does not emit `notifyStreamWarning("Market stream is stale.")`.

**Rationale**: Stale stream state is frequent and recoverable. Inline state is sufficient and avoids noisy repeated alerts. Hard failures and exhausted reconnect attempts remain toast-worthy.

**Alternatives considered**:

- Keep the stale toast and debounce it: rejected because the user explicitly asked to disable that alert toast.
- Remove all stream warning toasts: rejected because connection failure and exhausted reconnects are distinct failure events.

## Decision 4: Notification Preference Persistence

**Decision**: Persist notification preferences to `localStorage` under `tradingclaw-notification-preferences`, using helper functions that merge stored values with defaults and fall back on malformed data.

**Rationale**: The current settings page stores preferences only in component state. A small helper keeps storage parsing testable and prevents settings rendering from failing on corrupted local storage.

**Alternatives considered**:

- Persist through a backend preference endpoint: rejected because no backend preference contract is scoped for this correction.
- Store raw component state without validation: rejected because malformed storage would create brittle settings behavior.

## Decision 5: Notification Type and Component Naming

**Decision**: Alias or rename the notification preference type and component at import boundaries, for example `NotificationPreferenceValues` for the type and `NotificationPreferencesPanel` for the component.

**Rationale**: The settings page needs both a value type and a rendered component. Naming them distinctly keeps TypeScript namespaces and human readers from conflating state shape with UI.

**Alternatives considered**:

- Rely on TypeScript type/value namespace separation: rejected because it already led to conflict pressure in this file.

## Decision 6: API Credentials Label and Add Action

**Decision**: Rename user-facing labels and tests from `Exchange API Credentials` to `API Credentials`, add a header-level Add Credential button for both empty and populated lists, and trigger an informational toast until a full creation flow is scoped.

**Rationale**: This preserves compatibility with the empty-state title while making the section label broader and adding an explicit action that does not fake backend success.

**Alternatives considered**:

- Rename the empty-state title too: rejected because test compatibility requires `No exchange credentials connected`.
- Implement credential creation immediately: rejected because only the header action and info toast are in scope.

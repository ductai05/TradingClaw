# Feature Specification: Frontend Correction Contracts

**Feature Branch**: `011-frontend-polish-and-api-integration`

**Created**: 2026-06-02

**Status**: Draft

**Input**: User description: "Document and implement the correction slice covering `/profiles/me`, market workspace layout, stale stream toast suppression, notification preference persistence, and API Credentials UI behavior."

## Current Workflow Scope

This specification is the active correction-slice scope for `implementation_plan.md` and `tasks.md`.

The earlier broad 011 frontend polish and API integration scope is baseline context only for this workflow. Prior broad 011 items such as the complete auth lifecycle, dashboard integration, bot wizard integration, premium visual polish, global navigation, general toast observability, and broad responsive review are considered completed or out of scope for this correction slice unless explicitly named below.

### Active Correction Areas

- Profile API current-user path correction from `/profile` to `/profiles/me`.
- Market workspace layout removal of `WatchlistSidebar` and expansion of the Candlestick Chart plus AI Signal Panel grid.
- Suppression of the `Market stream is stale.` timeout toast while keeping inline stale state.
- Notification preference persistence under `tradingclaw-notification-preferences`.
- API Credentials terminology, Add Credential info toast behavior, and preserved empty-state title.

### Out of Scope for This Slice

- New backend runtime implementation.
- Database migrations or SQL scripts.
- Live trading enablement.
- New credential creation backend flow.
- New dashboard, bot, auth, or broad visual redesign work outside the named correction areas.
- Replacing the shared API client, shared WebSocket client, or established UI component stack.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correct Profile API Contract (Priority: P1)

An authenticated user can open profile or settings screens and have current-user profile reads and updates go through the backend `/profiles/me` contract instead of the obsolete `/profile` API path.

**Why this priority**: The incorrect profile path causes a 404 and blocks profile/settings persistence.

**Independent Test**: Run profile API tests with mocked shared API client requests and verify `GET` and `PATCH` use `/profiles/me`; verify `/profile` remains only a frontend route.

**Acceptance Scenarios**:

1. **Given** a signed-in user opens profile data, **When** the frontend reads current-user profile data, **Then** the API request targets `/profiles/me`.
2. **Given** a signed-in user saves profile changes, **When** the frontend sends the update, **Then** the API request targets `/profiles/me`.
3. **Given** router tests reference `/profile`, **When** the app route is exercised, **Then** the route remains valid and is not treated as the API contract.

---

### User Story 2 - Update API Credentials UI Contract (Priority: P1)

A signed-in user can open the API Credentials area, see consistent API Credentials terminology, use an Add Credential header action, and still see the exact empty-state title required by existing compatibility tests.

**Why this priority**: Credential UI copy and actions are user-facing and test-sensitive. Raw credential safety must remain intact while the label and add action change.

**Independent Test**: Run settings credential tests and verify `API Credentials` labels, Add Credential visibility for empty and populated lists, informational Add Credential toast, and preserved `No exchange credentials connected` empty-state title.

**Acceptance Scenarios**:

1. **Given** credentials exist, **When** the user opens settings, **Then** the credential tab and section are labeled `API Credentials`.
2. **Given** credentials exist, **When** the credential list is visible, **Then** a header-level `Add Credential` button is available without exposing raw secrets.
3. **Given** no credentials exist, **When** the empty state is visible, **Then** the title remains `No exchange credentials connected` and the header-level `Add Credential` button is still available.
4. **Given** the user activates Add Credential, **When** no creation flow is scoped, **Then** the app shows an informational toast and does not fake a successful credential creation.

---

### User Story 5 - Rework Market Workspace and Stale Stream Feedback (Priority: P2)

A signed-in user viewing the Market page sees the Candlestick Chart and AI Signal Panel expanded into the primary grid with no rendered `WatchlistSidebar` panel, while stale stream timeout state remains inline without the `Market stream is stale.` alert toast.

**Why this priority**: The market workspace must reflect the requested layout contract and avoid noisy stale-stream alerts while preserving recoverable inline state.

**Independent Test**: Run market workspace and WebSocket client tests and verify no `WatchlistSidebar` panel is rendered, chart and AI Signal Panel are present, stale timeout sets inline stale state, and no `Market stream is stale.` toast is emitted.

**Acceptance Scenarios**:

1. **Given** the Market page loads, **When** the workspace renders, **Then** `WatchlistSidebar` is absent and the Candlestick Chart plus AI Signal Panel occupy the primary grid.
2. **Given** a 360 px, 768 px, or 1440 px viewport, **When** the workspace renders, **Then** chart and AI Signal Panel remain usable without horizontal scrolling or a sidebar substitute.
3. **Given** the market stream stale timer expires, **When** stale state is reached, **Then** the UI reports stale state inline and does not emit the `Market stream is stale.` alert toast.
4. **Given** a socket error or exhausted reconnect attempts occur, **When** the client handles the failure, **Then** existing failure-warning behavior remains available.

---

### User Story 7 - Persist Notification Preferences (Priority: P1)

A signed-in user can update notification preferences and have those choices persist across refreshes using the required browser storage key, with malformed stored data safely falling back to defaults.

**Why this priority**: Settings currently keep notification preferences only in component state. Persistence is required, and the settings page must avoid type/component naming conflicts.

**Independent Test**: Run settings preference and settings page tests with jsdom localStorage and verify storage key usage, hydration, persistence, malformed fallback, and distinguishable preference type/component names.

**Acceptance Scenarios**:

1. **Given** no stored notification preferences exist, **When** settings loads, **Then** default preferences are used.
2. **Given** stored notification preferences exist under `tradingclaw-notification-preferences`, **When** settings loads, **Then** those stored values initialize the notification toggles.
3. **Given** the user changes a notification preference, **When** the change is accepted, **Then** the updated preferences persist under `tradingclaw-notification-preferences`.
4. **Given** malformed stored notification preferences exist, **When** settings loads, **Then** defaults are used without blocking settings rendering.

---

### Edge Cases

- Profile API calls that target `/profile` are invalid for current-user profile data; `/profile` remains valid only as a frontend route.
- Credential UI must never render raw API keys, secret keys, JWTs, bearer tokens, or exchange secrets.
- Empty credential lists must preserve the exact title `No exchange credentials connected` even though the section label is `API Credentials`.
- Add Credential must not create fake credentials or imply backend creation success.
- WebSocket stale timeout must not emit the `Market stream is stale.` alert toast.
- WebSocket socket errors and exhausted reconnect attempts must preserve their existing warning behavior.
- Market layout must not reintroduce `WatchlistSidebar` as a drawer, hidden mounted panel, or mobile stacked section.
- Notification preference storage must tolerate missing, partial, malformed, or non-object localStorage values.
- Notification preferences must not store auth tokens, refresh tokens, raw credentials, user IDs, or backend profile payloads.
- All frontend application code remains under `src/web/src`.
- `LIVE_TRADING_ENABLED=false` remains unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The frontend current-user profile endpoint contract MUST be `/profiles/me`.
- **FR-002**: Current-user profile reads and updates MUST use `API_ENDPOINTS.profile` rather than hardcoded endpoint strings.
- **FR-003**: Current-user profile API calls MUST NOT target `/profile`; `/profile` is reserved for the frontend route only.
- **FR-004**: Settings credential tab and section labels MUST use `API Credentials`.
- **FR-005**: Credential empty state MUST preserve the exact title `No exchange credentials connected`.
- **FR-006**: The credential management header MUST show an `Add Credential` action for both empty and populated credential lists.
- **FR-007**: The Add Credential action MUST emit informational feedback and MUST NOT fake credential creation success.
- **FR-008**: Credential UI MUST render masked credential metadata only and MUST NOT render raw secrets, tokens, or exchange credential values.
- **FR-009**: Market workspace layout MUST remove the rendered `WatchlistSidebar` panel.
- **FR-010**: Market workspace layout MUST expand the Candlestick Chart and AI Signal Panel into the primary grid without adding a sidebar drawer or stacked substitute.
- **FR-011**: Market WebSocket stale timeout handling MUST set inline stale state without firing the `Market stream is stale.` alert toast.
- **FR-012**: Market WebSocket socket-error and exhausted-reconnect warning behavior MUST remain available.
- **FR-013**: Notification preferences MUST persist to localStorage under `tradingclaw-notification-preferences`.
- **FR-014**: Notification preference loading MUST merge stored boolean values with defaults and fall back to defaults for missing or malformed storage.
- **FR-015**: Settings notification preference code MUST avoid TypeScript naming conflicts between preference value types and the rendered notification preferences component.
- **FR-016**: All HTTP API calls touched by this slice MUST continue through the shared API client.
- **FR-017**: All WebSocket behavior touched by this slice MUST continue through `src/web/src/lib/websocket-client.ts`.
- **FR-018**: Frontend application code for this slice MUST remain under `src/web/src`.
- **FR-019**: This slice MUST NOT add backend runtime code, database scripts, legacy backend paths, or live-trading enablement.

### Key Entities

- **ProfileEndpointContract**: Current-user profile API contract with endpoint `/profiles/me`, read and update methods, and shared endpoint ownership.
- **CredentialUiContract**: Settings credential section contract covering API Credentials label, masked rows, Add Credential action, and preserved empty-state title.
- **MarketWorkspaceLayout**: Rendered market workspace composition with PriceTickerBar, symbol controls, Candlestick Chart, AI Signal Panel, and no WatchlistSidebar panel.
- **WebSocketStaleState**: Market stream state where stale timeout is inline-only and failure warnings remain separate.
- **NotificationPreferenceValues**: Browser-local boolean notification preferences persisted under `tradingclaw-notification-preferences`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Profile API tests confirm `GET` and `PATCH` current-user profile calls target `/profiles/me`, and no current-user profile API call targets `/profile`.
- **SC-002**: Credential UI tests confirm `API Credentials` labels, Add Credential visibility for empty and populated lists, informational Add Credential feedback, and exact empty-state title `No exchange credentials connected`.
- **SC-003**: Market workspace tests confirm `WatchlistSidebar` is absent and Candlestick Chart plus AI Signal Panel are present in the primary workspace.
- **SC-004**: WebSocket tests confirm stale timeout emits zero `Market stream is stale.` alert toasts while stale state remains observable.
- **SC-005**: WebSocket tests confirm socket error and exhausted reconnect warning behavior still emits the existing failure warnings.
- **SC-006**: Notification preference tests confirm `tradingclaw-notification-preferences` persistence, refresh survival, default loading, and malformed storage recovery.
- **SC-007**: TypeScript build completes without namespace conflicts in settings notification preference code.
- **SC-008**: Static scans find no obsolete current-user profile endpoint contract, stale timeout toast emission, old credential UI label, or runtime market sidebar import.
- **SC-009**: Frontend test, lint, and production build commands pass after the correction slice.
- **SC-010**: Static scans confirm no backend legacy paths, raw credential rendering, ad hoc runtime WebSocket construction, or live-trading enablement were introduced.

## Assumptions

- The backend current-user profile router is available at `/profiles/me`.
- Existing broad 011 work is baseline context and not reimplemented in this correction slice.
- Notification preferences are browser-local until a backend preference contract is separately approved.
- Credential creation is not in scope; Add Credential is a visible action with informational feedback only.
- Existing shared API client, shared WebSocket client, Sonner toast helpers, shadcn/ui, Radix UI, TailwindCSS, TanStack Query, and Vitest patterns remain the foundation.
- No database migrations are expected.
- No backend runtime implementation is planned.

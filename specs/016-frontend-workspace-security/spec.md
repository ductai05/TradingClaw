# Feature Specification: Frontend Workspace Security Updates

**Feature Branch**: `016-frontend-workspace-security`

**Created**: 2026-06-04

**Status**: Draft

**Input**: User description: "Implement frontend UI redesigns, performance improvements, and security workflow updates across charting, auth, docs, settings, dashboard, bots, journal, topbar health, avatar handling, trading workspace, credential-aware order panel, and market stream warning behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Smooth Market Workspace (Priority: P1)

Active traders need to drag and zoom market charts without the view repeatedly snapping back, while still seeing a useful initial chart view when market data loads or when they change the selected symbol or timeframe.

**Why this priority**: Chart interaction quality directly affects market analysis and order workflow confidence.

**Independent Test**: Load the market workspace with candle data, verify the chart fits the initial data once, then simulate additional candle updates and confirm the user-selected time range is preserved until symbol or timeframe changes.

**Acceptance Scenarios**:

1. **Given** a user opens a market chart for a symbol and timeframe, **When** the first candle set loads, **Then** the chart fits the visible data once.
2. **Given** a user drags or zooms the chart after initial load, **When** additional candles arrive, **Then** the chart does not reset the visible range.
3. **Given** a user changes symbol or timeframe, **When** the new candle set loads, **Then** the chart performs a new initial fit for that context.

---

### User Story 2 - Trustworthy Auth And Account Recovery (Priority: P1)

Users need a modern login and registration experience, access to terms from registration, a readable docs area for policies and tutorials, and reliable password reset and password change flows.

**Why this priority**: Authentication, recovery, and policy access are security-critical entry points and must be understandable without exposing secrets or tokens.

**Independent Test**: Verify registration terms navigation, password reset redirect handling, reset form validation, profile password-change validation, and failure states using mocked or configured auth responses.

**Acceptance Scenarios**:

1. **Given** a user is on registration, **When** they view the acceptance checkbox, **Then** the word "terms" navigates to the terms document.
2. **Given** a user opens documentation, **When** they choose a tutorial or policy, **Then** markdown content from the documentation set is rendered in a readable viewer.
3. **Given** a user opens a password reset link, **When** the link contains valid reset session data, **Then** they can submit and confirm a new password.
4. **Given** a signed-in user opens settings, **When** they enter old password, new password, and confirmation, **Then** validation prevents invalid submission and a valid request updates the password through the approved auth path.

---

### User Story 3 - Focused Creation Workflows (Priority: P2)

Bot creation and journal entry creation should start from clear primary actions and run inside modal workflows, so existing pages remain focused on records and status rather than permanently displaying forms.

**Why this priority**: Moving creation into dialogs reduces page clutter and makes long-running workspaces easier to scan.

**Independent Test**: Open each feature page, activate the create action, verify the dialog opens with the expected form or wizard, progress state is visible where required, and closing the dialog returns the page to its prior state.

**Acceptance Scenarios**:

1. **Given** a user is on Bots, **When** they select "+ Create Bot", **Then** a dialog opens with the bot wizard and visible Strategy, Parameters, Review, and Result progress states.
2. **Given** a user is on Journal, **When** they select "+ New Entry", **Then** a dialog opens with the journal entry form.

---

### User Story 4 - Reliable App Shell Status And Profile Access (Priority: P2)

Users need the topbar to show real backend connection health, avoid unnecessary symbol search controls, and expose profile, support, docs, settings, logout, and avatar preview paths from a compact account menu.

**Why this priority**: Backend health and account access are global app concerns that should be visible without distracting from trading.

**Independent Test**: Mock backend health states and profile data, verify Connected, Waiting response, and Disconnected states, open the avatar menu, navigate via each tile, and upload an avatar preview from settings that appears in the header.

**Acceptance Scenarios**:

1. **Given** the backend responds to health checks, **When** polling completes, **Then** the topbar shows Connected with a green pulsing status.
2. **Given** health polling is pending, **When** a request is in flight, **Then** the topbar shows Waiting response with a yellow status.
3. **Given** health polling fails, **When** the checker receives an error, **Then** the topbar shows Disconnected with a red status.
4. **Given** a signed-in user opens the avatar menu, **When** the menu appears, **Then** it shows name, email, risk posture, and navigation tiles for Settings, Support & Docs, and Logout.
5. **Given** a user uploads a new avatar image in settings, **When** the upload succeeds and the user returns to the main workspace, **Then** the header avatar reflects the newly uploaded image instead of the previous placeholder or initials.

---

### User Story 5 - Binance-Like Trading Workspace (Priority: P2)

Traders need a richer workspace with asset selection, chart context, simulated order book, recent trades, and credential-aware ordering so they can evaluate a market without jumping between pages.

**Why this priority**: A trading workspace is most useful when market selection, depth, trades, and order entry are visible in one coherent flow.

**Independent Test**: Verify asset selector modal data, selected asset state, simulated bid and ask rows, recent trade rows, credential selection, and balance display with saved credential fixtures.

**Acceptance Scenarios**:

1. **Given** a user opens the workspace, **When** they activate the asset selector, **Then** a modal lists supported assets with last price, 24 hour change, and funding rate.
2. **Given** a user selects an asset, **When** the modal closes, **Then** the workspace updates the selected asset display and chart context.
3. **Given** the workspace is visible, **When** market data is present or simulated, **Then** order book and recent trades panels are displayed beside the chart.
4. **Given** a user has saved API credentials, **When** they open the order panel, **Then** they can choose a credential and see the active balance for that credential.

---

### User Story 6 - Quiet Market Stream Failure Handling (Priority: P3)

Users should not receive repeated market stream warning toasts when the local market WebSocket server is unavailable during development or partial system startup.

**Why this priority**: Repeated warnings mask more important notifications and degrade perceived reliability.

**Independent Test**: Simulate a market WebSocket connection failure and verify no repeated warning toast is emitted while normal error handling and connection state remain available.

**Acceptance Scenarios**:

1. **Given** the market WebSocket cannot connect, **When** the client handles the failure, **Then** no repeated market stream warning toast appears.
2. **Given** other notification paths still emit warnings, **When** unrelated warnings occur, **Then** those warnings continue to work.

---

### User Story 7 - Dashboard Redesign With Live Data (Priority: P1)

Users need the Dashboard to display real, up-to-date information retrieved from the backend API instead of static placeholders. This includes portfolio summary, portfolio value, BTCUSDT market trend, and bot status widgets. The layout should be improved for visual clarity and information density.

**Why this priority**: The Dashboard is the first screen after login and shapes the user's perception of system reliability and value.

**Independent Test**: Load the Dashboard with backend available and verify that Portfolio, Portfolio Value, BTCUSDT Market Trend, and Bot Status widgets display data from API responses. Then disconnect the backend and verify each widget shows appropriate loading, empty, or error states.

**Acceptance Scenarios**:

1. **Given** a user navigates to Dashboard, **When** the backend is reachable and returns portfolio data, **Then** the Portfolio summary and Portfolio Value widgets display real account data (total balance, PnL, allocation breakdown).
2. **Given** a user views Dashboard, **When** BTCUSDT market data is available, **Then** the BTCUSDT Market Trend widget shows a live price, 24h change, and a mini trend chart.
3. **Given** a user views Dashboard, **When** bot simulation data is available, **Then** the Bot Status widget shows accurate counts of running, triggered, and stopped bots.
4. **Given** the backend is unreachable, **When** the Dashboard loads, **Then** each widget shows a clear error or empty state with an option to retry.

### Edge Cases

- Health checks may be slow, fail intermittently, or return malformed responses; the UI must show a waiting state while pending and a disconnected state on failure.
- Auth reset links may arrive through query parameters, hash fragments, or missing token data; the reset page must avoid logging tokens and show actionable failure states.
- Password change submissions must reject missing old password, weak new password, and mismatched confirmation before sending a request.
- Documentation markdown files may be missing, empty, or contain unsupported syntax; the viewer must show empty and error states without executing unsafe content.
- Users may have no saved credentials; the order panel must show an empty state and keep trading disabled or dry-run oriented.
- Avatar files may be too large, invalid, or fail preview; settings must validate file type and maintain the previous avatar when preview fails.
- Dashboard widgets receiving partial backend responses (e.g., portfolio available but bot status missing) must display each widget independently — a failure in one must not block the others.
- Dashboard data that is stale (backend was previously reachable but lost connection) must indicate staleness rather than showing the last value as if it were current.
- Frontend application code must remain under `src/web/src`.
- Browser-exposed configuration, including API, Supabase, and WebSocket values, must come from approved `VITE_*` runtime configuration and must not hardcode secrets.
- Auth tokens and credentials must not be logged in production builds.
- API failure, unauthorized, loading, empty, and retry states must be visible where users depend on remote data.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The market chart MUST perform automatic fit only for the initial candle load of the active symbol and timeframe, and MUST re-enable that initial fit when either value changes.
- **FR-002**: Streaming candle updates after initial load MUST preserve the user's manually selected visible time range.
- **FR-003**: The auth layout MUST present TradingClaw as a visually striking landing-style experience incorporating the "Claw" brand identity (inspired by OpenClaw wordplay), while preserving form usability on the right side.
- **FR-004**: The registration terms text MUST include a link to the terms document.
- **FR-005**: Users MUST be able to browse markdown-based tutorials and policies through a documentation viewer.
- **FR-006**: The password reset route MUST accept a valid recovery redirect, allow a user to set a new password, and provide clear invalid-link, loading, success, and failure states.
- **FR-007**: Signed-in users MUST be able to change their password from settings by providing old password, new password, and confirmation.
- **FR-008**: Password forms MUST validate required fields, confirmation mismatch, and minimum strength before submitting.
- **FR-009**: Bot creation MUST be launched from a primary create action and displayed in a dialog with visible step progress.
- **FR-010**: Journal entry creation MUST be launched from a primary create action and displayed in a dialog.
- **FR-011**: The topbar MUST remove the symbol search input.
- **FR-012**: The topbar MUST show backend connection status as Connected, Waiting response, or Disconnected based on active health polling.
- **FR-013**: The account menu MUST show user's name, email, risk posture, and navigation actions for Settings, Support & Docs, and Logout.
- **FR-014**: Users MUST be able to upload and preview an avatar from profile settings, and the header avatar MUST reflect the previewed profile avatar.
- **FR-015**: The market workspace MUST replace the horizontal ticker bar with an asset selector that opens a modal listing supported assets with last price, 24 hour change, and funding rate.
- **FR-016**: The market workspace MUST show an order book and recent trades beside the chart.
- **FR-017**: The order panel MUST allow the user to choose from saved API credentials and display the active balance for the selected credential.
- **FR-018**: Market WebSocket connection failures MUST NOT emit repeated warning toasts for the local market stream.
- **FR-019**: All remote frontend calls MUST use the established shared application access path with loading and error states.
- **FR-020**: The UI MUST use the established component stack and styling conventions for dialogs, forms, navigation, loading states, and responsive layouts.
- **FR-021**: The Dashboard MUST connect to backend APIs and display real data for Portfolio summary, Portfolio Value, BTCUSDT Market Trend, and Bot Status.
- **FR-022**: Each Dashboard widget MUST independently handle loading, error, empty, and retry states without blocking other widgets.
- **FR-023**: The Dashboard layout MUST be redesigned for improved visual clarity and information density.

### Key Entities *(include if feature involves data)*

- **Asset**: A supported trading instrument with display symbol, icon, last price, 24 hour change, funding rate, and chart context.
- **BackendConnectionStatus**: Current health state containing pending, connected, disconnected, last checked time, and error state.
- **UserProfile**: User display name, email, risk posture, avatar preview or stored avatar reference, and account menu metadata.
- **CredentialSummary**: A saved API credential reference with safe display label, provider, account type, status, and available balance. Raw secrets are excluded.
- **DocumentationPage**: A markdown-backed tutorial or policy with route slug, title, content, and load state.
- **PasswordChangeRequest**: Old password, new password, confirmation, validation state, and submission result.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the user manually zooms or drags the chart, subsequent data updates preserve the user's selected visible range until they change symbol or timeframe.
- **SC-002**: Users can reach the terms document from registration in one click and can return to the auth flow through normal browser navigation.
- **SC-003**: Password reset and settings password-change flows prevent invalid submissions with visible validation messages before network submission.
- **SC-004**: Backend health status transitions among waiting, connected, and disconnected within one polling interval after mocked state changes.
- **SC-005**: Bot and journal creation forms are hidden from the default page layout and open inside dialogs from their create actions.
- **SC-006**: The market workspace shows selected asset, chart, order book, recent trades, credential selection, and selected credential balance in one responsive workspace view.
- **SC-007**: A market stream connection failure produces zero repeated warning toasts during the tested failure window.
- **SC-008**: Frontend validation includes relevant automated tests plus build or lint checks covering the changed surfaces.
- **SC-009**: Dashboard Portfolio, Portfolio Value, BTCUSDT Market Trend, and Bot Status widgets display data from backend API responses when the backend is reachable.
- **SC-010**: When the backend is unreachable, each Dashboard widget independently shows an error or empty state with retry capability.

## Assumptions

- Existing authentication, profile, credential, market data, and API client patterns are reused where available.
- Documentation files already present in the repository are the source for tutorial and policy content.
- Saved credential data shown in frontend surfaces uses safe summaries only; raw API secrets remain unavailable to browser responses and logs.
- Trading remains dry-run or paper-oriented unless the existing system explicitly enables live trading through guarded backend configuration.
- No database migrations are required for this frontend-focused feature unless existing credential or profile storage proves insufficient during implementation.
- Mocked or fixture data is acceptable for order book, recent trades, and asset funding rate displays when the local backend or market stream is unavailable.
- Dashboard widgets reuse the existing `useMonitorStatus` and `useRecentMonitorAlerts` hooks and the `mapDashboardSummary` mapper where applicable; new API calls are only added where current hooks do not cover the data requirement.

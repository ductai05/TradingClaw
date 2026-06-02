# Feature Specification: Frontend Polish and API Integration

**Feature Branch**: `011-frontend-polish-and-api-integration`

**Created**: 2026-06-02

**Status**: Draft

**Input**: User description: "Launch a comprehensive phase of Frontend Visual Polish and Full API Integration for TradingClaw. Transform the frontend from a basic prototype into a stunning, state-of-the-art, fully integrated product with premium modern aesthetics and complete API connectivity. Cover auth lifecycle, profile operations, credentials, dashboard, bot wizard, market WebSocket streaming, premium visual redesign, toast observability, and robust protected workflow states."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete Auth Lifecycle and Account Operations (Priority: P1)

An authenticated user can clearly see logout controls in every navigation surface, sign out from any device layout, and trust that all local session state is fully removed. The same user can open settings or profile screens, view real account data, edit full name, avatar, and risk level, and save those changes through the backend.

**Why this priority**: Auth lifecycle and profile correctness are required before dashboard, bot, market, or credential workflows can be trusted.

**Independent Test**: Sign in with a mocked authenticated session or local backend account, verify visible logout controls in sidebar, topbar, and mobile navigation, execute logout, confirm Supabase/backend sign-out was called, confirm localStorage and sessionStorage auth entries were removed, and verify profile/settings read and update flows persist through backend profile APIs.

**Acceptance Scenarios**:

1. **Given** a signed-in user on desktop, **When** they open the sidebar or topbar and choose Logout, **Then** the application signs out remotely, removes all browser auth stores, shows a sign-out toast, and routes to the login page.
2. **Given** a signed-in user on a 360 px mobile viewport, **When** they open mobile navigation, **Then** a visually prominent Logout control is available and performs the same cleanup as desktop logout.
3. **Given** a signed-in user on `/profile`, **When** they edit full name, avatar, and risk level and save, **Then** the backend profile is updated, the visible profile state refreshes, and success or validation-error feedback is shown.
4. **Given** a backend profile request fails with unauthorized or network error, **When** the profile page renders, **Then** it shows an explicit protected-workflow state with retry or re-authentication guidance.

---

### User Story 2 - Manage Real Masked API Credentials (Priority: P1)

A signed-in user can view real masked exchange API credentials, rotate credentials after confirmation, and delete credentials after confirmation without raw secret exposure.

**Why this priority**: Trading credentials are sensitive. Any polished integration must prove secret-safe credential handling before broader trading workflows can be considered credible.

**Independent Test**: Seed or mock credential API responses with masked values only, verify settings renders masked credentials, verify delete and rotate confirmation dialogs, confirm the correct backend credential operation is called, and confirm raw secret values never appear in UI, logs, test fixtures, screenshots, or docs.

**Acceptance Scenarios**:

1. **Given** a signed-in user with connected credentials, **When** they open Settings, **Then** each credential appears as a masked display value with status, provider, created or updated metadata, and available rotate/delete actions.
2. **Given** the user clicks Delete, **When** they cancel the confirmation dialog, **Then** no backend delete is executed and the credential remains visible.
3. **Given** the user confirms Delete or Rotate, **When** the backend operation succeeds, **Then** the credential list refreshes and a success toast is shown.
4. **Given** the backend operation fails, **When** the failure is validation, unauthorized, or network related, **Then** the UI shows a matching error state and retry path without exposing raw secrets.

---

### User Story 3 - View Real Dashboard and Alert Data (Priority: P1)

A signed-in user sees dashboard widgets backed by real backend monitor data rather than isolated frontend fixtures. Portfolio values, active bot statuses, and recent alerts reflect the latest backend state.

**Why this priority**: The dashboard is the main product surface. It must reflect actual backend state before visual polish has product value.

**Independent Test**: Run dashboard with mocked backend contract responses and, where available, the local backend. Verify the dashboard reads monitor status and alerts, renders loading, ready, empty, unauthorized, network-error, and retry states independently for each widget, and never falls back to hardcoded fake data when normal mock mode is disabled.

**Acceptance Scenarios**:

1. **Given** the backend returns monitor status, **When** the dashboard loads, **Then** portfolio value and active bot widgets render real values, timestamps, and statuses.
2. **Given** the backend returns recent alerts, **When** the dashboard loads, **Then** alerts are shown in severity and recency order with readable labels and toast behavior for new important alerts.
3. **Given** a dashboard widget request fails, **When** other widgets succeed, **Then** only the failed widget shows retry/error state while the rest remain usable.

---

### User Story 4 - Create and Manage Bots Through Backend Simulations (Priority: P1)

A signed-in user can use the bot creation wizard and bot management screens to persist bot simulations through the backend bot engine. Bot creation triggers real backend evaluation rather than a frontend-only result.

**Why this priority**: Bot creation is a core TradingClaw workflow. Frontend-only bot outcomes would misrepresent product behavior.

**Independent Test**: Complete the bot wizard with valid parameters, verify the backend simulation endpoint is called with validated payloads, verify persisted simulation result is rendered, verify active bot lists refresh, and verify validation, unauthorized, network-error, and retry paths.

**Acceptance Scenarios**:

1. **Given** valid bot wizard inputs, **When** the user submits, **Then** the simulation is created through the backend and the result screen renders the persisted evaluation outcome.
2. **Given** invalid strategy or risk parameters, **When** the user attempts to continue, **Then** field-level validation prevents submission and a warning toast explains the issue.
3. **Given** the backend rejects or times out during bot creation, **When** the user reaches the result step, **Then** the wizard shows a recoverable error state with retry and preserves the user's inputs.

---

### User Story 5 - Use Live Market Streaming Through Shared WebSocket (Priority: P2)

A signed-in user viewing the Market page sees real-time watchlist and ticker updates through the shared WebSocket client configured by runtime environment. The UI handles live, stale, reconnecting, closed, and error stream states.

**Why this priority**: Market data liveliness is important, but it builds on auth, API, and dashboard integration.

**Independent Test**: Connect the Market page to a local fake WebSocket server or deterministic WebSocket mock, verify stream messages update ticker and watchlist state, verify reconnection and stale indicators, and scan for no raw component-level WebSocket construction outside the shared client.

**Acceptance Scenarios**:

1. **Given** a reachable market stream, **When** price messages arrive, **Then** ticker and watchlist rows update without page reload and indicate live status.
2. **Given** the stream stops sending messages, **When** the stale threshold is reached, **Then** the ticker and watchlist show stale state and attempt configured reconnect behavior.
3. **Given** the WebSocket endpoint is unavailable, **When** the Market page loads, **Then** the stream components show retry/error states without breaking the chart or rest of the page.

---

### User Story 6 - Experience a Premium Responsive Interface (Priority: P2)

Users experience a dark-mode-first, premium interface with glass-like surfaces, expressive but restrained color tokens, polished loading states, and smooth micro-interactions on both mobile and desktop.

**Why this priority**: Visual quality is central to this phase, but it should not outrank correctness of auth and API integration.

**Independent Test**: Perform visual review at 360 px, 768 px, and 1440 px across auth, dashboard, market, bots, settings, and profile. Verify no horizontal scrolling, no text clipping, no incoherent overlap, accessible contrast, smooth hover/focus states, and consistent premium styling.

**Acceptance Scenarios**:

1. **Given** a 360 px mobile viewport, **When** the user navigates through auth, dashboard, market, bots, settings, and profile, **Then** the layout remains usable without horizontal scrolling or overlapping controls.
2. **Given** a 1440 px desktop viewport, **When** the user views dashboard and market pages, **Then** major widgets use the premium visual system consistently and maintain clear information hierarchy.
3. **Given** users interact with buttons, cards, tabs, toggles, and loading states, **When** hover, focus, active, and async transitions occur, **Then** micro-animations are smooth, subtle, and do not interfere with readability or task completion.

---

### User Story 7 - Observe Robust Workflow Feedback and Failure States (Priority: P1)

Users receive consistent toast notifications and resilient page/component states across authentication, profile, settings, credentials, dashboard, bots, alerts, market streams, and unexpected application failures.

**Why this priority**: Integrated workflows need observable success and failure feedback so users do not misinterpret loading, backend failures, or boundary crashes.

**Independent Test**: Trigger each success, warning, validation-error, unauthorized, network-error, retry, real-time alert, and error-boundary path through unit/integration tests and browser review. Verify Sonner toasts and component states appear once per event without duplicate provider wiring.

**Acceptance Scenarios**:

1. **Given** a successful login, signout, bot creation, profile update, settings save, or credential operation, **When** the workflow completes, **Then** a clear success toast is shown.
2. **Given** a validation, unauthorized, or network failure, **When** a workflow fails, **Then** the affected component shows a scoped state and a matching warning or error toast.
3. **Given** an unexpected application error, **When** the error boundary catches it, **Then** the user receives a warning toast before fallback UI appears.

### Edge Cases

- A logout request fails remotely but local auth cleanup still must complete and the user must be routed to login with a warning toast.
- localStorage and sessionStorage contain conflicting auth session entries; logout must prune both and remember-me migration must not preserve stale tokens.
- Profile update succeeds but avatar refresh is delayed; UI must show a pending or refreshed state without reverting the user's saved fields.
- Credential API returns a raw secret unexpectedly; UI must ignore or redact the raw value and render masked data only.
- Monitor status succeeds while alerts fail, or alerts succeed while status fails; dashboard widgets must fail independently.
- Bot simulation is created but result evaluation is delayed; wizard must show pending/evaluating state and provide a refresh path.
- WebSocket connects but sends malformed messages; stream handler must ignore invalid payloads, show stream warning state if needed, and avoid crashing the Market page.
- Backend returns 401 or 403 for any protected workflow; UI must clear or invalidate relevant session state and guide the user to re-authenticate.
- Frontend normal runtime must not silently fall back to fake data when backend APIs or WebSocket are unavailable.
- All frontend application code remains under `src/web/src`.
- Supabase keys, API URLs, WebSocket URLs, and browser-exposed values come from `VITE_*` environment variables.
- Auth tokens, refresh tokens, raw API credentials, JWT-like values, and service-role keys must not be logged or rendered.
- `LIVE_TRADING_ENABLED=false` remains the backend default; this feature does not enable live trading.

## Frontend UI/UX Design & Wireframe Specifications

This feature must include a dedicated UI/UX design and wireframing pass before task checklist generation or implementation code. The pass must produce high-fidelity mockups and view-level wireframe decisions that guide the frontend build.

### Login/Auth Screen

- **Layout**: Center-focused glassmorphic authentication card, vertically balanced within the viewport and positioned over a dark ambient animated background.
- **Background**: Deep HSL slate and near-black gradient field with subtle motion, faint grid texture, and restrained emerald/cyan light accents. Avoid decorative gradient orbs.
- **Card**: Semi-transparent glass surface with backdrop blur, thin translucent border, layered shadow, and strong contrast for labels and inputs.
- **Form semantics**: Email and password fields are stacked with consistent label alignment, stable input height, and clear validation message placement below each field.
- **Password strength**: Strength meter appears directly under password or new-password input, before submit action, with semantic color states and text labels.
- **OAuth placeholders**: Google and GitHub placeholder buttons sit below primary action, clearly disabled or marked unavailable when not active.
- **Primary action**: Submit button uses emerald primary styling, icon support, loading state, and disabled state without layout shift.
- **Mobile behavior**: At 360 px, the card fills available width with safe padding, no horizontal scrolling, and readable form labels.

### Dashboard Layout

- **Layout**: Responsive trading dashboard with a top summary bar, main widget grid, and a right or lower alerts timeline depending on viewport.
- **Top summary bar**: Portfolio trend, total value, daily change, risk posture, and connection freshness shown in a compact horizontal glass panel.
- **Active bots grid**: Cards show bot name, strategy, market symbol, current status, performance metric, and color-coded status badge.
- **Alerts timeline**: Side timeline categorizes alerts by severity using critical, warning, info, and success tokens with timestamp grouping.
- **Widget behavior**: Each widget has independent loading skeleton, empty, network-error, unauthorized, and retry wireframe states.
- **Desktop behavior**: At 1440 px, summary bar spans the content width, bot grid uses multiple columns, and alerts timeline remains scannable.
- **Tablet and mobile behavior**: At 768 px and 360 px, timeline stacks below primary widgets and cards remain stable with no clipped labels.

### Market Workspace

- **Layout**: Full-bleed interactive workspace where chart canvas is the dominant surface rather than a decorative card.
- **Top live ticker bar**: Horizontal ticker strip shows symbol, price, delta, stream state, and stale/reconnecting indicators.
- **Chart section**: Chart area fills available workspace with compact timeframe controls, chart overlays, loading shimmer, and unavailable state overlay.
- **Watchlist sidebar**: Watchlist contains drag handles, symbol rows, price/delta columns, stream status, remove actions, and reorder affordance.
- **Search autocomplete**: Search overlay appears near the symbol input, supports keyboard navigation, and does not obscure critical chart controls.
- **Responsive behavior**: At 360 px, watchlist collapses into a drawer or stacked panel; chart retains clear controls and no horizontal scroll.
- **Stream states**: Live, stale, reconnecting, closed, unauthorized, malformed payload, and network-error states must be visually distinct.

### Bot Creation Wizard

- **Layout**: Four-step guided wizard with visible stepper navigation, primary content panel, and persistent preview/review sidebar.
- **Strategy selection step**: Strategy cards show strategy name, intent, risk profile, market compatibility, status indicator, and selected active state.
- **Parameter step**: Dark glassmorphic input panels group trailing stop distance, OCO take-profit, OCO stop-loss, allocation, symbol, and timeframe controls.
- **Validation behavior**: Field-level validation messages appear directly below affected controls, with warning toasts only for workflow-level blockers.
- **Preview sidebar**: Sticky review panel summarizes selected strategy, symbol, risk level, price levels, estimated exposure, and backend simulation readiness.
- **Review and submit**: Final review step clearly separates editable summary sections, backend evaluation status, submit loading state, success state, and retry state.
- **Responsive behavior**: At 360 px, the preview sidebar collapses below the active step and the stepper remains readable without horizontal scrolling.

### Settings & Profile Panel

- **Layout**: Tabbed settings workspace that separates Profile details, Exchange API Credentials, Notification switches, and Appearance controls.
- **Profile tab**: Full name, avatar, email identity, risk level, save action, validation errors, and retry state use a clear form layout.
- **Credentials tab**: Masked credential rows show provider, masked key, status, timestamps, rotate action, and delete action.
- **Confirm dialogs**: Rotate and delete actions open confirmation dialogs with credential context, warning copy, cancel action, destructive or primary action, and loading state.
- **Notification tab**: Switches use clear on/off labels, grouped categories, disabled/unavailable states, and save feedback.
- **Responsive behavior**: Tabs collapse into segmented controls or stacked sections on mobile while preserving keyboard accessibility.

### Settings Credentials Mockup Detail

- **Credentials list**: Exchange credentials must render as masked rows with provider icon, masked API key label, connected/disconnected/error status indicator, last updated timestamp, and available rotate/delete actions.
- **Status indicators**: Connected uses emerald, disconnected uses muted neutral, error uses rose, and pending/rotating uses amber or cyan with readable labels.
- **Confirmation overlays**: Delete and rotate dialogs appear as focused glass modal overlays with dimmed background, credential context, risk warning, cancel action, confirm action, and mutation loading state.
- **Secret safety**: Mockups and final UI must never display raw API secrets; all examples use masked values only.

### Visual Token and Interaction States

- **Hover states**: Buttons, nav items, cards, watchlist rows, and bot cards use subtle scale or lift, border glow, and color shift within 120 ms to 180 ms.
- **Active states**: Active navigation, selected timeframe, selected tab, and active watchlist row use persistent accent border, filled surface layer, or pulse indicator.
- **Focus outlines**: Keyboard focus uses high-contrast emerald or cyan outlines with offset spacing and no reliance on color alone.
- **Transitions**: Page fade/slide transitions should complete within 180 ms to 260 ms. Micro-interactions should avoid layout shift.
- **Skeleton loading**: Skeletons use stable shapes matching final content: summary bar strips, bot card blocks, chart canvas block, credential row lines, and form field bars.
- **Skeleton shimmer**: Shimmer is subtle, respects reduced-motion preferences, and does not dominate the dark theme.
- **Responsive breakpoints**: Required review breakpoints are 360 px mobile, 768 px tablet, and 1440 px desktop.
- **Accessibility**: Glass surfaces must maintain readable contrast for foreground text, icons, validation messages, badges, and disabled states.

### Required High-Fidelity Mockups

- **login_page_mockup**: Glassmorphic dark-theme sign-in screen.
- **dashboard_mockup**: Premium trading dashboard with portfolio summary, bot grid, and alerts timeline.
- **market_workspace_mockup**: Live market chart workspace with ticker bar, watchlist, and search overlay.
- **bot_wizard_mockup**: Four-step bot creation wizard with strategy selection, price-level input panels, and preview/review sidebar.
- **settings_credentials_mockup**: Tabbed settings credentials screen with masked credential rows, status indicators, and confirm rotate/delete modal overlay.

The five mockups must be reviewed before task generation begins.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render a visible Logout control in desktop sidebar navigation.
- **FR-002**: System MUST render a visible Logout control in the topbar account area.
- **FR-003**: System MUST render a visible Logout control in mobile navigation at 360 px width.
- **FR-004**: Logout MUST call the configured remote auth sign-out flow and then fully remove localStorage and sessionStorage auth session entries.
- **FR-005**: Logout MUST route the user to login and show success or warning feedback depending on remote sign-out result.
- **FR-006**: Profile and settings screens MUST read current user profile data from backend APIs rather than static frontend fixtures in normal runtime.
- **FR-007**: Users MUST be able to update full name, avatar, and risk level through backend profile operations.
- **FR-008**: Profile and settings update flows MUST show validation, unauthorized, network-error, loading, empty, and retry states.
- **FR-009**: Settings MUST render real masked credential records from backend credential APIs.
- **FR-010**: Credential rotate and delete actions MUST require confirmation before backend mutation.
- **FR-011**: Credential UI MUST never render raw API secrets, exchange secrets, service-role keys, JWTs, or bearer tokens.
- **FR-012**: Dashboard widgets MUST fetch portfolio, monitor status, active bot status, and alert timeline data from backend monitor APIs in normal runtime.
- **FR-013**: Dashboard widgets MUST fail independently and preserve usable successful widgets when one backend request fails.
- **FR-014**: Bot wizard submissions MUST create backend bot simulations and render persisted evaluation outcomes.
- **FR-015**: Bot management views MUST refresh from backend bot simulation state after create, retry, or navigation.
- **FR-016**: Market watchlist and ticker streams MUST use the existing shared WebSocket client and runtime WebSocket URL configuration.
- **FR-017**: Market streaming UI MUST render live, stale, reconnecting, closed, unauthorized, and network-error states.
- **FR-018**: Normal frontend runtime MUST NOT use isolated fakes, hardcoded dashboard values, hardcoded bot results, hardcoded credentials, or component-local mock data for data-backed workflows.
- **FR-019**: Explicit mock mode and tests MAY use deterministic local mocks, but those mocks MUST be opt-in and must not perform real network calls in unit tests.
- **FR-020**: All HTTP API calls MUST go through the shared API client with consistent auth headers, error normalization, and retry behavior.
- **FR-021**: All WebSocket connections MUST go through `src/web/src/lib/websocket-client.ts`.
- **FR-022**: The design system MUST define a dark-mode-first premium palette using tailored HSL variables, deep neutral surfaces, emerald primary accents, and at least two supporting accent colors for status and market signals.
- **FR-023**: Login forms, dashboard widgets, chart overlays, and key workflow panels MUST use glass-like visual treatment with controlled blur, semi-transparent borders, and layered shadows while preserving text contrast.
- **FR-024**: Interactive controls MUST include subtle micro-animations for hover, active, focus, page transition, alert pulse, and loading skeleton shimmer states.
- **FR-025**: The responsive layout MUST avoid horizontal scrolling, incoherent overlap, and clipped text at 360 px, 768 px, and 1440 px viewports.
- **FR-026**: Sonner toast notifications MUST fire for login success/failure, signout success/warning, bot creation outcomes, real-time alerts, profile/settings save outcomes, credential operations, and unexpected error-boundary crashes.
- **FR-027**: Toast provider wiring MUST remain centralized and must not duplicate toasts through multiple mounted providers.
- **FR-028**: Every data-backed component MUST independently handle loading, empty, unauthorized, validation-error, network-error, and retry states.
- **FR-029**: Frontend application code for this feature MUST remain under `src/web/src`; no backend legacy paths may be created.
- **FR-030**: The feature MUST preserve `LIVE_TRADING_ENABLED=false` and MUST NOT introduce live-trading enablement behavior.

### Key Entities *(include if feature involves data)*

- **Authenticated Session**: Current user's auth state, access token presence, remember-me storage mode, and logout cleanup status.
- **User Profile**: User-visible profile fields including full name, avatar, risk level, email identity, and update metadata.
- **Credential Record**: Masked exchange credential metadata including provider, masked key label, status, created/updated timestamps, and rotate/delete capabilities.
- **Dashboard Monitor Status**: Portfolio summary, active bot status counts, health indicators, and last refreshed timestamp.
- **Alert Event**: Severity, source, message, timestamp, acknowledgement state, and toast eligibility.
- **Bot Simulation**: User-selected strategy, symbol, risk parameters, persisted simulation status, evaluation result, and error state.
- **Market Stream Event**: Symbol, price, change, volume, event time, stream status, and stale/reconnect metadata.
- **Visual Theme Token**: Named HSL value, semantic role, surface depth, glass opacity, shadow layer, and animation timing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of normal-runtime dashboard, profile, settings, credentials, bot, and market data flows use backend APIs or the shared WebSocket client, with no hardcoded fake data in those flows.
- **SC-002**: Static scans find zero raw component-level `fetch(` calls outside the shared API client and zero raw `new WebSocket` or `WebSocket(` usage outside the shared WebSocket client.
- **SC-003**: Logout from sidebar, topbar, and mobile navigation completes local auth cleanup in under 500 ms after user confirmation or click, excluding remote network latency.
- **SC-004**: Profile update, credential rotate/delete, dashboard load, bot creation, and market stream workflows each have automated coverage for loading, success, unauthorized, network-error, and retry behavior.
- **SC-005**: Frontend unit and integration tests run offline and deterministically with mocked Supabase Auth, HTTP, and WebSocket dependencies.
- **SC-006**: Visual review at 360 px, 768 px, and 1440 px confirms no horizontal scrolling, no clipped button labels, no overlapping controls, and no unreadable glass panels on auth, dashboard, market, bots, settings, and profile screens.
- **SC-007**: All required toast workflows fire exactly one toast per user-visible event in test scenarios.
- **SC-008**: Static secret scans find no hardcoded Supabase keys, service-role keys, bearer tokens, JWT-like tokens, raw exchange credentials, or token logging in frontend source and frontend env files.
- **SC-009**: Production build, lint, and frontend test commands pass before feature completion.
- **SC-010**: `LIVE_TRADING_ENABLED=false` remains unchanged in `.env.example` and backend documentation references.

## Assumptions

- The existing Supabase browser client, custom auth storage adapters, shared API client, shared WebSocket client, Sonner toast system, shadcn/ui, Radix UI, TailwindCSS, TanStack Query, and Zustand patterns remain the foundation.
- Normal development targets `VITE_API_URL=http://localhost:8000/api/v1` and `VITE_WS_URL=ws://localhost:8000/ws/market` unless environment files override them.
- Explicit mock mode remains available for deterministic local visual checks and tests, but normal runtime must use backend APIs and WebSocket configuration.
- Backend endpoints for profile, credentials, monitor status, monitor alerts, bot simulations, and market WebSocket streams are expected to exist or be documented by existing backend contracts. If an endpoint is missing, this feature must surface an unavailable state and document the contract gap rather than fake success.
- No database migrations are expected for this frontend-focused feature.
- No backend runtime implementation is planned unless contract verification proves a required existing endpoint is missing and the user explicitly expands scope.

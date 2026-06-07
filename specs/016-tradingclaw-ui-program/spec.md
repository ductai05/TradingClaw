# Feature Specification: TradingClaw UI/UX Integration Improvement Program

**Feature Branch**: `016-tradingclaw-ui-program`

**Created**: 2026-06-06

**Status**: Draft

**Input**: User description: Start a Spec Kit driven UI/UX and integration improvement program for TradingClaw covering auth, docs, terms, password reset, change password, settings, avatar, provider configuration, notifications, bot and journal creation modals, market trading workspace, dashboard real data, ML APIs, mock-data audit, backend/frontend API gap audit, and database schema audit.

## User Scenarios & Testing

### User Story 1 - Auth, Docs, and Password Recovery (Priority: P1)

A visitor or authenticated trader can understand the TradingClaw brand, register with a linked terms policy, request a reset link, complete Supabase password reset on the reset-password page, and change their password from account settings without exposing auth secrets.

**Why this priority**: Auth and account recovery block all protected workflows and have the highest user support risk.

**Independent Test**: Validate auth pages, docs/tutorial route, register terms link, reset-password route handling, and change-password form using mocked Supabase/auth calls and browser QA across required viewports.

**Acceptance Scenarios**:

1. **Given** a visitor on the register page, **When** they inspect "I accept the terms", **Then** the word "terms" is a link to application policy or tutorial documentation.
2. **Given** a user opens a Supabase reset link, **When** the app receives the recovery session, **Then** the user remains on reset-password and can submit a new password.
3. **Given** an authenticated user opens settings, **When** they submit old password, new password, and confirmation, **Then** the app validates the fields and uses an approved auth flow without logging tokens or passwords.

---

### User Story 2 - Account Settings, Avatar, Provider Config, and Notifications (Priority: P1)

An authenticated trader can view accurate profile state from the avatar menu, update avatar/profile information only through a durable contract, configure AI provider settings without browser secret leakage, and manage dismissible notifications.

**Why this priority**: The current header status and avatar behavior can mislead users about backend connectivity and account state.

**Independent Test**: Validate topbar, avatar dropdown, settings profile, provider configuration, notification close controls, and secret redaction using component tests and browser QA.

**Acceptance Scenarios**:

1. **Given** backend status is connected, checking, slow, or unavailable, **When** the user views the header, **Then** the indicator uses green, yellow, or red status with accurate copy.
2. **Given** the user hovers or opens the avatar control, **When** profile data is loaded, **Then** the dropdown shows name, risk level, profile state, Settings, Docs/Tutorial, and Logout links.
3. **Given** a user configures an OpenAI-compatible provider, **When** they save, **Then** provider secrets are not stored in browser storage unless an approved design explicitly permits it.
4. **Given** toasts are visible, **When** the user closes one or selects close all, **Then** the selected notification state updates without losing unrelated workflow state.

---

### User Story 3 - Bot and Journal Creation Modals (Priority: P2)

A trader can create bot simulations and journal entries from clear modal flows that preserve existing validation, focus management, and fallback behavior.

**Why this priority**: These changes improve core workflows while preserving existing backend simulation and local journal fallback boundaries.

**Independent Test**: Validate modal open/close, stepper/progress, form validation, success/error states, and focus behavior for `/bots` and `/journal`.

**Acceptance Scenarios**:

1. **Given** the Bots page is loaded, **When** the user clicks "+ Create Bot", **Then** a modal opens with a progress stepper at the top and uses the existing backend simulation flow.
2. **Given** the Journal page is loaded, **When** the user clicks "+ New Entry", **Then** a modal opens for configuring the entry and saving it through the existing journal persistence fallback.

---

### User Story 4 - Market Trading Workspace (Priority: P2)

A trader can use a Binance-inspired market workspace with a focused chart, asset selector, controlled stream status, Signal/Order/Tutor side panel, sandbox order workflow, and safe chart interactions.

**Why this priority**: Market is the highest-complexity UI and must remain safe, performant, and clear before adding broader ML or trading functionality.

**Independent Test**: Validate asset selection, chart latest-candle framing, drag/zoom behavior, side-panel tabs, sandbox order states, stream status, and right-click actions using mocked backend and WebSocket clients plus browser chart QA.

**Acceptance Scenarios**:

1. **Given** candles are loaded for a selected asset, **When** the chart first renders or symbol/timeframe changes, **Then** the latest candles are visible without repeated auto-fit during stream updates.
2. **Given** the user opens the asset selector, **When** supported asset data exists, **Then** the popup shows symbol, last price, change, and funding rate or a clear unavailable state.
3. **Given** the user submits an order, **When** the order is processed, **Then** it remains sandbox/Testnet or dry-run and appears in an order/trade log without enabling live trading.

---

### User Story 5 - Dashboard Real Data and Backend Status (Priority: P2)

A trader can read dashboard portfolio, portfolio value, BTCUSDT market trend, bot status, and backend connectivity from real backend data where available, with explicit unavailable states where contracts do not exist.

**Why this priority**: Dashboard is the primary overview surface and currently mixes real monitor data with mock or derived values.

**Independent Test**: Validate dashboard mappers, widgets, status indicator states, chart replacement, and error/unavailable handling with mocked shared API responses.

**Acceptance Scenarios**:

1. **Given** monitor status returns bot counts, **When** dashboard loads, **Then** bot status reflects those counts.
2. **Given** real candle data exists for BTCUSDT, **When** dashboard chart renders, **Then** it uses that data rather than mock candles.
3. **Given** portfolio data is not available from backend, **When** dashboard renders, **Then** the UI says unavailable rather than fabricating values.

---

### User Story 6 - ML Integration and Mock-Data Removal (Priority: P3)

A trader can see Kronos, FinBERT, and Isolation Forest outputs only after backend server-side integration is implemented, with mock data removed only where real replacements exist.

**Why this priority**: ML outputs can influence trading behavior and must be integrated through secure, tested backend contracts.

**Independent Test**: Validate backend ML client with fake service responses, route/OpenAPI contracts, frontend reports/market states, timeout fallbacks, and secret hygiene scans.

**Acceptance Scenarios**:

1. **Given** the ML service is reachable by backend, **When** a server-side request runs, **Then** the frontend receives only user-safe prediction, sentiment, or anomaly output.
2. **Given** the ML service is unavailable, **When** a user opens an ML-backed surface, **Then** the UI shows neutral, unavailable, or retry state rather than fabricated advice.
3. **Given** a mock-data surface has no real replacement, **When** mock removal is considered, **Then** the fallback remains explicit and documented.

---

### User Story 7 - API Gap and Database Schema Audit (Priority: P1)

A maintainer can review every planned data integration against current backend endpoints and database schema before broad implementation begins.

**Why this priority**: Several requested items require backend contracts or schema changes. Implementation without audit would risk broken contracts, unsafe migrations, or mock removal without real data.

**Independent Test**: Validate audit documents by cross-checking backend docs, `src/apps` routes/schemas/services, `src/db`, frontend API contracts, and frontend feature clients.

**Acceptance Scenarios**:

1. **Given** a requested frontend data integration, **When** the API audit is reviewed, **Then** it maps to an existing endpoint, planned endpoint, or explicit non-goal.
2. **Given** a database table or migration artifact, **When** the DB audit is reviewed, **Then** it is classified as active, planned, legacy, unused, or unsafe to remove.

### Edge Cases

- Supabase reset links include recovery state in URL hash or query parameters.
- Backend is healthy but a specific protected endpoint returns unauthorized.
- Backend health checks are slow or still pending.
- Credential namespace verification succeeds but balance/permission validation fails.
- `binance` and `binance_testnet` credentials have different validation capabilities.
- ML service is deployed but unreachable from the main backend.
- ML API key is absent, rotated, invalid, or server-only.
- Market stream connects but sends unreadable frames or stale data.
- Funding rate is unavailable for the selected spot asset.
- Mock mode is explicitly enabled for visual QA or tests.
- A real backend/database replacement is missing for journal, provider config, avatar, portfolio, or ML output.
- A user attempts to configure unsupported provider secrets.
- Viewports at 375px, 768px, 1024px, and 1440px reveal overflow, clipped dialogs, chart stutter, or layout shift.

## Requirements

### Functional Requirements

- **FR-001**: The program MUST produce phased implementation tasks and acceptance criteria before any product code is implemented.
- **FR-002**: Auth pages MUST preserve the right-side auth form panel while strengthening the trading/OpenClaw brand experience on the landing side.
- **FR-003**: Register MUST expose a hyperlink on "terms" that opens application policy or tutorial documentation.
- **FR-004**: Forgot-password and reset-password flows MUST support Supabase reset links without exposing tokens or redirecting users away before password update.
- **FR-005**: Settings MUST plan a change-password feature requiring old password, new password, and confirm new password.
- **FR-006**: Header MUST remove the global "Search symbol" input.
- **FR-007**: Backend status MUST be represented as green connected, yellow checking/waiting/slow, or red disconnected/error using a real connectivity check.
- **FR-008**: Avatar dropdown MUST show profile name, risk level, profile state, Settings, Docs/Tutorial, and Logout links.
- **FR-009**: Avatar upload/update MUST be implemented only after a durable profile/avatar contract is verified.
- **FR-010**: Provider Configuration MUST support OpenAI-compatible provider fields and MUST NOT store provider secrets in browser storage unless explicitly designed and documented.
- **FR-011**: Push notifications/toasts MUST provide a close control and close-all action without exposing sensitive data.
- **FR-012**: Bots page MUST provide a top-right "+ Create Bot" button that opens the existing creation wizard in a modal with progress/stepper.
- **FR-013**: Journal "+ New Entry" MUST open a creation modal while preserving the existing fallback until a real backend journal contract exists.
- **FR-014**: Market workspace MUST improve asset selection, selected asset display, latest-candle focus, chart drag/zoom behavior, and Signal/Order/Tutor side-panel workflows.
- **FR-015**: Market order UI MUST remain sandbox, Testnet, dry-run, or paper-trading scoped and MUST NOT enable real-money trading.
- **FR-016**: Market stream warning toasts MUST be replaced or suppressed in favor of controlled connection state.
- **FR-017**: API credential UI MUST mark Connected only after a validation or balance check succeeds, Error/Invalid on failure, and Disconnected when disabled.
- **FR-018**: Dashboard MUST use real backend data where available and MUST show unavailable states where real data is not available.
- **FR-018b**: Dashboard Portfolio Summary MUST be organized as a list/grid of individual cards grouped by API Credential, each displaying total value/balance, 24h PnL change, state badge, a mini sparkline 7-day trend history, and hoverable data-point tooltips.
- **FR-019**: ML integration MUST reference `docs/backend/deployment/ml-service-deployment.md` and route Kronos, FinBERT, and Isolation Forest calls through backend server-side integration.
- **FR-020**: Mock data MUST be removed only when a verified real backend, database, or API replacement exists.
- **FR-021**: Backend to Frontend API Gap Audit and Database Schema Audit MUST be completed before broad data integration and schema clean/optimize changes.
- **FR-022**: Frontend implementation tasks MUST keep application code under `src/web/src` and use the shared API client for HTTP calls.
- **FR-023**: Backend implementation tasks, if approved, MUST keep application code under `src/apps` and database scripts under `src/db`.
- **FR-024**: All phases MUST include target files, acceptance criteria, non-goals, API assumptions, tests required, browser validation checklist, and risk notes.
- **FR-025**: Validation strategy MUST include browser QA at 375px, 768px, 1024px, and 1440px for changed UI routes.

### Key Entities

- **Auth Recovery Flow**: The forgot/reset password journey and recovery session state.
- **Policy Document**: User-facing terms/tutorial documentation linked from registration and profile menu.
- **Profile Summary**: Name, risk level, profile state, and avatar data displayed in header/avatar surfaces.
- **Backend Connection Status**: Green, yellow, or red state derived from real backend checks.
- **Provider Configuration**: OpenAI-compatible provider metadata, endpoint/base URL, API type, model id, max tokens, temperature, and secret reference.
- **Credential Connection Status**: Connected, pending, disconnected, invalid, or error state derived from validation.
- **Bot Creation Draft**: Existing strategy/parameters/review/result wizard data.
- **Journal Entry Draft**: Entry fields captured before saving.
- **Market Asset Summary**: Symbol, icon, last price, change, funding rate, and availability.
- **Market Workspace State**: Selected symbol, timeframe, stream status, chart state, order form, and logs.
- **Dashboard Data State**: Portfolio, market trend, bot status, alerts, and unavailable reasons.
- **ML Insight**: Prediction, sentiment, or anomaly output produced by backend server-side ML integration.
- **Mock Data Inventory**: Catalog of fallback data and its verified replacement status.
- **API Gap Finding**: Mapping from requested UI behavior to backend contract status.
- **Database Audit Finding**: Classification and action plan for database tables, indexes, and policies.

## Success Criteria

### Measurable Outcomes

- **SC-001**: The planning task produces `docs/design/tradingclaw-ui-review.md`, `docs/design/tradingclaw-ui-roadmap.md`, and internally consistent Spec Kit artifacts before implementation begins.
- **SC-002**: Each phase lists target files, acceptance criteria, non-goals, API assumptions, tests, browser validation at 375px, 768px, 1024px, and 1440px, and risk notes.
- **SC-003**: Security-sensitive tasks clearly identify secrets, credentials, auth tokens, ML keys, provider keys, and live-trading constraints.
- **SC-004**: Mock-data removal tasks identify a verified real replacement before removal.
- **SC-005**: Phase A can be approved and implemented independently without requiring broad market, dashboard, ML, or database changes.
- **SC-006**: Future implementation can run `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` for frontend shared changes and appropriate backend pytest/OpenAPI checks for backend changes.
- **SC-007**: No implementation task enables real-money trading or changes live-trading defaults.
- **SC-008**: ML integration plan references server-side integration and does not require frontend exposure of the ML API key.

## Assumptions

- Existing Vite React 19, TypeScript, Tailwind 4, shadcn/ui, Radix UI, lucide-react, TanStack Query, Supabase Auth, shared API client, and shared WebSocket client remain the frontend foundation.
- Default frontend runtime uses `VITE_API_URL`, `VITE_WS_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`; no source fallback to hardcoded endpoints is introduced.
- Explicit mock mode remains available for tests and visual isolation.
- Current backend monitor, bot simulation, market data, candles, balances, orders, profiles, credentials, and tutor endpoints are the only active source until audits justify changes.
- Live trading remains out of scope.
- ML service integration is backend-mediated and uses server-side environment variables.
- The current repo path breaks some Spec Kit PowerShell scripts because they call `Set-Location` with bracketed paths. Manual Spec Kit artifact generation is used for this planning run and recorded as a tooling risk.

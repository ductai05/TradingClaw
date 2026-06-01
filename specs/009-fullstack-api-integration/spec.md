# Feature Specification: Full-Stack API Integration

**Feature Branch**: `009-fullstack-api-integration`

**Created**: 2026-06-01

**Status**: Draft

**Input**: User description: "Merge the feat/backend and feat/frontend branches into a unified develop branch and connect all frontend features to the real backend API endpoints. The frontend currently uses MSW handlers for all API calls. After this feature, the frontend must call the real FastAPI backend at localhost:8000. Merge feat/backend first, merge feat/frontend second, resolve shared-file conflicts, keep backend under src/apps, database under src/db, frontend under src/web, use real dashboard, market, bots, and alerts endpoints, keep mocks only for test or storybook mode, preserve LIVE_TRADING_ENABLED=false, and verify backend tests plus frontend build."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Unified Develop Branch (Priority: P1)

As a developer, I need one development branch that contains the current backend and frontend work together so that full-stack integration can be tested from a single checkout.

**Why this priority**: Real API integration cannot be validated until the backend and frontend histories coexist without losing files, environment defaults, or shared configuration.

**Independent Test**: Inspect the final branch history and changed-file set. Confirm that the unified branch is based on the stable project branch, includes backend changes before frontend changes, contains both backend and frontend trees, and resolves shared-file conflicts without deleting safety or build configuration. HTTP behavior is not changed by this story, so OpenAPI verification is not required for the merge itself.

**Acceptance Scenarios**:

1. **Given** the stable project branch and the backend feature branch, **When** the unified development branch is created and the backend work is merged first, **Then** backend code remains under `src/apps`, database files remain under `src/db`, backend tests and docs remain available, and `LIVE_TRADING_ENABLED=false` remains the default.
2. **Given** the unified branch already contains backend work, **When** the frontend branch is merged second, **Then** frontend code exists under `src/web` and does not overwrite backend source, database files, or backend documentation.
3. **Given** shared files such as environment templates, ignore rules, or root configuration files conflict, **When** conflicts are resolved, **Then** both backend and frontend local development requirements remain represented and no raw secret values are introduced.

---

### User Story 2 - Use Real Backend Data in Frontend Workflows (Priority: P1)

As a developer running the application locally, I need the dashboard, market, bot, and alert screens to call the real backend so that UI behavior reflects actual backend contracts instead of mock data.

**Why this priority**: The current mocked data path hides integration failures. Connecting the primary screens to real backend responses is the core value of the feature.

**Independent Test**: Start the backend and frontend locally with default local URLs. Use browser network inspection and UI behavior to confirm that dashboard, market, bot, and alert requests reach the backend, receive real responses, and display loading, empty, success, and error states. Existing backend OpenAPI documentation must continue to describe any backend endpoint used by the UI; any newly exposed backend endpoint must include request and response verification through tests.

**Acceptance Scenarios**:

1. **Given** the backend is running locally and the frontend starts with default configuration, **When** the dashboard loads, **Then** it requests monitor status and alert data from the backend and renders either real data or a clear empty state.
2. **Given** the market screen is opened for a supported symbol and provider, **When** the page loads, **Then** it fetches the ticker from the backend and receives live market updates through the backend market stream when available.
3. **Given** an authenticated local user creates or views a bot simulation, **When** the bot UI performs create, read, tick, or stop actions, **Then** each supported action uses the backend bot simulation contract and shows success or backend validation errors without using mock fixtures.
4. **Given** alerts exist for the current user, **When** the alert screen is opened or pagination changes, **Then** it retrieves alert data from the backend and preserves the newest-first ordering documented by the backend.

---

### User Story 3 - Restrict Mocking to Test and Storybook Modes (Priority: P2)

As a developer, I need mock handlers to remain available for isolated tests and visual development while ensuring normal local runtime uses the real backend.

**Why this priority**: Mocks are still useful for test isolation, but activating them in normal development would invalidate the integration goal.

**Independent Test**: Run the normal frontend development mode and confirm no mock worker intercepts API or stream traffic. Run test or storybook-equivalent mode and confirm existing mock handlers can still provide deterministic data. This story does not require backend OpenAPI changes.

**Acceptance Scenarios**:

1. **Given** the frontend is running in normal local development mode, **When** a screen makes an API call, **Then** the request is not intercepted by mock handlers and reaches the configured backend URL.
2. **Given** the frontend is running in test or storybook mode, **When** components need deterministic data, **Then** the existing mock handlers can be enabled without changing production or normal development behavior.
3. **Given** the real backend is unavailable, **When** a connected screen tries to load data, **Then** the UI shows a clear error state, avoids infinite loading, and does not silently fall back to mocks.

---

### User Story 4 - Verify Local Full-Stack Operation (Priority: P2)

As a developer, I need a repeatable verification procedure that proves the merged application runs locally end to end.

**Why this priority**: Merge success and API integration are only useful if a developer can reproduce them with clear commands and expected outcomes.

**Independent Test**: Run the documented local verification flow: backend test suite, backend server, frontend dev server, key UI flows, and frontend production build. If backend CORS behavior changes, backend tests must verify the allowed frontend origin. Existing OpenAPI tests must remain green.

**Acceptance Scenarios**:

1. **Given** the backend and frontend dependencies are installed, **When** a developer follows the local verification steps, **Then** the backend is reachable on port 8000 and the frontend is reachable on port 5173.
2. **Given** both servers are running, **When** the dashboard, market, bots, and alerts workflows are exercised, **Then** each workflow uses the backend and reports failures through user-visible error states.
3. **Given** final validation is run, **When** backend tests and frontend build complete, **Then** both succeed without TypeScript errors, missing environment variables, or CORS failures.

---

### Edge Cases

- Stable base branch selection must be explicit if `main` is not the safest branch at implementation time.
- If the bot UI requires a list, update, or delete operation that the backend does not currently expose, the feature must either add the missing backend contract with tests and docs or adjust the UI to only present supported actions.
- If authentication is required for monitor, bot, or alert endpoints, the frontend must reuse the existing authentication state and must not embed tokens or secrets in source code.
- If the backend is unavailable, returns validation errors, or rejects credentials, the UI must show recoverable errors and must not switch to mock data automatically.
- If the market stream disconnects, the UI must report stale or disconnected state and retry safely without creating duplicate subscriptions.
- If CORS already allows the local frontend origin, the feature must preserve that behavior and may add tests instead of changing configuration.
- `LIVE_TRADING_ENABLED=false` must remain the default and no frontend action may imply live trading is enabled.
- Mock handlers must not be deleted because they are still required for tests and storybook-style isolated rendering.
- No raw API keys, secret keys, JWTs, Fernet keys, exchange credentials, or provider tokens may appear in frontend source, backend source, environment templates, logs, docs, demos, or test fixtures.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST produce a unified `develop` branch that starts from the stable project branch and includes the backend feature branch before the frontend feature branch.
- **FR-002**: The unified branch MUST preserve backend code under `src/apps`, database files under `src/db`, and frontend code under `src/web` without recreating legacy backend directories.
- **FR-003**: Shared-file conflict resolutions MUST retain backend safety defaults, frontend build requirements, environment template entries, ignore rules, and root project configuration needed by both applications.
- **FR-004**: The frontend MUST use a configurable local API base URL with a default equivalent to the backend API prefix at localhost port 8000.
- **FR-005**: The frontend MUST use a configurable market stream URL with a default equivalent to the backend market stream at localhost port 8000.
- **FR-006**: Dashboard data MUST come from the backend monitor status and monitor alerts contracts rather than mock fixtures during normal local runtime.
- **FR-007**: Market ticker data MUST come from the backend market data ticker contract, and real-time market updates MUST come from the backend market stream when the stream is available.
- **FR-008**: Bot simulation create, read, manual tick, and stop actions MUST use backend bot simulation contracts. Any additional bot list, update, or delete UI behavior MUST be backed by a real backend contract or removed from the real-runtime UI.
- **FR-009**: Alert list behavior MUST use the backend monitor alerts contract and support the pagination or limit controls exposed by that backend contract.
- **FR-010**: Mock handlers MUST remain in the repository and MUST only activate in test, storybook-style, or explicitly configured mock modes.
- **FR-011**: Normal local development and production-like frontend runtime MUST not silently fall back to mock handlers when the backend is unavailable.
- **FR-012**: Every real API call used by frontend features MUST expose loading, success, empty, validation-error, network-error, and retry behavior appropriate to the screen.
- **FR-013**: Retry behavior MUST avoid unsafe repeated mutations. Read operations may retry automatically, while create, tick, and stop actions must only retry through explicit user action or idempotent backend behavior.
- **FR-014**: The backend MUST allow the local frontend origin used by the development server, either by preserving the existing setting or by adding it with corresponding backend tests.
- **FR-015**: Any backend endpoint, schema, or CORS behavior changed by this feature MUST have corresponding backend tests and backend documentation updates.
- **FR-016**: Existing backend OpenAPI request and response documentation MUST remain valid for all HTTP endpoints used by the frontend.
- **FR-017**: The frontend build MUST complete without TypeScript errors after real backend integration.
- **FR-018**: The backend test suite MUST remain green after branch merge and any backend integration adjustments.
- **FR-019**: `LIVE_TRADING_ENABLED=false` MUST remain the default, and the feature MUST NOT add live trading behavior, raw secret exposure, or unsafe exchange fallback behavior.
- **FR-020**: The final documentation or quickstart for the feature MUST explain how to run the backend, run the frontend, verify real backend calls, and run backend and frontend validation commands.

### Key Entities

- **Unified Development Branch**: The final branch that contains merged backend and frontend work and serves as the local full-stack development base.
- **Runtime API Configuration**: The frontend configuration that determines the backend HTTP API and market stream locations for normal runtime and test modes.
- **Backend Data Contract**: A real backend HTTP or stream contract used by a frontend workflow, including monitor status, alerts, market ticker, market stream, and bot simulation actions.
- **Frontend Workflow**: A user-facing screen or feature area that consumes backend data, including dashboard, market, bots, and alerts.
- **Mock Runtime Mode**: An isolated test or storybook-style mode where mock handlers provide deterministic responses without contacting the backend.
- **Validation Result**: Evidence that backend tests, frontend build, real API routing, CORS behavior, and local end-to-end checks succeeded.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can check out the unified branch, start both local applications, and load the dashboard with backend-sourced status or an explicit empty state in under 10 minutes after dependencies are installed.
- **SC-002**: During normal local runtime, 100% of dashboard, market, bot, and alert data requests target the configured backend or market stream and 0 requests are intercepted by mock handlers.
- **SC-003**: The market screen displays either a current ticker update or a clear disconnected or unavailable state within 5 seconds of opening a supported symbol page.
- **SC-004**: Bot simulation create, read, manual tick, and stop workflows complete through the backend for a valid authenticated local user, with backend validation errors shown to the user when inputs are invalid.
- **SC-005**: When the backend is stopped, each connected screen exits loading state and shows a recoverable error within 10 seconds without switching to mock data.
- **SC-006**: Final validation shows backend tests passing, frontend production build passing, and no TypeScript errors.
- **SC-007**: Review of changed files confirms no runtime backend code outside `src/apps`, no database files outside `src/db`, no deletion of mock handlers, no raw secrets, and `LIVE_TRADING_ENABLED=false` preserved.

## Assumptions

- `main` is the default stable base for the unified branch unless planning verifies a more stable branch.
- The current backend endpoint reference under `docs/backend/api/endpoints.md` is the source of truth for available API contracts.
- The frontend already has routing and screen structure for dashboard, market, bots, and alerts; this feature changes data sources and states rather than redesigning the product.
- Existing authentication behavior is reused for protected backend endpoints. This feature does not introduce a new authentication system.
- Local backend development uses port 8000 and local frontend development uses port 5173.
- Backend unit tests remain offline and deterministic. Frontend mocks remain available for isolated tests and storybook-style rendering.
- Live trading remains out of scope. Sandbox or simulation behavior may be used only where already supported by the backend.

# Feature Specification: Reports API Integration

**Feature Branch**: `tier2/reports-api`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "Implement F-REPORTS-API for TradingClaw Tier 2. Replace the Reports page mock-only data flow with real backend API integrations while keeping mock data as a demo fallback. Add report data hooks, period selection, loading, error, empty, and mock fallback states, then verify in Browser."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View market forecast from live report data (Priority: P1)

A trader opens the Reports page and sees the price forecast chart populated from available market candle data for the selected period. If the API is still loading, unavailable, unauthorized, empty, or malformed, the chart area clearly communicates that state without crashing the page.

**Why this priority**: Market forecast is the primary Reports panel and the clearest user value from replacing the mock-only flow.

**Independent Test**: Render the Reports page with controlled market data responses and verify the chart receives transformed candle data, period changes alter the selected data window, and loading, error, empty, malformed, and mock fallback states are visible.

**Acceptance Scenarios**:

1. **Given** mock mode is disabled and the market data API returns OHLCV candles, **When** the user opens `/reports`, **Then** the forecast chart displays data derived from the returned candles.
2. **Given** the user changes the period selector to This Week, Last Week, This Month, or Custom, **When** the selection is applied, **Then** the chart data request and visible report range reflect that period without a page crash.
3. **Given** the market data API is loading, unavailable, unauthorized, empty, or malformed, **When** the Reports page renders, **Then** the chart panel displays the matching loading, error, or empty state.

---

### User Story 2 - Review alerts and simulated signals from backend report sources (Priority: P2)

A trader reviews anomaly and signal history sections that reflect monitor alerts and bot simulations instead of static mock data. The page keeps each panel independently resilient if one backend source is unavailable.

**Why this priority**: Alerts and signals make the Reports page useful for evaluating recent bot and monitor behavior after the forecast panel is integrated.

**Independent Test**: Provide controlled monitor alert and bot simulation responses and verify the anomaly panel and signal table map backend fields correctly while preserving independent loading, error, empty, and malformed states.

**Acceptance Scenarios**:

1. **Given** monitor alerts are available, **When** the Reports page renders, **Then** the anomaly panel shows alert severity, status, symbol, message, and timestamp in the established Reports layout.
2. **Given** bot simulations are available, **When** the Reports page renders, **Then** the signal history table shows simulation type, symbol, status, timestamps, and available performance or trigger details.
3. **Given** alerts or simulations fail independently, **When** the Reports page renders, **Then** only the affected panel shows the appropriate error or empty state while the rest of the page remains usable.

---

### User Story 3 - Use demo fallback and sentiment placeholder safely (Priority: P3)

A trader or reviewer can still view a meaningful Reports demo when mock mode is explicitly enabled, and the sentiment section remains honest when no sentiment API exists.

**Why this priority**: Demo fallback keeps the page reviewable without a backend, while the sentiment placeholder prevents fabricated live sentiment data.

**Independent Test**: Run the Reports page with mock mode enabled and disabled, verify mock data is used only when explicitly enabled, and verify the sentiment timeline shows a graceful empty state when no sentiment API is available.

**Acceptance Scenarios**:

1. **Given** mock mode is explicitly enabled, **When** the Reports page renders, **Then** the existing Reports mock data powers the forecast, anomaly, sentiment, and signal sections without backend dependency.
2. **Given** mock mode is disabled and no sentiment API exists, **When** the sentiment section renders, **Then** it shows a graceful empty state rather than fabricated live data.
3. **Given** mock mode is disabled and a real API fails, **When** the affected panel renders, **Then** the user sees a clear empty or error state rather than a silent demo-data substitution.

---

### Edge Cases

- The Reports page is opened while an API request is pending.
- The backend is not running, returns a network failure, or returns a non-2xx response.
- The backend returns 401 or 403 for user-scoped alerts or simulations.
- The backend returns an empty array for candles, alerts, simulations, or sentiment.
- The backend returns a malformed item or missing optional fields.
- A period selection produces no data for the selected range.
- Custom period input is incomplete or invalid.
- Mock mode is enabled through the approved frontend runtime flag.
- Frontend application code remains under `src/web/src`.
- Frontend runtime configuration uses `VITE_*` values and does not hardcode Supabase keys, API URLs, WebSocket URLs, or browser-exposed secrets.
- Auth tokens are not logged in production builds.
- The feature does not change live trading settings, order execution, database schema, credentials flow, bots page, alerts page, journal page, settings page, or LLM settings.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Reports page MUST load OHLCV candle data from the existing market data backend source when mock mode is disabled and the API is available.
- **FR-002**: The forecast panel MUST transform returned OHLCV candles into the data shape required by the existing price forecast visualization without fabricating prices.
- **FR-003**: Users MUST be able to choose This Week, Last Week, This Month, or Custom as the Reports period.
- **FR-004**: The selected period MUST consistently influence the report data range and visible period context.
- **FR-005**: The anomaly panel MUST map monitor alerts to the existing anomaly presentation, including severity, status, symbol, message, and timestamp when those fields are available.
- **FR-006**: The signal history table MUST map bot simulations to the existing signal history presentation, including simulation type, symbol, status, timestamps, and available trigger or performance details.
- **FR-007**: The sentiment timeline MUST show a graceful empty state when no sentiment API is available.
- **FR-008**: Each Reports section MUST provide loading, error, empty, unauthorized, and malformed-response states without crashing the page.
- **FR-009**: The Reports page MUST use the existing mock report data only when mock mode is explicitly enabled through the approved frontend runtime flag.
- **FR-010**: When mock mode is disabled, failed real API calls MUST NOT silently fall back to demo data unless the UI clearly labels the result as fallback or unavailable.
- **FR-011**: All frontend API calls for this feature MUST go through the shared API client with proper error handling and loading states.
- **FR-012**: Frontend application code for this feature MUST remain under `src/web/src`.
- **FR-013**: Frontend runtime configuration for this feature MUST use `VITE_*` values and MUST NOT hardcode Supabase keys, API URLs, WebSocket URLs, auth tokens, or browser-exposed secrets.
- **FR-014**: The feature MUST NOT log auth tokens in production builds.
- **FR-015**: The feature MUST preserve `LIVE_TRADING_ENABLED=false` as the default and MUST NOT add live trading, paper trading, sandbox order execution, database migrations, or credential decryption behavior.
- **FR-016**: The feature MUST include frontend tests for data mapping, mock mode selection, period selection, and loading, error, empty, unauthorized, and malformed states.
- **FR-017**: The feature MUST update Reports integration notes in `docs/design/ui-layout.md` Appendix A/B only.
- **FR-018**: The feature MUST include a minimal runnable demo path through mock mode and Browser verification of `/reports`.

### Key Entities *(include if feature involves data)*

- **Report Period**: The user-selected time range for report data. Includes This Week, Last Week, This Month, and Custom.
- **Candle Data Point**: A market OHLCV item used to derive forecast chart values. Key attributes include timestamp, open, high, low, close, and volume.
- **Report Alert**: A monitor alert shown in the anomaly panel. Key attributes include id, severity, status, symbol, message, and timestamp.
- **Report Signal**: A bot simulation shown in signal history. Key attributes include id, simulation type, symbol, status, timestamps, and available trigger or performance details.
- **Sentiment Entry**: A sentiment timeline item when a future source exists. In this feature, absence of a real source is represented as an empty state.
- **Report Data State**: The per-section state presented to the user, including loading, loaded, empty, error, unauthorized, malformed, and mock fallback.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With mock mode enabled, `/reports` renders all four existing Reports sections using demo data without requiring the backend.
- **SC-002**: With mock mode disabled and successful controlled API responses, forecast, anomalies, and signals render mapped backend data within 2 seconds after responses resolve in a local browser run.
- **SC-003**: The period selector supports all four required options, and changing the selection updates the visible period context without a full page reload.
- **SC-004**: Loading, empty, unauthorized, API unavailable, and malformed-response states are visibly distinguishable in the relevant Reports sections.
- **SC-005**: The feature passes `cd src/web && npm run build` and `cd src/web && npm test -- --passWithNoTests`.
- **SC-006**: Browser verification captures screenshots for loaded or fallback data, loading state if possible, empty or error state if possible, and the period selector open state.
- **SC-007**: A source audit finds no hardcoded Supabase keys, API URLs, WebSocket URLs, browser-exposed secrets, auth token logging, live trading changes, database migrations, or modifications to out-of-scope pages.

## Assumptions

- Existing authentication and shared frontend API client behavior remain available and are reused.
- The backend market data endpoint for OHLCV is public or already handles authentication through the shared API client.
- Monitor alerts and bot simulation APIs may require an authenticated user; unauthorized responses are expected in browser verification if no session exists.
- No sentiment API exists for this feature, so sentiment uses an honest empty state unless mock mode is enabled.
- No backend code or database changes are required for this feature.
- Live trading, order execution, credential decryption, and LLM provider behavior are out of scope.
- Browser verification may use mock mode when the backend is unavailable or APIs cannot be verified live.

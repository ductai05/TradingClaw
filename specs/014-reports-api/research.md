# Research: Reports API Integration

## Decision: Reuse existing backend endpoints instead of adding Reports endpoints

**Rationale**: The goal maps each Reports component to existing endpoints. Backend docs confirm market data, monitor alerts, and bot simulations already exist. Adding a new backend aggregation endpoint would broaden scope and trigger backend documentation, OpenAPI, and route tests outside the requested Tier 2 frontend task.

**Alternatives considered**:

- Add a dedicated `/reports` backend endpoint. Rejected because it is outside scope and duplicates existing services.
- Keep all mock data. Rejected because the feature explicitly replaces the mock-only flow.

## Decision: Add Reports-local API hooks under `src/web/src/features/reports/api/`

**Rationale**: The goal requires hooks under the Reports feature. Existing feature modules use a local API layer plus React Query hooks, so this keeps the change scoped and consistent.

**Alternatives considered**:

- Put all logic in `src/web/src/features/reports/index.tsx`. Rejected because it would mix UI, fetching, mapping, and state decisions.
- Modify shared market, alerts, or bots pages. Rejected by the parallel constraint.

## Decision: Use existing shared API client and Zod validation

**Rationale**: The constitution requires frontend API calls through the shared API client. Existing market, alerts, and bots APIs already validate backend shapes with Zod. Reports should follow the same pattern and surface malformed responses as errors.

**Alternatives considered**:

- Use raw `fetch` in report components. Rejected by frontend implementation rules.
- Trust backend responses without parsing. Rejected because malformed-response states are required.

## Decision: Use `VITE_USE_MOCK_DATA=true` as the explicit Reports demo flag

**Rationale**: The goal names this flag. Existing app-wide mocks use `VITE_ENABLE_MOCKS`, but Reports needs direct support for the requested flag. The Reports feature can add its own helper and type declaration without changing unrelated mock behavior.

**Alternatives considered**:

- Reuse only `VITE_ENABLE_MOCKS`. Rejected because it would not satisfy the requested fallback flag.
- Always fall back to mock data on API failure. Rejected because real-mode failures must be visible unless clearly labeled.

## Decision: Real-mode sentiment uses an empty state

**Rationale**: The goal states the sentiment API may be unavailable and requires a graceful empty state. Creating fake real sentiment would misrepresent data provenance.

**Alternatives considered**:

- Continue showing `MOCK_SENTIMENT` in real mode. Rejected because it would silently present demo data as live data.
- Add a sentiment backend call. Rejected because no source contract exists in current backend docs.

## Decision: Period selector drives query limits and visible context

**Rationale**: The current OHLCV API contract accepts interval and limit. Reports can map This Week, Last Week, This Month, and Custom to a deterministic range context and candle limit while leaving complex date filtering out of scope if the backend lacks `start` and `end` parameters.

**Alternatives considered**:

- Add backend date-range parameters. Rejected because backend work is out of scope.
- Render a selector that does not affect data. Rejected because the selector must work.

## Decision: Browser verification prioritizes mock fallback when backend is unavailable

**Rationale**: The goal says backend availability must not block implementation. Browser checks should verify mock fallback and graceful empty/error states, and document which live APIs could not be verified.

**Alternatives considered**:

- Block until backend is running and authenticated. Rejected by goal constraints.
- Skip Browser verification. Rejected by the explicit Browser requirement.

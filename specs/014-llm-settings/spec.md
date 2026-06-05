# Feature Specification: AI / LLM Settings

**Feature Branch**: `tier2/llm-settings`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "Add an AI / LLM tab to Settings with provider credential configuration, usage limit controls, usage dashboard cards, and usage logs. Store provider keys through the existing credential flow where possible, use mock or empty states when backend APIs are unavailable, and do not add backend Python APIs."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure Provider Settings (Priority: P1)

An authenticated settings user can open a dedicated AI / LLM tab, choose an LLM provider, enter a provider API key without exposing it, choose a model, set generation defaults, and save or update the configuration through the existing credential boundary where supported.

**Why this priority**: Provider configuration is the entry point for all LLM-related settings and carries the highest security risk because it handles secret material.

**Independent Test**: Render the Settings page, open the AI / LLM tab, verify the tab is visible with a Brain icon, verify the provider dropdown, password API key input, provider-specific model selector, temperature slider, max token input, save button, and disabled or TODO-marked test connection state. Verify no full API key is displayed or logged and the secret input clears after save.

**Acceptance Scenarios**:

1. **Given** a settings user is on the Settings page, **When** the user opens the AI / LLM tab, **Then** the provider configuration form is visible with supported providers and a password-type API key input.
2. **Given** a provider is selected, **When** the user changes providers, **Then** the model selector updates to models associated with that provider.
3. **Given** the backend credential endpoint is unavailable or rejects a non-exchange provider name, **When** the user attempts to save, **Then** the UI shows a safe error or mock-only TODO state without storing or revealing the raw key.
4. **Given** a provider key has been entered, **When** the user saves successfully or enters mock-only mode, **Then** the raw key input is cleared and only masked status is shown.

---

### User Story 2 - Manage Usage Limits (Priority: P2)

A settings user can define how LLM usage should be governed by selecting a time window, setting a USD budget amount, adjusting soft and hard budget thresholds, and reviewing a current limit summary before future enforcement APIs are available.

**Why this priority**: Cost governance is necessary before users rely on paid LLM providers, but it can be delivered as local UI state until backend enforcement exists.

**Independent Test**: Open the AI / LLM tab, interact with the limit type control, budget input, soft limit slider, hard limit slider, and summary. Verify unlimited mode disables budget enforcement inputs where appropriate and that changes are reflected immediately in the summary.

**Acceptance Scenarios**:

1. **Given** the user selects Per Month and enters a budget, **When** soft and hard percentages are adjusted, **Then** the summary shows the selected budget window and calculated soft and hard thresholds.
2. **Given** the user selects Unlimited, **When** the limits section renders, **Then** the UI clearly indicates no budget cap and avoids implying active backend enforcement.
3. **Given** the user enters invalid budget values, **When** the limits section validates input, **Then** the UI prevents nonsensical values and keeps the summary understandable.

---

### User Story 3 - Review Usage Activity (Priority: P3)

A settings user can inspect LLM spend, remaining budget, request count, token count, budget utilization, and recent usage log entries with a manual refresh control. When real backend usage APIs are unavailable, the UI shows mock or empty states that are explicit and non-blocking.

**Why this priority**: Usage visibility helps users understand cost and activity, but it depends on backend data that may be incomplete in this tier.

**Independent Test**: Open the AI / LLM tab, verify dashboard cards, utilization progress bar color bands, manual refresh, and usage log table. Verify an empty or mock state renders when backend data is unavailable and the browser console has no rendering errors.

**Acceptance Scenarios**:

1. **Given** usage summary data is available, **When** the dashboard renders, **Then** total spent, remaining budget, requests, tokens, and utilization are visible.
2. **Given** utilization is below 70 percent, between 70 and 90 percent, or above 90 percent, **When** the progress bar renders, **Then** its state is green, yellow, or red respectively.
3. **Given** the user clicks manual refresh, **When** usage data refresh completes or falls back to mock data, **Then** the UI updates without polling and without rendering errors.
4. **Given** no usage rows are available, **When** the usage log renders, **Then** an accessible empty state appears instead of a broken table.

### Edge Cases

- Backend credential endpoints may reject provider names such as `openai`, `anthropic`, `google`, `groq`, or `ollama`; the UI must report the gap without unsafe local secret storage.
- Backend usage endpoints may be absent; the UI must use explicit mock data or an empty state with TODO markers rather than failing the tab.
- The API key input must always use password semantics and must never display a full provider key after save.
- Secret-bearing values must not be logged in development or production builds.
- Auth failures, network failures, loading states, empty states, and retry or refresh states must be visible and recoverable.
- The feature must not add live trading behavior, order execution behavior, or backend Python APIs.
- Frontend code must remain under `src/web/src`, and all API calls must use the shared API client rather than ad hoc HTTP calls.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST add an AI / LLM tab to Settings that is discoverable from the existing settings tab navigation and identified with a Brain icon.
- **FR-002**: System MUST provide provider configuration controls for OpenAI, Anthropic, Google AI, Groq, and Local / Ollama.
- **FR-003**: System MUST render an API key input as a password field, clear the raw input after a save attempt, and never display a full provider key.
- **FR-004**: System MUST provide provider-specific model selection, a temperature range from 0.0 to 2.0, and a maximum token input.
- **FR-005**: System MUST route supported provider credential saves through the existing shared API client and existing credential endpoints where backend constraints allow.
- **FR-006**: System MUST show a safe disabled, TODO, mock-only, or error state for test connection when no backend endpoint exists.
- **FR-007**: System MUST provide usage limit controls for Per Hour, Per Day, Per Month, Per Year, and Unlimited.
- **FR-008**: System MUST provide a USD budget input, soft limit percentage control, hard limit percentage control, and a current limit summary.
- **FR-009**: System MUST render usage dashboard cards for total spent, remaining budget, total requests, and total tokens.
- **FR-010**: System MUST render budget utilization with green state under 70 percent, yellow state from 70 percent through 90 percent, and red state above 90 percent.
- **FR-011**: System MUST provide a manual refresh control and MUST NOT poll for real-time usage updates.
- **FR-012**: System MUST render a usage log with Timestamp, Model, Agent, Prompt Tokens, Completion Tokens, Total Tokens, Cost, and Request ID.
- **FR-013**: System SHOULD provide sorting, filtering, or pagination for usage logs when feasible without introducing unrelated table abstractions.
- **FR-014**: System MUST provide graceful loading, error, empty, and mock states when backend usage or credential APIs are unavailable.
- **FR-015**: System MUST keep frontend application code under `src/web/src` and use the established shadcn/ui, Radix UI, TailwindCSS, and lucide icon conventions.
- **FR-016**: System MUST avoid hardcoded Supabase keys, API URLs, WebSocket URLs, browser-exposed secrets, and production auth token logging.
- **FR-017**: System MUST NOT create new backend Python APIs, database migrations, SQL files, live trading behavior, paper trading behavior, or order execution behavior.
- **FR-018**: System MUST update the UI layout documentation only for the AI / LLM Settings components, mock or real data status, and backend gaps.
- **FR-019**: System MUST include frontend tests for the tab, provider configuration, usage limits, dashboard, usage log, loading or empty state, and secret hygiene behaviors.
- **FR-020**: System MUST include a minimal runnable demo path through the feature quickstart or relevant design documentation.

### Key Entities *(include if feature involves data)*

- **LLM Provider Configuration**: Selected provider, masked credential status, selected model, temperature, and maximum token preference.
- **LLM Usage Limit**: Limit type, USD budget amount, soft threshold percentage, hard threshold percentage, and summary state.
- **LLM Usage Summary**: Total spent, remaining budget, total requests, total tokens, utilization percentage, and data source status.
- **LLM Usage Log Entry**: Timestamp, model, agent, prompt tokens, completion tokens, total tokens, cost, and request identifier.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can reach the AI / LLM tab from `/settings` and identify all four required component areas in under 10 seconds.
- **SC-002**: All required provider configuration controls, usage limit controls, usage dashboard cards, and usage log columns are covered by automated frontend tests.
- **SC-003**: The frontend production build completes successfully with the AI / LLM tab included.
- **SC-004**: The frontend test suite completes successfully with no new failing tests.
- **SC-005**: Browser verification at `/settings` confirms no rendering errors while exercising provider selection, model selection, sliders, manual refresh, mock or empty state, and usage log rendering.
- **SC-006**: No raw API key, auth token, API URL secret, or provider secret appears in source, rendered UI, test fixtures, docs, or console output introduced by this feature.
- **SC-007**: Documentation identifies whether each AI / LLM Settings area is backed by real API data, existing credential API behavior, mock data, or a known backend gap.

## Assumptions

- Existing authentication, Settings routing, shared API client, credential API helpers, and UI primitives remain available.
- Provider keys should use the existing credential API where the backend accepts the provider name as `exchange_name`; otherwise the UI reports the backend constraint gap and does not persist real secrets locally.
- `llm_token_logs` is the intended primary backend usage source, while `api_usage_logs` is legacy or fallback, but this feature does not add usage APIs.
- Mock usage data is acceptable for UI verification when backend APIs are unavailable, as long as it is explicit and not confused with real billing.
- The feature is frontend-only for implementation; no backend docs are changed except where a backend gap must be referenced from the feature documentation.
- Live trading remains out of scope and `LIVE_TRADING_ENABLED=false` remains unchanged.

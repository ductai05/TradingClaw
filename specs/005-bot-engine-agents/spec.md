# Feature Specification: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Feature Branch**: `005-bot-engine-agents`

**Created**: 2026-05-23

**Status**: Draft

**Input**: Phase 3A — Bot Engine Simulation (trailing stop + OCO alert logic), Monitor Agent API (runtime status + alerts), and Tutor Agent API (rule-based explanations). All in-memory, no real order execution, no LLM dependencies.

---

## User Scenarios & Testing

### User Story 1 — Bot Engine Trailing Stop Simulation (Priority: P1)

A developer creates a bot simulation with a trailing stop configuration, feeds it a sequence of mock ticks, and observes the engine tracking peak price and eventually triggering a trailing stop alert when price drops below the threshold. The simulation runs entirely in-memory with no real exchange orders or credentials.

**Why this priority**: The trailing stop is the core smart-order primitive. Without it, the OCO, monitor, and tutor features have nothing to observe or explain. This is the foundational simulation engine.

**Independent Test**: Create a simulation via `POST /api/v1/bots/simulations` with a trailing stop config. Send a rising sequence of ticks via `POST /api/v1/bots/simulations/{id}/ticks`. Verify peak price updates. Send a falling tick that crosses the threshold. Verify a trailing stop alert is emitted. Verify no duplicate alerts on subsequent ticks.

**Acceptance Scenarios**:

1. **Given** no simulations exist, **When** user POSTs a trailing stop simulation config, **Then** a new simulation is created with status `RUNNING` and a unique simulation ID is returned.
2. **Given** a running trailing stop simulation with entry price 50,000, **When** ticks arrive at 51,000, 52,000, 53,000, **Then** peak price updates to 53,000.
3. **Given** peak price is 53,000 and trailing distance is 2,000, **When** a tick arrives at 50,900 (≤ 53,000 − 2,000), **Then** a trailing stop alert is emitted with the trigger price.
4. **Given** a trailing stop alert has already been emitted, **When** additional ticks arrive, **Then** no duplicate alerts are emitted and the simulation status becomes `TRIGGERED`.
5. **Given** a running simulation, **When** user POSTs to the stop endpoint, **Then** simulation status becomes `STOPPED` and no further ticks are processed.

---

### User Story 2 — Bot Engine OCO Alert Simulation (Priority: P1)

A developer creates a bot simulation with an OCO (One-Cancels-Other) configuration specifying a take-profit price and a stop-loss price. Feeding ticks causes exactly one side to trigger, and the other side is automatically cancelled. No real orders are placed.

**Why this priority**: OCO is the second core smart-order primitive and shares the same simulation engine infrastructure as trailing stop. Together they cover the two primary alert patterns needed by the monitor and tutor.

**Independent Test**: Create an OCO simulation. Send ticks that hit the take-profit threshold. Verify a take-profit alert is emitted. Verify no stop-loss alert follows. Repeat with ticks hitting stop-loss instead.

**Acceptance Scenarios**:

1. **Given** an OCO simulation with take-profit at 55,000 and stop-loss at 48,000, **When** a tick arrives at 55,100, **Then** a take-profit alert is emitted and the simulation status becomes `TRIGGERED`.
2. **Given** an OCO simulation with take-profit at 55,000 and stop-loss at 48,000, **When** a tick arrives at 47,900, **Then** a stop-loss alert is emitted and the simulation status becomes `TRIGGERED`.
3. **Given** an OCO take-profit alert has been emitted, **When** subsequent ticks arrive below stop-loss, **Then** no stop-loss alert is emitted (one cancels the other).
4. **Given** an OCO simulation in `TRIGGERED` status, **When** more ticks are sent, **Then** they are ignored and no additional alerts are emitted.

---

### User Story 3 — Monitor Agent Runtime Status (Priority: P2)

A developer or frontend client queries the monitor agent API to get an overview of the bot engine's runtime status, recent alerts, and backend component health. This provides observability into the simulation system.

**Why this priority**: The monitor agent is the primary consumer of bot engine state. It provides the observability layer that makes the simulation useful for debugging and dashboards, but it depends on the bot engine being functional first.

**Independent Test**: Create a simulation, send ticks that trigger an alert, then call the monitor endpoints. Verify status includes active simulation count, verify alerts endpoint returns the triggered alert, verify health endpoint returns component status.

**Acceptance Scenarios**:

1. **Given** two simulations exist (one RUNNING, one TRIGGERED), **When** user calls `GET /api/v1/monitor/status`, **Then** the response includes counts by status (running: 1, triggered: 1) and a timestamp.
2. **Given** a trailing stop alert was emitted 30 seconds ago, **When** user calls `GET /api/v1/monitor/alerts`, **Then** the response includes the alert with type, simulation ID, trigger price, and timestamp.
3. **Given** the backend is running, **When** user calls `GET /api/v1/monitor/status`, **Then** the response includes a component health summary showing bot_engine, websocket_manager, market_data_service, and backend health status.

---

### User Story 4 — Tutor Agent Rule-Based Explanations (Priority: P2)

A developer or frontend client calls the tutor agent API with a topic or alert reference and receives a plain-language, rule-based explanation of how the feature works, why an alert was triggered, and what the limitations are. No LLM is used — all explanations are deterministic templates.

**Why this priority**: The tutor agent provides educational value and explainability. It depends on the bot engine domain models to describe but is independently testable as a rule-based template system.

**Independent Test**: Call `POST /api/v1/tutor/explain` with topic `trailing_stop`. Verify the response includes a plain-language explanation. Repeat with topic `oco`. Call with a current user's alert ID and verify the explanation references the alert's trigger conditions. Call with another user's alert ID and verify the response is 404/not found, not 403 and not any response that confirms the alert exists.

**Acceptance Scenarios**:

1. **Given** the tutor API is available, **When** user POSTs `{"topic": "trailing_stop"}`, **Then** the response includes a plain-language explanation of trailing stop mechanics: entry price tracking, peak price tracking, trailing distance, trigger condition, and alert behavior.
2. **Given** the tutor API is available, **When** user POSTs `{"topic": "oco"}`, **Then** the response includes a plain-language explanation of OCO mechanics: take-profit and stop-loss thresholds, one-cancels-other behavior, and alert semantics.
3. **Given** a trailing stop alert exists with ID `abc-123` and belongs to the authenticated user, **When** the same user POSTs `{"topic": "alert", "alert_id": "abc-123"}`, **Then** the response explains why this specific alert was triggered, including the peak price, trailing distance, trigger price, and the tick that caused the trigger.
4. **Given** the tutor API is available, **When** user POSTs `{"topic": "limitations"}`, **Then** the response explains that this is a simulation, no real orders are placed, in-memory state is not persisted across restarts, and this is for educational/testing purposes only.
5. **Given** an unknown topic is provided, **When** user POSTs `{"topic": "unknown_topic"}`, **Then** the response returns a 400 error with available topics listed.
6. **Given** user B has an alert with ID `def-456`, **When** user A POSTs `{"topic": "alert", "alert_id": "def-456"}`, **Then** the response is 404/not found and does not reveal whether the alert exists for another user.

---

### Edge Cases

- What happens when a tick is sent to a simulation that is already `TRIGGERED` or `STOPPED`? → Tick is ignored, no error, response indicates the simulation's terminal status.
- What happens when a tick price is negative or zero? → Rejected with 422 validation error.
- What happens when the trailing distance is larger than the entry price? → Rejected with 422 validation error; Phase 3A only supports trailing distances up to the entry price.
- What happens when take-profit equals stop-loss in an OCO? → Rejected with 422 validation error (thresholds must differ).
- What happens when the tutor is asked to explain an alert that doesn't exist? → 404 error with descriptive message.
- What happens when the tutor is asked to explain another user's alert? → 404/not found response with no existence leak.
- What happens when multiple simulations exist and the monitor is queried? → All simulations are aggregated in the status response.
- What happens on server restart? → All in-memory simulations are lost. This is by design for Phase 3A. The monitor status returns empty state after restart.

---

## Requirements

### Functional Requirements

#### Bot Engine Core

- **FR-001**: System MUST support creating a bot simulation with a unique ID, a simulation type (`trailing_stop` or `oco`), and type-specific configuration parameters.
- **FR-002**: System MUST support processing individual tick inputs (symbol, price, timestamp) against a running simulation and return the current simulation state after processing.
- **FR-003**: System MUST support stopping a running simulation, which transitions it to `STOPPED` status and prevents further tick processing.
- **FR-004**: System MUST store all simulation state (config, runtime, alerts) in memory with no database persistence requirement.
- **FR-005**: System MUST generate a unique alert when a simulation's trigger condition is met, including the alert type, trigger price, the tick that caused the trigger, and a timestamp.
- **FR-006**: System MUST prevent duplicate alerts — once a simulation has triggered, no additional alerts are emitted regardless of subsequent ticks.

#### Trailing Stop Logic

- **FR-007**: System MUST track the highest price observed since simulation creation as the `peak_price` for long-position trailing stops.
- **FR-008**: System MUST update `peak_price` on every tick where `tick.price > current_peak_price`.
- **FR-009**: System MUST trigger a trailing stop alert when `tick.price <= peak_price - trailing_distance`.
- **FR-010**: System MUST include `entry_price`, `peak_price`, `trailing_distance`, `trigger_price`, and the triggering tick in the alert payload.

#### OCO Logic

- **FR-011**: System MUST trigger a take-profit alert when `tick.price >= take_profit_price`.
- **FR-012**: System MUST trigger a stop-loss alert when `tick.price <= stop_loss_price`.
- **FR-013**: System MUST enforce one-cancels-other semantics — when one side triggers, the other side is permanently cancelled.
- **FR-014**: System MUST include `take_profit_price`, `stop_loss_price`, the triggered side, and the triggering tick in the alert payload.
- **FR-015**: System MUST reject OCO configurations where `take_profit_price <= stop_loss_price` with a validation error.

#### Monitor Agent API

- **FR-016**: System MUST expose a status endpoint returning: total simulation count, counts grouped by status (`RUNNING`, `TRIGGERED`, `STOPPED`), and a server timestamp.
- **FR-017**: System MUST expose an alerts endpoint returning recent alerts across the authenticated user's simulations, ordered by timestamp descending, with optional limit parameter (default 50).
- **FR-018**: System MUST include a component health summary in the status response, showing the health of bot_engine, websocket_manager (if available), market_data_service, and backend.

#### Tutor Agent API

- **FR-019**: System MUST expose an explain endpoint accepting a topic and optional context (e.g., alert_id) and returning a deterministic, plain-language explanation.
- **FR-020**: System MUST support the following topics: `trailing_stop`, `oco`, `alert`, `limitations`.
- **FR-021**: When topic is `alert` and an `alert_id` is provided, the explanation MUST look up the alert through an owner-scoped path using the current authenticated user and MUST reference only alerts owned by that user or by one of that user's simulations.
- **FR-022**: When topic is `alert` and the `alert_id` does not exist for the current authenticated user, the system MUST return a 404/not-found response. The system MUST NOT return 403 or otherwise reveal that the alert exists for another user.
- **FR-023**: When an unknown topic is provided, the system MUST return a 400 error listing the available topics.
- **FR-024**: All explanations MUST be generated from deterministic rule-based templates with no external LLM dependency.

#### API & Integration

- **FR-025**: All bot simulation endpoints MUST require Supabase JWT authentication via the existing `get_current_user` dependency.
- **FR-026**: Monitor status and alerts endpoints MUST require Supabase JWT authentication.
- **FR-027**: Tutor explain endpoint MUST require Supabase JWT authentication.
- **FR-028**: All new endpoints MUST be registered under the existing `API_PREFIX` (`/api/v1`).
- **FR-029**: All existing Phase 1–2 endpoints MUST continue functioning without modification.

### Non-Functional Requirements

- **NFR-001**: Bot engine tick processing MUST complete in under 1ms per tick for a single simulation (deterministic in-memory logic, no I/O) and MUST have a lightweight local timing test or smoke check.
- **NFR-002**: Monitor status endpoint MUST respond in under 100ms (in-memory aggregation only) and MUST have a lightweight local timing test or smoke check.
- **NFR-003**: Tutor explain endpoint MUST respond in under 100ms (template rendering only, no LLM call) and MUST have a lightweight local timing test or smoke check.
- **NFR-004**: All new code MUST achieve ≥80% line coverage from unit tests.
- **NFR-005**: All new endpoints MUST include OpenAPI documentation (FastAPI auto-generated).
- **NFR-006**: `LIVE_TRADING_ENABLED` MUST remain `false` by default and MUST NOT be checked or used by Phase 3A code (no order execution exists).

### Key Entities

- **Simulation**: A bot simulation instance with a unique ID, type (trailing_stop | oco), configuration, runtime state, status, list of alerts, and owning user_id.
- **SimulationConfig**: Type-specific configuration — for trailing_stop: entry_price, trailing_distance; for OCO: entry_price, take_profit_price, stop_loss_price.
- **SimulationStatus**: Lifecycle state enum — `RUNNING`, `TRIGGERED`, `STOPPED`.
- **TickInput**: A single price observation — symbol, price, timestamp.
- **Alert**: A triggered event — alert_id, simulation_id, alert_type (trailing_stop_triggered, take_profit_triggered, stop_loss_triggered), trigger_price, tick that caused the trigger, timestamp. Alert access is always resolved through the owning simulation/user scope.
- **TrailingStopState**: Runtime state for trailing stop — current peak_price, whether triggered.
- **OCOState**: Runtime state for OCO — which side triggered (if any), whether cancelled.
- **MonitorStatus**: Aggregated view — simulation counts by status, component health, timestamp.
- **TutorExplanation**: Response — topic, explanation text, referenced parameters (if alert-specific).

---

## Success Criteria

### Measurable Outcomes

- **SC-001**: A user can create, feed ticks to, and observe alerts from a trailing stop simulation entirely through the API, completing the full cycle in under 30 seconds of manual testing.
- **SC-002**: A user can create, feed ticks to, and observe alerts from an OCO simulation entirely through the API, completing the full cycle in under 30 seconds of manual testing.
- **SC-003**: A user can query the monitor status API and see accurate simulation counts and alert history within 1 second of an alert being triggered.
- **SC-004**: A user can request an explanation of any supported topic from the tutor API and receive a clear, complete, and accurate response instantly.
- **SC-005**: All Phase 1–2 tests continue to pass after Phase 3A implementation (zero regression).
- **SC-006**: Phase 3A unit tests achieve ≥80% line coverage on new code.
- **SC-007**: A developer can follow the demo guide and reproduce all Phase 3A features using only curl commands, including trailing stop, OCO, monitor status/alerts, tutor topic explanations, and tutor alert-specific explanations.

---

## Out of Scope (Explicit Exclusions)

> **⚠️ CRITICAL**: The following features are explicitly OUT OF SCOPE for Phase 3A. Any implementation attempt for these items must be rejected.

| Excluded Feature | Reason |
| --- | --- |
| Real order execution (placing buy/sell orders) | No exchange order APIs in Phase 3A |
| Live trading logic | `LIVE_TRADING_ENABLED` is not relevant to simulation |
| `IExchangeClient.get_balance()` | Deferred — requires credential decryption |
| `IExchangeClient.verify_permissions()` | Deferred — requires credential decryption |
| Credential decryption for exchange API calls | Deferred — Phase 3B or later |
| LLM provider integration (LangChain, LangGraph, Groq, etc.) | Deferred — Phase 3B or later |
| Database migrations or table creation | In-memory store only for Phase 3A |
| Persistent storage of simulations or alerts | All state is in-memory, lost on restart |
| WebSocket-driven automatic tick feeding | Phase 3A uses manual tick injection via REST |
| Frontend changes | Backend-only phase |
| BE-6.5 (whatever that endpoint represents) | Explicitly excluded by user |
| Smart order database tables (`smart_orders`, `smart_order_events`) | Deferred — uses in-memory store instead |
| Cross-user simulation visibility | Each user sees only their own simulations |
| Cross-user alert lookup or tutor explanation | Alert explanation must use owner-scoped lookup and return 404 for other users' alert IDs |
| Admin endpoints for simulation management | Deferred |

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| In-memory state lost on server restart | Simulations disappear | Document clearly in API responses and tutor explanations. This is by design for Phase 3A. |
| Bot engine scope creep into real order execution | Violates safety constraints | Hard gate: no `IExchangeClient` order methods, no credential decryption, no `LIVE_TRADING_ENABLED` checks |
| Tutor explanations become stale if logic changes | Incorrect educational content | Tutor templates reference the same constants/thresholds as the engine logic |
| Tutor alert lookup leaks another user's alert existence | Privacy/security violation | Alert explanations use owner-scoped lookup by current user; cross-user requests return 404/not found |
| Monitor aggregation performance with many simulations | Slow status endpoint | In-memory dict iteration is O(n); acceptable for Phase 3A volumes (<1000 simulations) |
| Confusion between simulation alerts and real trading alerts | User thinks alerts are real orders | Clear labeling: all alerts include `"mode": "simulation"` field |
| Tight coupling between bot engine and monitor/tutor | Hard to test independently | Bot engine is a pure service with no HTTP dependency; monitor and tutor depend on bot engine service, not routes |

---

## Assumptions

- Users have already completed Phase 1 onboarding (profile created, JWT available).
- The existing `get_current_user` JWT dependency works correctly for all new endpoints.
- In-memory storage is acceptable for Phase 3A — persistence is deferred to a later phase.
- Tick data is manually injected via REST for Phase 3A — automatic WebSocket-to-engine piping is deferred.
- All prices are represented as strings (matching the existing `Ticker` schema convention from Phase 2) to avoid floating-point precision issues.
- The `Decimal` type is used internally for price comparison logic to ensure precision.
- No new Python dependencies are needed — Phase 3A uses only FastAPI, Pydantic, and the standard library.
- The existing `conftest.py` test fixture patterns (fake repositories, test JWT, async client) will be extended for Phase 3A.

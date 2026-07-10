# Feature Specification: VNDirect Retirement and Bot Engine Completion

**Feature Branch**: `007-vndirect-retirement-bot-engine-completion`

**Created**: 2026-06-01

**Status**: Draft

**Input**: User description: "VNDirect Purge Scope: list files to delete and reject provider='vndirect' immediately with HTTP 400 or 422 instead of mock retired-provider responses. BE-05 Background Tick Streaming and Evaluation: Bot Engine runs asynchronously using FastAPI BackgroundTasks or a background loop and automatically listens to incoming tick data pushed via WebSocketManager for active symbols. BE-6.5 Real Sandboxed Order Execution: Bot Engine integrates with BinanceSandboxService and calls BinanceSandboxService.create_sandbox_order() when trailing stop or OCO price conditions are met. BE-07 LLM Token Usage Logging Middleware: create llm_token_logs table with id, user_id, model_name, prompt_tokens, completion_tokens, total_tokens, cost, timestamp, and add FastAPI middleware that captures LLM usage and logs calculated cost."

---

## User Scenarios & Testing

### User Story 1 - Purge VNDirect From Active Backend Behavior (Priority: P1)

A backend maintainer removes the active VNDirect connector surface so TradingClaw no longer exposes VNDirect as a usable provider. Any active endpoint that receives `provider="vndirect"` rejects the request immediately with a client validation error instead of returning a mock retired-provider payload.

**Why this priority**: VNDirect must be removed before background trading automation is expanded. Keeping a mock retired-provider success path makes integration tests ambiguous and can hide accidental dependencies on a provider that is no longer supported.

**Independent Test**: Delete the VNDirect connector files listed in this spec, then call each legacy route that accepts a provider path, query, or body value. Verify `provider="vndirect"` returns HTTP 400 Bad Request or HTTP 422 Unprocessable Entity before service dispatch, and verify no mock retired-provider response contract remains.

**Acceptance Scenarios**:

1. **Given** a request reaches `GET /api/v1/market-data/vndirect/ticker/VNM`, **When** the route validates the provider, **Then** the response is HTTP 400 or 422 and no market-data service or connector registry dispatch occurs.
2. **Given** a request reaches `GET /api/v1/market-data/vndirect/assets`, **When** the route validates the provider, **Then** the response is HTTP 400 or 422 and no mock retired-provider body is returned.
3. **Given** a request reaches `GET /api/v1/market-data/vndirect/ohlcv/VNM`, **When** the route validates the provider, **Then** the response is HTTP 400 or 422 rather than a `501`, retired-provider, or placeholder response.
4. **Given** a credential request uses `exchange_name="vndirect"` where active credential onboarding remains exposed, **When** the request is validated, **Then** the backend rejects the value and does not store new VNDirect credentials.
5. **Given** the test suite is run offline, **When** source and tests are scanned, **Then** no active backend import or test depends on `VNDirectClient`.

---

### User Story 2 - Evaluate Active Bot Simulations From Streaming Ticks (Priority: P1)

An authenticated user creates a trailing stop or OCO bot simulation and receives automatic evaluation from live tick messages already flowing through the backend WebSocket manager. The user no longer needs to manually inject ticks through REST to prove normal bot behavior.

**Why this priority**: Manual REST tick injection is a testing aid, not a usable trading workflow. The bot engine must consume the same streaming market data path that drives frontend market views.

**Independent Test**: Create active simulations for one or more symbols, publish normalized tick events through the WebSocket manager test harness, and verify the bot engine evaluates only matching active simulations without using the manual tick-injection endpoint.

**Acceptance Scenarios**:

1. **Given** a running trailing-stop simulation for `BTCUSDT`, **When** the WebSocket manager publishes a normalized `BTCUSDT` tick above the current peak, **Then** the simulation updates its peak price and stays `RUNNING`.
2. **Given** the same trailing-stop simulation, **When** a later WebSocket tick crosses the trailing-stop threshold, **Then** the simulation transitions to `TRIGGERED` exactly once.
3. **Given** an OCO simulation for `BTCUSDT`, **When** a WebSocket tick crosses either the take-profit or stop-loss condition, **Then** the triggered leg is recorded and the other leg is no longer eligible to trigger.
4. **Given** active simulations exist for `BTCUSDT` and `ETHUSDT`, **When** a tick is published for `BTCUSDT`, **Then** only `BTCUSDT` simulations are evaluated.
5. **Given** no active simulations exist for a symbol, **When** WebSocket ticks arrive for that symbol, **Then** the engine ignores them without creating alerts, orders, or errors.
6. **Given** User A and User B both have active simulations for the same symbol, **When** a tick is evaluated, **Then** each user can only observe their own simulation state, alerts, and order execution results.
7. **Given** a tick has a stale timestamp, negative price, zero price, missing price, or invalid decimal text, **When** the evaluator receives it, **Then** the tick is rejected before strategy evaluation and the background loop remains running.

---

### User Story 3 - Trigger Binance Testnet Orders From Bot Conditions (Priority: P1)

An authenticated user configures a bot simulation with a sandbox execution intent. When a trailing stop or OCO condition is met by streaming tick data, the bot engine marks the simulation as `TRIGGERED` and automatically creates a Spot Market or Spot Limit order through the Binance Testnet sandbox service.

**Why this priority**: BE-6.5 is the first transition from alert-only simulations to real sandbox order execution. It must prove the order handoff while preserving the strict no-live-trading boundary.

**Independent Test**: Use mocked streaming ticks and a mocked `BinanceSandboxService`. Verify the engine calls `BinanceSandboxService.create_sandbox_order()` with the authenticated user context, symbol, side, type, quantity, and idempotency key when the trigger condition is met.

**Acceptance Scenarios**:

1. **Given** a trailing-stop simulation has an execution intent for a Spot Market order, **When** a streaming tick crosses the trailing-stop threshold, **Then** the simulation transitions to `TRIGGERED` and the engine calls `create_sandbox_order()` once.
2. **Given** an OCO simulation has take-profit and stop-loss execution rules, **When** a streaming tick crosses the take-profit condition, **Then** the take-profit execution rule creates the configured sandbox Market or Limit order and the stop-loss leg is cancelled logically.
3. **Given** an OCO simulation has take-profit and stop-loss execution rules, **When** a streaming tick crosses the stop-loss condition, **Then** the stop-loss execution rule creates the configured sandbox Market or Limit order and the take-profit leg is cancelled logically.
4. **Given** Binance Testnet credentials are missing for the user, **When** a condition triggers, **Then** the simulation still records the trigger condition and records sandbox order execution as failed or blocked without attempting live execution.
5. **Given** the same triggering tick is replayed or processed twice, **When** idempotency is checked, **Then** only one sandbox order is created for that simulation trigger.
6. **Given** Binance Testnet order creation fails due to connection errors, provider outage, validation rejection, or insufficient virtual funds, **When** the simulation has already triggered, **Then** order execution is recorded as failed or blocked and no live order fallback is attempted.
7. **Given** `LIVE_TRADING_ENABLED=true` is accidentally configured, **When** a bot condition triggers, **Then** the feature still routes only through Binance Testnet sandbox execution and cannot call production exchange clients or internal live-order routes.

---

### User Story 4 - Log LLM Token Usage and Cost Automatically (Priority: P2)

An authenticated user invokes a feature that makes an outbound LLM provider call. The backend captures the provider usage metadata, calculates cost, and stores a normalized token usage record without logging raw prompts, completions, API keys, or provider secrets.

**Why this priority**: LLM usage must be measurable before any provider-backed agent behavior is enabled. Cost logging also creates an audit trail for quota governance and budget reporting.

**Independent Test**: Exercise a route or service that makes a fake LLM provider call returning usage stats. Verify one `llm_token_logs` record is written with the expected user, model name, prompt tokens, completion tokens, total tokens, cost, and timestamp.

**Acceptance Scenarios**:

1. **Given** an authenticated request makes one LLM provider call, **When** the provider response includes prompt and completion token usage, **Then** one `llm_token_logs` row is written for the authenticated user.
2. **Given** the provider response reports `prompt_tokens=100` and `completion_tokens=50`, **When** the backend logs usage, **Then** `total_tokens` is `150` and `cost` is calculated from configured model pricing.
3. **Given** the provider omits usage stats, **When** the response is processed, **Then** the backend records a structured usage-missing event and does not invent token counts.
4. **Given** database logging fails after a provider response is received, **When** the user-facing response is returned, **Then** the LLM result is not replaced by a logging error and the failure is captured in backend logs.
5. **Given** a developer inspects `llm_token_logs`, **When** rows are reviewed, **Then** no raw prompt text, completion text, API keys, signed payloads, or provider secrets are present.

---

### User Story 5 - Validate Backend Contracts With Docs, Tests, and Demo (Priority: P2)

A developer can understand, test, and demonstrate the VNDirect purge, streaming bot evaluation, sandbox order trigger, and LLM usage logging without relying on external live systems. Documentation and examples describe the safety boundaries and expected failure modes.

**Why this priority**: This feature changes multiple backend safety boundaries. It is not complete unless tests and documentation make those boundaries inspectable.

**Independent Test**: Run the focused test files for market-data provider rejection, WebSocket-driven bot evaluation, sandbox order triggering, LLM usage logging, OpenAPI schema checks, and migration tests. Then run the documented demo steps with mocks or Binance Testnet only.

**Acceptance Scenarios**:

1. **Given** implementation is complete, **When** backend tests run offline, **Then** VNDirect purge, streaming bot evaluation, sandbox order trigger, and LLM logging tests pass without real VNDirect, real Binance mainnet, or real LLM provider calls.
2. **Given** OpenAPI is generated, **When** a developer inspects route schemas, **Then** provider rejection, bot simulation, sandbox order, and LLM usage endpoints or errors are documented with stable response models.
3. **Given** backend docs are updated, **When** a developer reads the demo guide, **Then** they can reproduce the feature using local mocks and Binance Testnet only.

### Edge Cases

- What happens when `provider="vndirect"` appears in a path, query parameter, or body payload? The backend rejects the request with HTTP 400 or 422 before service dispatch and does not return a mock retired-provider response.
- What happens when historical database rows still contain `vndirect`? This feature adopts a clean-state active database policy: the migration must prune, archive, or mark inactive historical VNDirect records before replacing check constraints, and it must fail with a clear error if any active constrained table still contains `vndirect`.
- What happens when the WebSocket manager publishes malformed ticks? The engine rejects the tick for evaluation, logs a structured error, and keeps the background loop alive.
- What happens when a tick arrives before the background evaluator is ready? The system either buffers within a bounded queue or drops the tick with an observable warning; it must not crash startup.
- What happens when the background evaluator receives more ticks than it can process? The system applies a bounded queue and observable backpressure rather than unbounded memory growth.
- What happens when a simulation reaches `TRIGGERED` or `STOPPED`? Later ticks must not create additional alerts or orders.
- What happens when `BinanceSandboxService.create_sandbox_order()` fails due to missing credentials, provider outage, insufficient virtual funds, or validation? The simulation records the trigger and an order execution failure without any live fallback.
- What happens when `LIVE_TRADING_ENABLED=true` is accidentally set? This feature still uses Binance Testnet only and must not call live exchange order APIs.
- What happens when an LLM response has negative, missing, or inconsistent token counts? The backend rejects the usage record as invalid, logs a structured provider-usage error, and does not store fabricated totals.
- What happens when the LLM cost table is unavailable? The backend preserves the user-facing LLM response, logs the persistence failure, and exposes the failure to operational monitoring.

## Requirements

### Functional Requirements

#### VNDirect Purge Scope

- **FR-001**: System MUST delete the active VNDirect connector implementation file `src/apps/external/vndirect_client.py`.
- **FR-002**: System MUST delete the active VNDirect connector unit test file `src/apps/tests/external/test_vndirect_client.py`.
- **FR-003**: System MUST remove all active imports, registry registrations, dependency wiring, and test fixtures that instantiate or reference `VNDirectClient`.
- **FR-004**: System MUST reject active endpoint requests that carry `provider="vndirect"` in a path, query, or body field with HTTP 400 Bad Request or HTTP 422 Unprocessable Entity.
- **FR-005**: System MUST NOT return mock retired-provider success bodies, legacy migration payloads, or `501 Not Implemented` responses for active VNDirect provider requests after this feature.
- **FR-006**: System MUST reject new or updated exchange credential operations for `exchange_name="vndirect"` in active API validation.
- **FR-007**: System MUST include a forward-only database migration under `src/db` that prunes, archives, or marks inactive historical VNDirect records in active constrained tables before removing `vndirect` from allowed credential, provider, order, portfolio, asset, and balance values.
- **FR-008**: System MUST remove `VNDIRECT_BASE_URL` and active VNDirect examples from active environment examples, Bruno request collections, and active backend documentation unless a reference is explicitly labeled as legacy-only and not read by the application.
- **FR-009**: System MUST preserve historical documentation under `docs/backend-legacy` and historical specs unless a later explicit cleanup feature targets them.

#### BE-05 Background Tick Streaming and Evaluation

- **FR-010**: System MUST run a background bot evaluation process using an application-managed background loop, FastAPI startup/shutdown lifecycle, FastAPI `BackgroundTasks`, or an equivalent FastAPI-compatible background execution mechanism.
- **FR-011**: System MUST automatically receive normalized tick events published through `WebSocketManager` for every active simulation symbol.
- **FR-012**: System MUST evaluate active trailing-stop and OCO simulations from streaming ticks without requiring manual REST tick injection for normal operation.
- **FR-013**: System MAY keep the manual REST tick-injection endpoint for deterministic tests and demos, but streaming evaluation MUST be the primary runtime path.
- **FR-014**: System MUST register and unregister active symbols as simulations are created, triggered, stopped, or removed.
- **FR-015**: System MUST evaluate only simulations owned by the authenticated user who created them and MUST NOT leak simulation or order state across users.
- **FR-016**: System MUST evaluate ticks with decimal-safe price comparisons and reject zero, negative, missing, stale, or malformed prices before strategy evaluation.
- **FR-017**: System MUST prevent duplicate alerts and duplicate order triggers when the same tick is replayed, delivered twice, or processed concurrently.
- **FR-018**: System MUST expose observable health for the background evaluator, including running state, subscribed symbols, queue depth or equivalent backpressure signal, and last error.
- **FR-019**: System MUST stop the background evaluator cleanly during application shutdown without leaving pending order tasks running silently.

#### BE-6.5 Real Sandboxed Order Execution

- **FR-020**: System MUST integrate the bot engine with `BinanceSandboxService` for triggered sandbox order creation.
- **FR-021**: System MUST call `BinanceSandboxService.create_sandbox_order()` automatically when a trailing-stop or OCO condition is met and the simulation has an execution intent.
- **FR-022**: System MUST transition the simulation status to `TRIGGERED` when the price condition is met, regardless of whether sandbox order creation later succeeds or fails.
- **FR-023**: System MUST record sandbox order execution status separately from simulation trigger status, including at least pending, submitted, failed, and skipped or blocked states.
- **FR-024**: System MUST pass authenticated `user_id`, symbol, side, order type, quantity or quote quantity, limit price when applicable, and idempotency key to `create_sandbox_order()`.
- **FR-025**: System MUST support Spot Market and Spot Limit sandbox order intents only.
- **FR-026**: System MUST reject live, margin, futures, leverage, withdrawal, and non-Testnet order intents.
- **FR-027**: System MUST require Binance Testnet sandbox credentials or an explicitly documented sandbox account setup before attempting triggered order creation.
- **FR-028**: System MUST use deterministic idempotency keys derived from user, simulation, triggered leg, and trigger event so a replay cannot create duplicate sandbox orders.
- **FR-029**: System MUST store or expose the resulting sandbox order reference, status, submitted quantity, submitted price if applicable, trigger tick, and trigger timestamp in the simulation response.
- **FR-030**: System MUST never perform an internal HTTP call to its own `POST /api/v1/orders` endpoint to create a triggered order; the bot engine must use the service boundary directly.
- **FR-031**: System MUST preserve the `LIVE_TRADING_ENABLED=false` default and MUST NOT let `LIVE_TRADING_ENABLED=true` unlock live order execution for this feature.

#### BE-07 LLM Token Usage Logging Middleware

- **FR-032**: System MUST add a new database table named `llm_token_logs` through a forward-only migration under `src/db`.
- **FR-033**: The `llm_token_logs` table MUST include `id`, `user_id`, `model_name`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `cost`, and `timestamp`.
- **FR-034**: `llm_token_logs.id` MUST uniquely identify each logged LLM usage record.
- **FR-035**: `llm_token_logs.user_id` MUST identify the authenticated user when the provider call is user-scoped.
- **FR-036**: `llm_token_logs.model_name` MUST store the provider-reported or configured model identifier used for the request.
- **FR-037**: `prompt_tokens`, `completion_tokens`, and `total_tokens` MUST be non-negative integers, and `total_tokens` MUST equal `prompt_tokens + completion_tokens`.
- **FR-038**: `cost` MUST be a non-negative decimal value calculated from configured pricing for the logged model.
- **FR-039**: `timestamp` MUST record when the usage was logged in UTC.
- **FR-040**: System MUST add FastAPI middleware that binds request user context and coordinates LLM usage logging for outbound provider calls made during that request.
- **FR-041**: Because ordinary FastAPI HTTP middleware cannot observe arbitrary outbound client responses by itself, outbound LLM provider adapters MUST emit usage metadata to the middleware or a request-scoped logging collector.
- **FR-042**: The middleware or collector MUST read provider usage stats from the LLM response and write one `llm_token_logs` row per provider call with valid usage stats.
- **FR-043**: The middleware or collector MUST NOT log raw prompts, raw completions, API keys, signed payloads, JWTs, or provider secrets.
- **FR-044**: If usage stats are absent or invalid, system MUST log an operational usage-capture error and MUST NOT fabricate token counts or costs.
- **FR-045**: If database logging fails after the LLM provider response succeeds, system MUST preserve the user-facing response and log the persistence failure for operations review.

#### Backend Contracts, Documentation, Tests, and Demo

- **FR-046**: All backend implementation code for this feature MUST live under `src/apps`.
- **FR-047**: All database migration or SQL files for this feature MUST live under `src/db`.
- **FR-048**: System MUST NOT recreate the old `backend/app` structure or use `backend/migrations`.
- **FR-049**: System MUST NOT hardcode API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, LLM provider keys, Binance Testnet credentials, prompts, completions, signed payloads, or raw tokens in source, docs, Bruno collections, tests, or `.env.example`.
- **FR-050**: System MUST update FastAPI OpenAPI documentation and pytest OpenAPI assertions for changed provider validation, credential rejection, bot simulation responses, sandbox execution intent schemas, sandbox order trigger fields, and any exposed LLM usage routes or errors.
- **FR-051**: System MUST add unit tests for VNDirect provider rejection, dangling import removal, background tick evaluation, user isolation, invalid tick rejection, duplicate-trigger prevention, deterministic idempotency, sandbox order handoff, sandbox order failure handling, no-live-fallback boundaries, LLM usage logging, and secret redaction.
- **FR-052**: System MUST update backend documentation under `docs/backend` for provider retirement, connector retirement, WebSocket-driven bot evaluation, sandbox triggered execution, sandbox service boundaries, LLM token logging, environment variables, testing, and demos.
- **FR-053**: System MUST add or update a demo or minimal runnable example that shows streaming tick evaluation, triggered Binance Testnet order creation, and LLM usage logging with fake provider usage.

### VNDirect Deletion Scope

| Path | Required Action | Notes |
| --- | --- | --- |
| `src/apps/external/vndirect_client.py` | Delete | Active VNDirect external connector is removed from the backend application surface. |
| `src/apps/tests/external/test_vndirect_client.py` | Delete | Connector-specific unit tests are removed because the connector no longer exists. |

The following files are expected to be modified rather than deleted unless implementation review proves they are obsolete:

| Path | Required Update |
| --- | --- |
| `src/apps/main.py` | Remove VNDirect client registration and application wiring. |
| `src/apps/core/config.py` | Remove active `VNDIRECT_BASE_URL` settings or mark them legacy-only if retained for migration compatibility. |
| `src/apps/api/routes/market_data.py` | Reject `provider="vndirect"` with HTTP 400 or 422 before service dispatch. |
| `src/apps/services/market_data_service.py` | Remove VNDirect dispatch behavior and retired-provider mock response generation. |
| `src/apps/schemas/credentials.py` | Remove active VNDirect credential acceptance where exchange names are validated. |
| `src/apps/api/routes/credentials.py` | Reject new VNDirect credential operations. |
| `src/apps/tests/api/test_market_data_routes.py` | Replace retired-provider response assertions with immediate 400 or 422 rejection assertions. |
| `src/apps/tests/services/test_market_data_service.py` | Remove VNDirect dispatch expectations and add invalid-provider behavior checks if service-level validation remains. |
| `src/apps/tests/integration/test_real_api.py` | Remove or refactor VNDirect imports, real VNDirect connection assertions, and any default network-dependent VNDirect checks. |
| `.env.example` | Remove or clearly retire `VNDIRECT_BASE_URL`. |
| `bruno/TradingClaw API/**/*.bru` | Recursively remove or update legacy VNDirect and retired-provider request assertions from active Bruno collections. |
| `docs/backend/api/endpoints.md` | Update provider and credential route documentation for VNDirect rejection. |
| `docs/backend/services/connectors.md` | Remove active VNDirect connector documentation or mark it historical. |
| `docs/backend/deployment/environment-variables.md` | Remove active VNDirect environment variable guidance. |
| `docs/backend/testing/testing-strategy.md` | Remove VNDirect connector test references and add provider rejection tests. |
| `docs/backend/testing/demo-guide.md` | Replace VNDirect demo calls with rejection examples or remove them. |

### Data and Contract Entities

- **Retired Provider Rejection**: A validation outcome for any active request containing `provider="vndirect"` or `exchange_name="vndirect"`, expressed as HTTP 400 or 422 with a stable error code.
- **Streaming Tick Event**: A normalized market data message published by `WebSocketManager`, containing symbol, price, provider/source, and timestamp.
- **Background Bot Evaluator**: The asynchronous process that subscribes active symbols to streaming tick events and evaluates active bot simulations.
- **Bot Simulation**: A user-scoped trailing-stop or OCO simulation with lifecycle status such as `RUNNING`, `TRIGGERED`, or `STOPPED`.
- **Execution Intent**: The sandbox order instruction attached to a simulation, including symbol, side, Spot Market or Spot Limit type, quantity or quote quantity, optional limit price, and idempotency information.
- **Sandbox Triggered Order**: The Binance Testnet order request and result created through `BinanceSandboxService.create_sandbox_order()` after a simulation condition is met.
- **LLM Token Log**: A persisted usage record with id, user, model, prompt token count, completion token count, total token count, calculated cost, and timestamp.

### State Transitions

```text
Simulation lifecycle:

CREATE -> RUNNING
RUNNING -> TRIGGERED when a trailing-stop or OCO condition is met
RUNNING -> STOPPED when the user stops the simulation
TRIGGERED -> terminal for price evaluation
STOPPED -> terminal for price evaluation
```

```text
Sandbox order execution status:

NOT_REQUESTED -> PENDING -> SUBMITTED
NOT_REQUESTED -> BLOCKED
PENDING -> FAILED
SUBMITTED -> FINALIZED or provider-reported terminal status
```

The simulation trigger status and sandbox order execution status are separate. A simulation can be `TRIGGERED` while sandbox order execution is `FAILED` or `BLOCKED`.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of active API requests with `provider="vndirect"` or `exchange_name="vndirect"` return HTTP 400 or 422 in focused tests.
- **SC-002**: Source scans and import tests show zero active imports of `src/apps/external/vndirect_client.py` after the deletion, including integration tests and active test fixtures.
- **SC-003**: Streaming tick tests trigger trailing-stop and OCO simulations without calling the manual REST tick-injection endpoint.
- **SC-004**: Duplicate or replayed trigger ticks create no more than one alert and no more than one sandbox order per simulation trigger.
- **SC-005**: Triggered trailing-stop and OCO tests verify exactly one call to `BinanceSandboxService.create_sandbox_order()` with a deterministic idempotency key.
- **SC-006**: Sandbox order failure tests prove no live Binance, Binance mainnet, VNDirect, internal live-order route, or non-Testnet order path is attempted.
- **SC-007**: `llm_token_logs` migration tests verify the table includes all required fields and token totals cannot be negative or inconsistent.
- **SC-008**: LLM usage logging tests write one log row per provider response with valid usage stats and write no prompt, completion, API key, JWT, or exchange credential content.
- **SC-009**: Pytest OpenAPI checks confirm changed provider validation, credential rejection, sandbox execution intent schemas, and bot simulation response fields are documented with stable schemas.
- **SC-010**: Backend docs and demo instructions cover VNDirect rejection, streaming evaluation, sandbox triggered execution, and LLM usage logging before the feature is considered complete.
- **SC-011**: Background evaluator tests prove cross-user simulation isolation and reject stale timestamps, negative prices, zero prices, missing prices, and invalid decimal text without stopping the evaluator.
- **SC-012**: Static secret hygiene scans cover `src/apps`, `docs/backend`, all Bruno `.bru` files, and `.env.example` without finding raw credentials, provider tokens, signed payloads, prompts, or completions.

---

## Out of Scope

| Excluded Item | Reason |
| --- | --- |
| Binance mainnet order execution | This feature remains sandbox-only. |
| Any live trading unlock through `LIVE_TRADING_ENABLED` | Live behavior must remain disabled by default and unavailable to this feature. |
| VNDirect market data, credentials, or account flows | VNDirect is purged from active backend behavior. |
| Deleting historical specs or `docs/backend-legacy` content | Historical artifacts are not active implementation source. |
| New frontend UI for bot status or LLM usage | This feature is backend scope. |
| Full LLM provider orchestration | The requirement is token usage capture and persistence, not provider routing design. |
| Persisted smart-order portfolio accounting beyond triggered sandbox order references | The requested BE-6.5 scope is sandbox order handoff from bot conditions. |

---

## Assumptions

- The active feature directory is `specs/007-vndirect-retirement-bot-engine-completion`.
- The backend continues to use Supabase JWT authentication for user-owned simulations, sandbox orders, credentials, and LLM usage records.
- `WebSocketManager` is the canonical producer of normalized market tick events for bot evaluation.
- Streaming bot evaluation may use an application-managed background loop as the default, with FastAPI `BackgroundTasks` used only where appropriate for lifecycle or one-off task scheduling.
- Manual REST tick injection may remain for tests and demos, but it is not the primary runtime path for BE-05.
- Triggered sandbox order execution uses Binance Spot Testnet only through `BinanceSandboxService.create_sandbox_order()`.
- The simulation creation contract will include or be extended with an execution intent for side, order type, quantity, optional limit price, and idempotency.
- For default long-position behavior, a trailing-stop trigger creates a sell-side sandbox order unless the simulation explicitly configures another valid sandbox side.
- For OCO defaults, take-profit can use a configured Limit order and stop-loss can use a configured Market order, but both must still be explicit execution intents in the simulation contract.
- LLM provider adapters can expose usage metadata to request-scoped logging middleware or collector code.
- LLM model pricing is maintained in backend configuration or a local pricing registry and is available without embedding provider secrets.
- Unit tests must mock Binance Testnet, WebSocket tick publication, database writes where appropriate, and LLM provider responses. No default test may call VNDirect, Binance mainnet, or real LLM providers.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| VNDirect remains in a registry or schema after connector deletion | Runtime import errors or misleading provider support | Add import scans, route tests, and service wiring tests. |
| Replacing retired-provider responses with validation errors breaks clients silently | Frontend or external consumers may expect a mock body | Document the breaking behavior and assert stable 400 or 422 error bodies. |
| Background evaluator creates duplicate triggers under concurrent ticks | Duplicate alerts or duplicate sandbox orders | Use per-simulation terminal state checks and deterministic idempotency keys. |
| Sandbox order creation fails after simulation trigger | Users may confuse trigger success with order success | Track simulation status separately from sandbox order execution status. |
| FastAPI middleware is expected to intercept arbitrary outbound HTTP responses automatically | Usage logging may be incomplete | Require LLM provider adapters to emit usage metadata to the middleware or request-scoped collector. |
| Usage logging stores sensitive prompt or completion content | Privacy and secret leakage | Restrict `llm_token_logs` to token counts, model, cost, user, and timestamp only. |

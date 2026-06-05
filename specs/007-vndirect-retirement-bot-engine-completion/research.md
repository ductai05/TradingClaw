# Research: VNDirect Retirement and Bot Engine Completion

## R1: Forward-Only VNDirect Constraint Removal

**Decision**: Add `src/db/004_vndirect_purge_and_llm_token_logs.sql` as a forward-only migration. The migration first checks for existing `vndirect` rows and fails with a clear error if any remain. After cleanup, it replaces active check constraints to allow `binance` and `binance_testnet` only.

**Rationale**: Existing migrations allow `vndirect` across credential, market-data, smart-order, portfolio, order, asset, and balance tables. Removing the allowed value without checking data can fail unpredictably or silently rewrite history if an implementation tries to coerce rows. A preflight failure is safer and makes required data cleanup explicit.

**Alternatives considered**:

- Silently update `vndirect` rows to `binance`: rejected because it corrupts historical data.
- Leave constraints unchanged and reject only at API level: rejected because the database would still accept retired provider values.
- Edit old migrations: rejected by project migration policy.

## R2: LLM Usage Ledger Table

**Decision**: Create a dedicated `public.llm_token_logs` table even though `api_usage_logs` exists. The new table matches the spec exactly with `id`, `user_id`, `model_name`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `cost`, and `timestamp`.

**Rationale**: `api_usage_logs` has a broader legacy shape with provider, request id, agent type, metadata, and `estimated_cost`. The requested feature needs a focused ledger for token and cost logging. Keeping a separate table avoids overloading old semantics and keeps privacy constraints narrower.

**Alternatives considered**:

- Reuse `api_usage_logs`: rejected because it does not match the required attributes and may carry unrelated metadata.
- Store logs in application files: rejected because usage records are user-scoped data and must follow database security controls.

## R3: Background Tick Processing

**Decision**: Use an application-managed background worker with `asyncio.Queue`, started and stopped through FastAPI application lifespan. Keep FastAPI `BackgroundTasks` for request-scoped one-off work only if needed, not for continuous tick evaluation.

**Rationale**: Tick evaluation is continuous, symbol-based, and independent from a single HTTP request. `BackgroundTasks` run after request handling and are not suitable as the owner of a long-running queue processor. A lifespan-managed worker gives explicit startup, shutdown, health reporting, and test control.

**Alternatives considered**:

- Process ticks directly inside `WebSocketManager.broadcast()`: rejected because order creation latency could block client streaming.
- Spawn one task per tick: rejected because it increases duplicate-trigger risk and makes ordering harder.
- Require manual REST tick injection: rejected by the feature scope.

## R4: WebSocketManager Decoupling

**Decision**: Add a listener or event bus interface around `WebSocketManager` so backend consumers can receive normalized ticks without importing bot-specific code into WebSocket streaming.

**Rationale**: WebSocket streaming should remain a market-data transport. The Bot Engine should be a subscriber to normalized events, not a dependency of the WebSocket manager. This keeps frontend streaming and bot evaluation independently testable.

**Alternatives considered**:

- Import `SimulationStore` into `WebSocketManager`: rejected because it couples transport to trading logic.
- Poll REST ticker data from the bot evaluator: rejected because the requirement is to consume ticks pushed through the WebSocket path.

## R5: Sandbox Order Boundary

**Decision**: Add `BinanceSandboxService.create_sandbox_order()` as the canonical service method for triggered bot execution. The existing route-level order flow may delegate to it. The bot evaluator may call this service method directly but must not call the HTTP route or instantiate external clients.

**Rationale**: The sandbox service already owns credential access, Testnet client construction, symbol validation, balance checks, and idempotency. Keeping triggered execution behind the same boundary prevents duplicated credential handling and live-trading bypasses.

**Alternatives considered**:

- Have the bot evaluator call `POST /api/v1/orders`: rejected because internal HTTP calls blur auth, error, and idempotency boundaries.
- Let the bot evaluator instantiate `BinanceSandboxClient`: rejected because it would duplicate credential and URL guard logic.

## R6: LLM Usage Capture

**Decision**: Use FastAPI middleware to bind request context and a request-scoped collector, while LLM provider adapters emit usage metadata into the collector after receiving provider responses.

**Rationale**: Middleware can see inbound requests and outbound API responses, but it cannot inspect arbitrary outbound provider SDK responses on its own. The collector pattern gives middleware request context and lets provider adapters report usage explicitly.

**Alternatives considered**:

- Have middleware monkey-patch HTTP clients: rejected as brittle and provider-specific.
- Log usage only in provider adapters without middleware: rejected because user context and request correlation become inconsistent.

## R7: Secret and Sandbox Auditing

**Decision**: Keep dynamic Binance Testnet URL validation in settings, sandbox client construction, and post-construction SDK URL checks. Add tests and scans for forbidden hosts and secret-like values.

**Rationale**: URL safety can regress at config, service, or SDK levels. Multiple guards are justified because the outcome is an exchange order path. Secret scans are necessary because this feature touches exchange credentials and LLM provider concepts.

**Alternatives considered**:

- Trust environment defaults: rejected because deployments can override environment variables.
- Rely only on unit tests: rejected because docs, demos, and collections can leak placeholders that look like secrets.

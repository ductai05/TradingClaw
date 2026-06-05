# Implementation Plan: VNDirect Retirement and Bot Engine Completion

**Branch**: `007-vndirect-retirement-bot-engine-completion` | **Date**: 2026-06-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/007-vndirect-retirement-bot-engine-completion/spec.md`

## Summary

Complete the backend migration away from VNDirect and advance the Bot Engine from manual tick simulation to asynchronous Binance Testnet sandbox execution. The feature removes active VNDirect connector code, rejects `vndirect` provider and credential values at validation time, adds a forward SQL migration that prunes or archives active VNDirect rows before removing `vndirect` from active check constraints, adds the `llm_token_logs` ledger, introduces an asynchronous tick evaluation queue fed by `WebSocketManager`, and keeps all triggered order execution behind `BinanceSandboxService.create_sandbox_order()`.

This is not a live trading feature. `LIVE_TRADING_ENABLED=false` remains the default, and `LIVE_TRADING_ENABLED=true` must not unlock live order placement.

## Technical Context

**Language/Version**: Python 3.12+

**Primary Dependencies**: FastAPI, Pydantic v2, pytest, pytest-asyncio, httpx ASGI tests, Supabase PostgreSQL, existing `python-binance` sandbox wrapper, standard library `asyncio.Queue`

**Storage**: Supabase PostgreSQL for forward migration `src/db/004_vndirect_purge_and_llm_token_logs.sql`; in-memory `SimulationStore` remains the simulation state store unless a later feature persists simulations

**Testing**: pytest unit tests, FastAPI route tests, generated OpenAPI schema assertions, migration SQL tests, safety scans, fake WebSocket ticks, mocked Binance sandbox service, fake LLM provider responses

**Target Platform**: TradingClaw FastAPI backend running locally, in CI, or deployed API environments

**Project Type**: Backend service

**Performance Goals**:

- Background tick enqueue overhead under 10 ms per tick in unit tests.
- Evaluation loop processes a single queued tick and matching active simulations in under 100 ms with mocked sandbox order calls.
- API validation rejects `provider="vndirect"` before service dispatch in under 50 ms in ASGI route tests.
- LLM token logging adds no more than 50 ms to a request when the repository is mocked.

**Constraints**:

- Backend application code must remain under `src/apps`.
- Database SQL must remain under `src/db`.
- Unit tests must run offline without real VNDirect, Binance mainnet, Binance Testnet, Supabase cloud, or LLM provider calls.
- `provider="vndirect"` and `exchange_name="vndirect"` must be rejected with HTTP 400 or 422, not retired-provider mock responses.
- Sandbox order execution must call service code directly, not make internal HTTP calls.
- No raw API keys, secret keys, JWTs, Fernet keys, exchange credentials, provider request payloads, or signed exchange payloads may be logged or committed.

**Scale/Scope**:

- One backend process owns one in-memory `SimulationStore` and one background evaluator queue.
- Target queue capacity starts at 1000 ticks, configurable during implementation if needed.
- Active bot symbols are expected to be small in coursework and demo environments, typically under 50 active symbols.
- LLM token log volume is one row per outbound LLM provider response with valid usage stats.

**Trading Safety**: Sandbox only. Triggered execution creates Binance Spot Testnet orders through `BinanceSandboxService`. Live, margin, futures, leverage, withdrawal, and mainnet execution remain blocked regardless of `LIVE_TRADING_ENABLED`.

**Secret Handling**: Decrypted Binance Testnet credentials remain inside `BinanceSandboxService` and `CredentialService` boundaries only. Bot Engine stores execution intent values, never raw credentials. LLM logging stores usage counts and calculated cost only, never prompt text, completion text, provider keys, JWTs, or request payloads.

**FastAPI/OpenAPI Contract**:

- Update `POST /api/v1/bots/simulations` request model to accept optional sandbox execution intent.
- Update bot simulation responses with `order_execution` status and sandbox order reference fields.
- Update market-data route errors so `provider="vndirect"` returns a structured HTTP 400 or 422 error model.
- Update credential route validation so `exchange_name="vndirect"` returns a structured HTTP 400 or 422 error model.
- Add or document LLM usage behavior through middleware and repository contracts; expose summary endpoints only if existing route surfaces already require them.
- Add pytest assertions against `app.openapi()` proving legacy market-data and credential routes document provider rejection, and bot simulation routes document execution intent plus sandbox order execution response fields.
- Route tests must assert generated OpenAPI documents changed request models, response models, error responses, and authentication metadata.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | New evaluator, schemas, middleware, repositories, and tests are planned under `src/apps` |
| Database scripts under `src/db` | PASS | New forward SQL migration planned as `src/db/004_vndirect_purge_and_llm_token_logs.sql` |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Plan does not alter the default and sandbox execution ignores live unlocks |
| No raw secrets exposed | PASS | Explicit middleware, logging, docs, tests, and static scans planned |
| Unit tests planned | PASS | Provider rejection, queue, evaluator, sandbox order, migration, LLM logging, and safety tests planned |
| FastAPI OpenAPI docs planned | PASS | Bot, credentials, and market-data contract assertions planned |
| Backend docs update planned | PASS | Required updates under `docs/backend` listed below |
| Demo or minimal runnable example planned | PASS | Quickstart and demo guide updates planned |

## Architecture and Design

### Layered Shape

```text
WebSocketManager
  -> TickEventBus or listener hook
    -> BotTickEvaluator background loop
      -> SimulationStore
      -> pure bot_engine evaluation functions
      -> BinanceSandboxService.create_sandbox_order()
        -> CredentialService internal decrypt helper
        -> BinanceSandboxClient
          -> Binance Spot Testnet only

FastAPI request middleware
  -> request-scoped LLM usage collector
    -> LLM provider adapters emit usage metadata
      -> LLMTokenLogRepository
        -> public.llm_token_logs
```

### Background Tick Loop Design

Add a dedicated service such as `src/apps/services/bot_tick_evaluator.py` with this responsibility:

- Own an `asyncio.Queue[StreamingTickEvent]` with bounded max size.
- Start one worker task during FastAPI lifespan startup.
- Stop the worker task during FastAPI shutdown by cancelling the task and draining or discarding unprocessed ticks with an observable warning.
- Subscribe to tick events from `WebSocketManager`.
- Filter ticks by active symbols in `SimulationStore`.
- Filter candidate simulations by authenticated owner so a tick never exposes User A simulation state, alerts, or order execution results to User B.
- Reject stale timestamps, missing prices, zero prices, negative prices, and invalid decimal text before strategy evaluation.
- Process ticks sequentially per queue worker to avoid duplicate state transitions in the in-memory store.
- Use per-simulation idempotency and terminal-state checks before alert or order creation.

Queue structure:

```text
StreamingTickEvent
|-- symbol: str
|-- provider: str
|-- price: str
|-- timestamp: datetime
|-- raw: dict[str, object]
|-- source: "websocket" | "polling_fallback" | "manual_test"
```

Evaluator health structure:

```text
BotEvaluatorHealth
|-- running: bool
|-- subscribed_symbols: list[str]
|-- queue_size: int
|-- queue_capacity: int
|-- dropped_ticks: int
|-- last_tick_at: datetime | None
|-- last_error: str | None
```

Queue overflow rule:

- Do not allocate unbounded memory.
- If the queue is full, drop the newest tick, increment `dropped_ticks`, and log a sanitized warning with symbol and queue depth only.
- Dropped ticks must never create synthetic triggers.

### WebSocketManager Integration

Current `WebSocketManager.broadcast()` sends tick payloads only to connected WebSocket clients. Extend it with a decoupled listener mechanism rather than importing Bot Engine code into WebSocket code:

```text
WebSocketManager
|-- add_tick_listener(listener: Callable[[str, dict], Awaitable[None]])
|-- remove_tick_listener(listener)
|-- broadcast(symbol, data)
    |-- await listener(symbol, data) for backend listeners
    |-- send JSON to connected WebSocket clients
```

Implementation rules:

- Listener failures must be caught and logged without disconnecting frontend clients.
- Listener payloads must use normalized ticker data, not exchange raw frames.
- Active bot symbols must keep upstream streams alive even when there is no frontend WebSocket client. Implement this with symbol consumer reference tracking so bot subscriptions and client subscriptions both count as consumers.
- `BotTickEvaluator.register_symbol(symbol)` and `unregister_symbol(symbol)` should call WebSocket manager subscription methods that do not require a client socket.

### Bot Engine and Sandbox Execution Boundary

The Bot Engine owns strategy evaluation only. It must not own credentials, exchange clients, HTTP route calls, or live trading flags.

Boundary rules:

- `SimulationStore` stores user id, simulation config, execution intent, runtime state, alerts, and order execution status.
- The evaluator converts a trigger event into a strict `SandboxOrderRequest`.
- The evaluator calls `BinanceSandboxService.create_sandbox_order(user_id, request)`.
- If the service currently exposes `place_order()`, add `create_sandbox_order()` as the canonical service method and let route code delegate to it for consistency.
- The evaluator must never call `POST /api/v1/orders` internally.
- The evaluator must never instantiate `BinanceSandboxClient`.
- The evaluator must never import or instantiate production exchange clients such as `BinanceClient`.
- The evaluator must never decrypt credentials.
- The evaluator must never branch into live execution based on `LIVE_TRADING_ENABLED`.
- `BinanceSandboxService` remains the only component that touches decrypted Binance Testnet credentials and the Binance sandbox client.

Order execution status:

```text
NOT_REQUESTED -> PENDING -> SUBMITTED
NOT_REQUESTED -> BLOCKED
PENDING -> FAILED
SUBMITTED -> FINALIZED
```

Trigger idempotency:

```text
bot-{user_id}-{simulation_id}-{triggered_leg}-{alert_id}
```

Use a shorter deterministic hash form if Binance Testnet client order ID length requires it. Tests must prove replayed ticks reuse the same idempotency key and do not call the sandbox service twice.

### LLM Token Usage Logging Design

FastAPI middleware can bind request context but cannot automatically inspect arbitrary outbound HTTP responses from provider SDKs. The plan uses a request-scoped collector:

```text
LLMUsageLoggingMiddleware
|-- creates collector for request
|-- binds authenticated user id when available
|-- lets downstream route/service run
|-- flushes collected usage records after response generation

LLM provider adapter
|-- receives provider response
|-- extracts model and usage tokens
|-- calls collector.record_usage(...)
```

Repository boundary:

- `src/apps/repositories/llm_token_log_repository.py` writes `llm_token_logs`.
- `src/apps/services/llm_usage_service.py` validates totals and cost.
- `src/apps/middleware/llm_usage_logging.py` owns request-scope setup and flush behavior.
- Provider adapters may be future scope, but fake adapters and tests must prove the collector contract now.

Cost calculation:

- Use a local pricing registry under configuration or service constants.
- Do not fetch pricing over the network during request handling.
- If pricing is missing, record an operational warning and either store cost `0` with `details` in logs or reject the usage record, based on task decisions. The table itself only stores required fields from the spec.

## Database Migration Strategy

### New Migration File

Create `src/db/004_vndirect_purge_and_llm_token_logs.sql`.

The migration is forward-only and must not edit `001_backend_tables.sql`, `002_v1_schema.sql`, or `003_allow_binance_testnet_credentials.sql`.

### Clean-State Data Remediation

This feature adopts a clean-state active database policy. Existing VNDirect rows must not remain in active constrained tables when the new provider and exchange constraints are applied.

The migration must handle active VNDirect rows in this order:

1. Prune cache-like VNDirect rows that do not need retention for active behavior.
2. Archive or mark inactive VNDirect credential, order, portfolio, asset, and balance records where the current schema supports a non-active state or archival table.
3. Assert that no active constrained table still contains `vndirect`.
4. Replace the check constraints so only `binance` and `binance_testnet` remain allowed.

If the migration cannot safely prune, archive, or mark inactive a VNDirect row without losing required audit information, it must fail with a clear remediation error before changing constraints.

Preflight tables and columns:

| Table | Column | Expected Remediation Before Migration |
| --- | --- | --- |
| `public.exchange_credentials` | `exchange_name` | Mark inactive if supported, otherwise archive or delete VNDirect credentials before constraint replacement |
| `public.market_data_snapshots` | `provider` | Delete stale VNDirect cache rows or archive them outside active tables |
| `public.smart_orders` | `exchange` | Cancel, archive, or delete VNDirect smart orders before constraint replacement |
| `public.portfolio_balances` | `exchange` | Archive or delete VNDirect portfolio balances before constraint replacement |
| `public.portfolio_snapshots` | `exchange` | Archive or delete VNDirect portfolio snapshots before constraint replacement |
| `public.orders` | `exchange` | Archive, mark inactive if supported, or delete VNDirect orders before constraint replacement |
| `public.assets` | `exchange` | Remove or archive VNDirect assets from active assets |
| `public.balances` | `exchange` | Remove or archive VNDirect balances from active balances |

### Constraint Update Pattern

Use helper PL/pgSQL blocks that locate check constraints by table, column, and constraint definition, then add named replacement constraints.

Draft SQL shape:

```sql
-- src/db/004_vndirect_purge_and_llm_token_logs.sql
-- Forward-only migration. Cleans vndirect from active tables, removes
-- vndirect from active provider constraints, and adds LLM token usage logs.

create extension if not exists pgcrypto;

do $$
declare
  table_column record;
  row_count bigint;
begin
  -- Apply explicit prune, archive, or inactive-mark steps before this assertion.
  for table_column in
    select * from (values
      ('exchange_credentials', 'exchange_name'),
      ('market_data_snapshots', 'provider'),
      ('smart_orders', 'exchange'),
      ('portfolio_balances', 'exchange'),
      ('portfolio_snapshots', 'exchange'),
      ('orders', 'exchange'),
      ('assets', 'exchange'),
      ('balances', 'exchange')
    ) as t(table_name, column_name)
  loop
    execute format(
      'select count(*) from public.%I where %I = %L',
      table_column.table_name,
      table_column.column_name,
      'vndirect'
    ) into row_count;

    if row_count > 0 then
      raise exception
        'Cannot apply 004 migration: %.% still contains % active vndirect rows',
        table_column.table_name,
        table_column.column_name,
        row_count;
    end if;
  end loop;
end $$;
```

Replacement allowed values:

| Table | Column | New Allowed Values |
| --- | --- | --- |
| `exchange_credentials` | `exchange_name` | `binance`, `binance_testnet` |
| `market_data_snapshots` | `provider` | `binance`, `binance_testnet` |
| `smart_orders` | `exchange` | `binance`, `binance_testnet` |
| `portfolio_balances` | `exchange` | `binance`, `binance_testnet` |
| `portfolio_snapshots` | `exchange` | `binance`, `binance_testnet` |
| `orders` | `exchange` | `binance`, `binance_testnet` |
| `assets` | `exchange` | `binance`, `binance_testnet` |
| `balances` | `exchange` | `binance`, `binance_testnet` |

Do not use `not valid` constraints for this feature. The migration should clean or fail before constraint replacement, prove active data is clean, then enforce the new constraints immediately.

### `llm_token_logs` Table Draft

```sql
create table if not exists public.llm_token_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  model_name text not null,
  prompt_tokens integer not null check (prompt_tokens >= 0),
  completion_tokens integer not null check (completion_tokens >= 0),
  total_tokens integer not null check (
    total_tokens >= 0
    and total_tokens = prompt_tokens + completion_tokens
  ),
  cost numeric(18, 8) not null check (cost >= 0),
  timestamp timestamptz not null default now()
);

create index if not exists llm_token_logs_user_timestamp_idx
  on public.llm_token_logs (user_id, timestamp desc);

create index if not exists llm_token_logs_model_timestamp_idx
  on public.llm_token_logs (model_name, timestamp desc);

alter table public.llm_token_logs enable row level security;

drop policy if exists "Users can read their own llm token logs"
  on public.llm_token_logs;
create policy "Users can read their own llm token logs"
on public.llm_token_logs
for select
to authenticated
using ((select auth.uid()) = user_id);

revoke all on public.llm_token_logs from anon;
grant select on public.llm_token_logs to authenticated;
```

Backend writes use the Supabase service role through repository code and always filter or populate `user_id` from authenticated request context.

## Security and Safety Auditing

### Binance Sandbox URL Guard

Required checks:

- `Settings.validate_binance_testnet_url()` must validate the current `BINANCE_TESTNET_BASE_URL` value dynamically.
- `BinanceSandboxClient.__init__()` must validate the passed base URL every time a client is built.
- `BinanceSandboxClient._build_client()` must verify the resolved SDK `API_URL` origin after client construction.
- `BinanceSandboxService.create_sandbox_order()` must construct clients only through the guarded sandbox client or an injected test fake.
- Tests must reject `https://api.binance.com`, `https://stream.binance.com:9443`, `https://finfo-api.vndirect.com.vn`, empty URLs, non-HTTPS URLs, URLs with paths, and URLs with query strings.

### Sandbox Execution Boundary Audit

Required checks:

- `src/apps/services/bot_engine.py` and `src/apps/services/bot_tick_evaluator.py` must not import `BinanceClient`, `BinanceSandboxClient`, HTTP clients for internal order routing, or production exchange route modules.
- Bot-triggered sandbox execution must call `BinanceSandboxService.create_sandbox_order()` directly, not `POST /api/v1/orders`.
- Tests must prove replayed ticks reuse deterministic idempotency keys and do not create duplicate sandbox orders.
- Tests must prove missing credentials, provider connection failures, insufficient virtual funds, and validation failures record `BLOCKED` or `FAILED` order execution states without attempting live fallback.
- Tests must prove `LIVE_TRADING_ENABLED=true` does not change the sandbox-only execution path.

### Secret Hygiene

Audit targets:

- No raw API keys, secret keys, JWTs, Fernet keys, Supabase service role keys, Binance Testnet credentials, LLM provider keys, prompts, completions, or signed exchange payloads in source, logs, docs, demos, Bruno files, or tests.
- `SandboxCredential` must keep `repr=False` for secret fields.
- LLM logs must contain counts and cost only.
- Unit tests must use placeholder strings that cannot be mistaken for real credentials.

Static scan patterns for implementation validation:

```bash
rg -n "sk-|xoxb-|eyJ[a-zA-Z0-9_-]+\\.|SUPABASE_SERVICE_ROLE_KEY=.+|CREDENTIAL_ENCRYPTION_KEY=.+|secret_key\\s*=\\s*['\\\"][^<]" src/apps docs/backend bruno .env.example
rg -n "api.binance.com|stream.binance.com|finfo-api.vndirect.com.vn|VNDirectClient|vndirect_client" src/apps
rg -n "VNDirect|vndirect|provider_retired|retired provider" src/apps bruno .env.example docs/backend
```

The VNDirect scan is strict for active surfaces: `src/apps` runtime code, active routers, active schemas, active tests, active Bruno `.bru` requests, `.env.example`, and active `docs/backend` documentation must have zero matches after cleanup unless the match is inside an explicit negative unit test that proves rejection behavior. Any such negative-test exception must be documented by exact file path and assertion purpose in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`. Historical specs and `docs/backend-legacy` are outside these active-surface scans and are the only legacy documentation locations where historical VNDirect references may remain.

## Files to Modify, Add, and Delete

### Delete

| Path | Reason |
| --- | --- |
| `src/apps/external/vndirect_client.py` | Active VNDirect external connector is removed |
| `src/apps/tests/external/test_vndirect_client.py` | Connector-specific unit tests are obsolete |

### Add

| Path | Purpose |
| --- | --- |
| `src/db/004_vndirect_purge_and_llm_token_logs.sql` | Remove `vndirect` from active check constraints and create `llm_token_logs` |
| `src/apps/services/bot_tick_evaluator.py` | Background queue and simulation evaluation worker |
| `src/apps/schemas/llm_usage.py` | LLM usage event and log DTOs |
| `src/apps/repositories/llm_token_log_repository.py` | Database write boundary for `llm_token_logs` |
| `src/apps/services/llm_usage_service.py` | Usage validation and cost calculation |
| `src/apps/middleware/llm_usage_logging.py` | Request-scoped collector and flush behavior |
| `src/apps/tests/services/test_bot_tick_evaluator.py` | Queue, filtering, trigger, and idempotency tests |
| `src/apps/tests/services/test_llm_usage_logging.py` | Usage validation, cost, and repository tests |
| `src/apps/tests/db/test_vndirect_purge_migration.py` | Migration and constraint tests |
| `src/apps/tests/security/test_secret_hygiene.py` | Secret and forbidden provider scans |
| `src/apps/tests/api/test_openapi_provider_rejection.py` | Generated OpenAPI assertions for VNDirect provider and credential rejection |
| `src/apps/tests/api/test_bot_execution_openapi.py` | Generated OpenAPI assertions for execution intent and sandbox order response schemas |
| `src/apps/tests/integration/test_background_bot_evaluation.py` | Offline tick listener to evaluation integration tests |
| `src/apps/tests/integration/test_sandbox_order_triggers.py` | Offline trigger to sandbox service integration tests |
| `src/apps/tests/integration/test_llm_token_logging.py` | Offline LLM usage collector to repository integration tests |

### Modify

| Path | Change |
| --- | --- |
| `src/apps/main.py` | Wire evaluator startup/shutdown, remove VNDirect wiring, add middleware |
| `src/apps/core/config.py` | Remove active `VNDIRECT_BASE_URL`; keep Binance Testnet guards dynamic |
| `src/apps/api/routes/market_data.py` | Replace retired-provider responses for VNDirect with 400 or 422 validation errors |
| `src/apps/services/market_data_service.py` | Remove VNDirect-specific retired-provider behavior and rely on validation before dispatch |
| `src/apps/api/routes/credentials.py` | Remove `vndirect` from allowed active exchange names |
| `src/apps/schemas/credentials.py` | Remove `vndirect` from active credential schema examples and validation |
| `src/apps/tests/services/test_credentials.py` | Refactor existing VNDirect credential expectations into rejection assertions or remove stale VNDirect credential tests |
| `src/apps/schemas/bot_engine.py` | Add execution intent and order execution response fields |
| `src/apps/services/simulation_store.py` | Track active symbols, execution status, and per-trigger idempotency |
| `src/apps/services/bot_engine.py` | Keep pure strategy evaluation; do not add exchange client access |
| `src/apps/services/websocket_manager.py` | Add backend tick listener and bot symbol consumer support |
| `src/apps/services/binance_sandbox_service.py` | Add canonical `create_sandbox_order()` method and keep Testnet-only service boundary |
| `src/apps/api/routes/bots.py` | Return updated simulation contract and keep manual tick endpoint as test path |
| `src/apps/api/routes/monitor.py` | Include evaluator health in component status if monitor remains the health surface |
| `src/apps/tests/integration/test_real_api.py` | Remove or refactor VNDirect imports, real VNDirect API assertions, and default network-dependent VNDirect checks |
| `.env.example` | Remove active `VNDIRECT_BASE_URL`; keep safe placeholders only |
| `bruno/TradingClaw API/**/*.bru` | Recursively update or remove VNDirect and retired-provider legacy requests and assertions |
| `docs/backend/api/endpoints.md` | Update VNDirect rejection, bot simulation, and LLM logging contracts |
| `docs/backend/api/websocket.md` | Document backend tick listener and bot consumer behavior |
| `docs/backend/services/bot-engine.md` | Document streaming evaluation and sandbox order trigger |
| `docs/backend/services/binance-sandbox.md` | Document `create_sandbox_order()` boundary |
| `docs/backend/api/llm-providers.md` | Move token logging from future-only to active logging contract |
| `docs/backend/deployment/environment-variables.md` | Remove active VNDirect env guidance and document LLM cost config if added |
| `docs/backend/testing/testing-strategy.md` | Replace VNDirect connector tests with purge and LLM logging tests |
| `docs/backend/testing/demo-guide.md` | Add demos for VNDirect rejection, streaming trigger, and LLM token logging |

## Project Structure

### Documentation (this feature)

```text
specs/007-vndirect-retirement-bot-engine-completion/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- api-and-service-contracts.md
`-- tasks.md
```

### Source Code (repository root)

```text
src/apps/
|-- api/routes/
|   |-- bots.py
|   |-- credentials.py
|   |-- market_data.py
|   `-- monitor.py
|-- core/
|   `-- config.py
|-- middleware/
|   `-- llm_usage_logging.py
|-- repositories/
|   `-- llm_token_log_repository.py
|-- schemas/
|   |-- bot_engine.py
|   |-- binance_sandbox.py
|   |-- credentials.py
|   `-- llm_usage.py
|-- services/
|   |-- binance_sandbox_service.py
|   |-- bot_engine.py
|   |-- bot_tick_evaluator.py
|   |-- llm_usage_service.py
|   |-- market_data_service.py
|   |-- simulation_store.py
|   `-- websocket_manager.py
`-- tests/
    |-- api/
    |-- core/
    |-- db/
    |-- security/
    `-- services/

src/db/
`-- 004_vndirect_purge_and_llm_token_logs.sql

docs/backend/
|-- api/
|-- deployment/
|-- services/
`-- testing/
```

**Structure Decision**: Runtime code stays in existing `src/apps` layers. Database changes are a single forward-only SQL file under `src/db`. The new evaluator is a service, not an API route and not an exchange client. LLM usage logging is split into middleware, service, and repository boundaries so request context, validation, and persistence stay testable independently.

## Phase 0 Research

See [research.md](research.md).

Key resolved decisions:

- Use an application-managed background loop with `asyncio.Queue`, not one FastAPI `BackgroundTasks` item per tick.
- Extend `WebSocketManager` with backend tick listeners and bot symbol consumers rather than importing Bot Engine from WebSocket code.
- Add `create_sandbox_order()` as the canonical sandbox service method and keep route code and bot code behind the same service boundary.
- Use request-scoped LLM usage collector because FastAPI middleware alone cannot observe arbitrary outbound provider SDK responses.
- Add migration preflight checks for existing `vndirect` rows and fail closed rather than silently rewriting historical data.

## Phase 1 Design

See [data-model.md](data-model.md) and [contracts/api-and-service-contracts.md](contracts/api-and-service-contracts.md).

Design outputs include:

- Data entities for `StreamingTickEvent`, `BotEvaluatorHealth`, `ExecutionIntent`, `OrderExecutionState`, and `LLMTokenLog`.
- Contract changes for market-data provider rejection, credential exchange rejection, bot simulation execution intent, evaluator health, sandbox order service calls, and LLM usage logging.
- Quickstart validation steps in [quickstart.md](quickstart.md).

## Verification Plan

### Focused Automated Tests

```bash
python -m pytest src/apps/tests/api/test_market_data_routes.py -v
python -m pytest src/apps/tests/api/test_openapi_provider_rejection.py -v
python -m pytest src/apps/tests/api/test_bot_execution_openapi.py -v
python -m pytest src/apps/tests/services/test_market_data_service.py -v
python -m pytest src/apps/tests/services/test_credentials.py -v
python -m pytest src/apps/tests/services/test_bot_tick_evaluator.py -v
python -m pytest src/apps/tests/api/test_bot_routes.py -v
python -m pytest src/apps/tests/services/test_binance_sandbox_service.py -v
python -m pytest src/apps/tests/services/test_llm_usage_logging.py -v
python -m pytest src/apps/tests/db/test_vndirect_purge_migration.py -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

### Full Regression

```bash
python -m pytest src/apps/tests/ -v
```

### Required Assertions

- `src/apps/external/vndirect_client.py` and `src/apps/tests/external/test_vndirect_client.py` are deleted.
- No active `src/apps` code imports `VNDirectClient`.
- `src/apps/tests/integration/test_real_api.py` no longer imports `VNDirectClient` or calls VNDirect as part of default validation.
- VNDirect market-data paths return HTTP 400 or 422, not `provider_retired`.
- VNDirect credential operations return HTTP 400 or 422.
- Existing `src/apps/tests/services/test_credentials.py` no longer stores or expects successful VNDirect credentials.
- Active Bruno `.bru` files no longer assert `provider_retired` or demonstrate active VNDirect calls.
- Strict active-surface scans fail if `VNDirect`, `vndirect`, `vndirect_client`, `VNDirectClient`, `provider_retired`, or `retired provider` remain in active code, active routers, active schemas, active tests, active Bruno requests, `.env.example`, or active backend docs outside explicit negative unit tests.
- Migration prunes, archives, or marks inactive historical VNDirect rows, fails if active `vndirect` rows remain, and succeeds after cleanup.
- `llm_token_logs` exists with required fields and token total constraint.
- WebSocket tick listener enqueues normalized ticks for active bot symbols.
- Background evaluator rejects stale timestamps, missing prices, zero prices, negative prices, and invalid decimal values without stopping the worker.
- User A cannot observe or mutate User B simulation state, alerts, or order execution results through streaming evaluation.
- Queue overflow is bounded and observable.
- Triggered trailing stop and OCO simulations call `BinanceSandboxService.create_sandbox_order()` exactly once.
- Replayed trigger ticks reuse deterministic idempotency keys and do not create duplicate sandbox orders.
- Missing credentials and sandbox provider failures record `BLOCKED` or `FAILED` execution status without changing the simulation trigger status.
- Sandbox order failures do not change into live order attempts.
- Bot execution code does not import production exchange clients, instantiate sandbox clients directly, or call internal `/api/v1/orders` routes.
- Non-Testnet Binance URLs are rejected dynamically.
- LLM token logging stores model, token counts, cost, and timestamp only.
- No raw secrets or tokens appear in source, docs, demos, tests, logs, or collections.

### Manual Demo

1. Start backend locally with `LIVE_TRADING_ENABLED=false` and `BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision`.
2. Verify `GET /api/v1/market-data/vndirect/ticker/VNM` returns HTTP 400 or 422.
3. Create a bot simulation with sandbox execution intent.
4. Publish fake WebSocket ticks through the test harness or local demo helper until the condition triggers.
5. Verify simulation status is `TRIGGERED` and order execution status references a Binance Testnet sandbox order or a structured sandbox failure.
6. Exercise fake LLM provider usage and verify a row in `llm_token_logs` with no prompt or completion text.

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | Design keeps runtime modules under `src/apps` |
| Database scripts under `src/db` | PASS | Migration path is `src/db/004_vndirect_purge_and_llm_token_logs.sql` |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Sandbox order execution remains Testnet-only |
| No raw secrets exposed | PASS | Secret hygiene tests and logging boundaries planned |
| Unit tests planned | PASS | Focused tests listed for all behavior changes |
| FastAPI OpenAPI docs planned | PASS | Route contract assertions planned |
| Backend docs update planned | PASS | Docs under `docs/backend` listed for update |
| Demo or minimal runnable example planned | PASS | Quickstart and demo-guide updates planned |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |

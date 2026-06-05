# Tasks: VNDirect Retirement and Bot Engine Completion

**Input**: Design documents from `specs/007-vndirect-retirement-bot-engine-completion/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-and-service-contracts.md`, `quickstart.md`
**Tests**: Required by project instructions. Test tasks are listed before implementation tasks where practical.
**Organization**: Tasks follow the requested Phase 0 through Phase 4 structure and carry Speckit user story labels where they implement a specific story.

## Phase 0: Database Migrations

**Purpose**: Apply the clean-state database policy by removing active VNDirect rows before tightening constraints and creating durable LLM token usage storage.

- [X] T001 [P] Add migration regression tests for removing `vndirect` from `exchange_credentials.exchange_name` in `src/apps/tests/db/test_provider_purge_migration.py`
- [X] T002 [P] Add migration regression tests for removing `vndirect` from `market_data_snapshots.provider` in `src/apps/tests/db/test_provider_purge_migration.py`
- [X] T003 [P] Add migration regression tests for removing `vndirect` from order, asset, balance, and portfolio exchange constraints in `src/apps/tests/db/test_provider_purge_migration.py`
- [X] T004 [P] Add migration regression tests for pruning, archiving, or marking inactive historical VNDirect rows before constraint replacement in `src/apps/tests/db/test_provider_purge_migration.py`
- [X] T005 [P] Add migration regression tests for the `llm_token_logs` table columns and constraints in `src/apps/tests/db/test_provider_purge_migration.py`
- [X] T006 Create forward migration `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T007 Add clean-state remediation for `exchange_credentials` and `market_data_snapshots` VNDirect rows in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T008 Add clean-state remediation for `smart_orders`, `orders`, `portfolio_balances`, `portfolio_snapshots`, `assets`, and `balances` VNDirect rows in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T009 Add post-remediation assertions that no active constrained table still contains `vndirect` in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T010 Update `exchange_credentials` and `market_data_snapshots` check constraints to exclude `vndirect` in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T011 Update `smart_orders`, `orders`, `assets`, and `balances` exchange check constraints to exclude `vndirect` in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T012 Update `portfolio_balances` and `portfolio_snapshots` exchange check constraints to exclude `vndirect` in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T013 Create `llm_token_logs` schema with `id`, `user_id`, `model_name`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `cost`, and `timestamp` in `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- [X] T014 Document clean-state migration order, VNDirect historical row remediation, and rollback limitations in `docs/backend/deployment/environment-variables.md`

## Phase 1: VNDirect Clean Up [US1]

**Goal**: Fully retire VNDirect code paths so active APIs reject `provider=vndirect` immediately with HTTP 400 or 422 and no mock retired-provider responses remain.

**Independent Test**: Calling any legacy or active endpoint with `provider=vndirect` returns HTTP 400 or 422, generated OpenAPI documents the rejection, and source scans find no active VNDirect adapter imports.

### Tests for User Story 1

- [X] T015 [P] [US1] Add route tests for `provider=vndirect` rejection in market data endpoints in `src/apps/tests/api/test_market_data_routes.py`
- [X] T016 [P] [US1] Add route tests for `exchange_name=vndirect` credential rejection in `src/apps/tests/api/test_credentials_routes.py`
- [X] T017 [P] [US1] Add generated OpenAPI assertions for legacy market data and credential rejection schemas in `src/apps/tests/api/test_openapi_provider_rejection.py`
- [X] T018 [P] [US1] Add service tests that `MarketDataService` never returns retired provider mock payloads in `src/apps/tests/services/test_market_data_service.py`
- [X] T019 [P] [US1] Add service tests that credential validation rejects `vndirect` before persistence in `src/apps/tests/services/test_credential_service.py`
- [X] T020 [P] [US1] Add legacy route tests for immediate 400 or 422 `vndirect` rejection in `src/apps/tests/api/test_legacy_provider_rejection.py`
- [X] T021 [P] [US1] Add search-based regression test that active backend code no longer imports `vndirect_client` in `src/apps/tests/test_no_vndirect_imports.py`
- [X] T022 [P] [US1] Add regression coverage for removing or refactoring VNDirect imports and assertions in `src/apps/tests/integration/test_real_api.py`

### Implementation for User Story 1

- [X] T023 [US1] Delete the VNDirect adapter file `src/apps/external/vndirect_client.py`
- [X] T024 [US1] Delete the VNDirect adapter test file `src/apps/tests/external/test_vndirect_client.py`
- [X] T025 [US1] Remove `vndirect` parsing and retired-provider mock responses from `src/apps/services/market_data_service.py`
- [X] T026 [US1] Enforce immediate `vndirect` provider rejection in `src/apps/api/routes/market_data.py`
- [X] T027 [US1] Remove `vndirect` exchange parsing from `src/apps/services/credential_service.py`
- [X] T028 [US1] Remove `vndirect` from credential schema validation and examples in `src/apps/schemas/credentials.py`
- [X] T029 [US1] Enforce immediate `vndirect` exchange rejection in `src/apps/api/routes/credentials.py`
- [X] T030 [US1] Remove `vndirect` from backend configuration enums and defaults in `src/apps/core/config.py`
- [X] T031 [US1] Remove `vndirect` from environment examples in `.env.example`
- [X] T032 [US1] Remove `vndirect` from Bruno local environment examples in `bruno/TradingClaw API/environments/local.bru`
- [X] T033 [US1] Recursively update or remove legacy VNDirect and `provider_retired` assertions from active Bruno requests in `bruno/TradingClaw API/**/*.bru`
- [X] T034 [US1] Remove or refactor VNDirect real API imports and assertions in `src/apps/tests/integration/test_real_api.py`
- [X] T035 [US1] Refactor stale VNDirect credential expectations into rejection assertions or remove them from `src/apps/tests/services/test_credentials.py`
- [X] T036 [US1] Update provider retirement behavior documentation in `docs/backend/api/endpoints.md`
- [X] T037 [US1] Remove active VNDirect connector documentation or mark it historical in `docs/backend/services/connectors.md`
- [X] T038 [US1] Remove active VNDirect environment variable guidance in `docs/backend/deployment/environment-variables.md`
- [X] T039 [US1] Replace VNDirect connector test references with provider rejection tests in `docs/backend/testing/testing-strategy.md`
- [X] T040 [US1] Replace VNDirect demo calls with rejection examples in `docs/backend/testing/demo-guide.md`
- [X] T041 [US1] Update backend architecture documentation to identify Binance sandbox as the only active exchange execution path in `docs/backend/architecture/overview.md`

## Phase 2: Background Evaluation and Sandbox Execution [US2] [US3]

**Goal**: Evaluate active bot simulations from WebSocket tick data without REST tick injection and delegate all sandbox order placement through `BinanceSandboxService`.

**Independent Test**: A simulated WebSocket tick for an active symbol updates only that user's bot evaluation state, invalid ticks are rejected safely, and a matched trailing stop or OCO condition produces a sandbox order request through the service layer.

### Tests for User Story 2: Background Tick Streaming

- [X] T042 [P] [US2] Add queue subscription tests for `WebSocketManager` active symbol ticks in `src/apps/tests/services/test_websocket_manager.py`
- [X] T043 [P] [US2] Add background listener lifecycle tests in `src/apps/tests/services/test_bot_tick_evaluator.py`
- [X] T044 [P] [US2] Add tick-to-evaluation tests for active simulations in `src/apps/tests/services/test_bot_tick_evaluator.py`
- [X] T045 [P] [US2] Add inactive-symbol ignore tests in `src/apps/tests/services/test_bot_tick_evaluator.py`
- [X] T046 [P] [US2] Add user isolation tests proving User A cannot observe or mutate User B simulations, alerts, or order execution results in `src/apps/tests/services/test_bot_tick_evaluator.py`
- [X] T047 [P] [US2] Add invalid tick tests for stale timestamps, negative prices, zero prices, missing prices, and invalid decimal text in `src/apps/tests/services/test_bot_tick_evaluator.py`
- [X] T048 [P] [US2] Add FastAPI startup and shutdown registration tests in `src/apps/tests/api/test_app_lifecycle.py`

### Implementation for User Story 2: Background Tick Streaming

- [X] T049 [US2] Add bot tick queue and listener service in `src/apps/services/bot_tick_evaluator.py`
- [X] T050 [US2] Add tick subscription registration and fan-out hooks to `src/apps/services/websocket_manager.py`
- [X] T051 [US2] Connect `WebSocketManager` tick events to `BotTickEvaluator` without REST tick injection in `src/apps/services/websocket_manager.py`
- [X] T052 [US2] Add user-scoped active symbol lookup and evaluation dispatch helpers in `src/apps/services/bot_engine.py`
- [X] T053 [US2] Add decimal-safe tick validation for stale, missing, zero, negative, and malformed prices in `src/apps/services/bot_tick_evaluator.py`
- [X] T054 [US2] Persist evaluation updates through existing simulation state boundaries in `src/apps/services/simulation_store.py`
- [X] T055 [US2] Register background listener startup and shutdown in `src/apps/main.py`
- [X] T056 [US2] Update bot status response schemas for background evaluation metadata in `src/apps/schemas/bot_engine.py`
- [X] T057 [US2] Update bot monitoring routes to expose background evaluation state in `src/apps/api/routes/monitor.py`
- [X] T058 [US2] Document backend tick listener and bot consumer behavior in `docs/backend/api/websocket.md`
- [X] T059 [US2] Document streaming evaluation, user isolation, invalid tick rejection, and queue behavior in `docs/backend/services/bot-engine.md`

### Tests for User Story 3: Sandboxed Order Execution

- [X] T060 [P] [US3] Add tests that trailing stop trigger transitions simulation status to `TRIGGERED` in `src/apps/tests/services/test_bot_engine.py`
- [X] T061 [P] [US3] Add tests that OCO trigger transitions simulation status to `TRIGGERED` in `src/apps/tests/services/test_bot_engine.py`
- [X] T062 [P] [US3] Add tests that triggered market orders call `BinanceSandboxService.create_sandbox_order()` in `src/apps/tests/services/test_bot_engine.py`
- [X] T063 [P] [US3] Add tests that triggered limit orders call `BinanceSandboxService.create_sandbox_order()` in `src/apps/tests/services/test_bot_engine.py`
- [X] T064 [P] [US3] Add replayed tick tests proving duplicate triggers do not create duplicate alerts or sandbox orders in `src/apps/tests/services/test_bot_engine.py`
- [X] T065 [P] [US3] Add deterministic idempotency key replay tests in `src/apps/tests/services/test_bot_engine.py`
- [X] T066 [P] [US3] Add missing Binance Testnet credential tests that record `BLOCKED` order execution without live fallback in `src/apps/tests/services/test_bot_engine.py`
- [X] T067 [P] [US3] Add sandbox provider connection failure tests that record `FAILED` order execution without live fallback in `src/apps/tests/services/test_bot_engine.py`
- [X] T068 [P] [US3] Add strict no-live-fallback tests for `LIVE_TRADING_ENABLED=true` in `src/apps/tests/services/test_bot_engine.py`
- [X] T069 [P] [US3] Add static boundary tests proving bot execution code does not import production clients, instantiate sandbox clients, or call internal `/api/v1/orders` routes in `src/apps/tests/security/test_secret_hygiene.py`
- [X] T070 [P] [US3] Add sandbox base URL safety tests for rejecting non-testnet URLs in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T071 [P] [US3] Add secret hygiene tests that sandbox credentials are not logged or written in `src/apps/tests/security/test_secret_hygiene.py`
- [X] T072 [P] [US3] Add generated OpenAPI assertions for execution intent and sandbox order response schemas in `src/apps/tests/api/test_bot_execution_openapi.py`

### Implementation for User Story 3: Sandboxed Order Execution

- [X] T073 [US3] Add canonical `create_sandbox_order()` method and request normalization in `src/apps/services/binance_sandbox_service.py`
- [X] T074 [US3] Enforce dynamic `BINANCE_TESTNET_BASE_URL` validation before every sandbox order request in `src/apps/services/binance_sandbox_service.py`
- [X] T075 [US3] Add sandbox order gateway boundary in `src/apps/services/bot_engine.py`
- [X] T076 [US3] Transition trailing stop simulations to `TRIGGERED` before sandbox order delegation in `src/apps/services/bot_engine.py`
- [X] T077 [US3] Transition OCO simulations to `TRIGGERED` before sandbox order delegation in `src/apps/services/bot_engine.py`
- [X] T078 [US3] Persist deterministic idempotency keys and prevent repeated trigger execution in `src/apps/services/simulation_store.py`
- [X] T079 [US3] Record `BLOCKED` and `FAILED` sandbox order execution states separately from simulation trigger status in `src/apps/services/simulation_store.py`
- [X] T080 [US3] Store sandbox order references, submitted quantity, submitted price, trigger tick, and trigger timestamps in `src/apps/services/simulation_store.py`
- [X] T081 [US3] Update bot route responses for triggered sandbox order results in `src/apps/api/routes/bots.py`
- [X] T082 [US3] Document sandbox-only order execution and no-live-trading safeguards in `docs/backend/services/auth-iam.md`
- [X] T083 [US3] Document `create_sandbox_order()` service boundary and Testnet-only guards in `docs/backend/services/binance-sandbox.md`
- [X] T084 [US3] Add a minimal sandbox trigger demo flow to `docs/backend/testing/demo-guide.md`

## Phase 3: LLM Token Middleware [US4]

**Goal**: Log provider-returned token usage and calculated cost without persisting prompts, completions, raw credentials, or provider secrets.

**Independent Test**: A mocked outbound LLM response with usage metadata creates one database row with token counts, model name, calculated cost, user id when available, and no request or response text.

### Tests for User Story 4

- [X] T085 [P] [US4] Add cost calculation unit tests for configured model rates in `src/apps/tests/services/test_llm_usage_logging.py`
- [X] T086 [P] [US4] Add provider usage payload parsing tests for OpenAI-style response JSON in `src/apps/tests/services/test_llm_usage_logging.py`
- [X] T087 [P] [US4] Add missing-usage no-op tests in `src/apps/tests/services/test_llm_usage_logging.py`
- [X] T088 [P] [US4] Add middleware database write tests in `src/apps/tests/services/test_llm_usage_logging.py`
- [X] T089 [P] [US4] Add secret and prompt redaction tests for LLM logging in `src/apps/tests/security/test_secret_hygiene.py`

### Implementation for User Story 4

- [X] T090 [US4] Add LLM usage schemas in `src/apps/schemas/llm_usage.py`
- [X] T091 [US4] Add token log repository insert operations in `src/apps/repositories/llm_token_log_repository.py`
- [X] T092 [US4] Add model pricing and token cost calculation service in `src/apps/services/llm_usage_service.py`
- [X] T093 [US4] Add outbound LLM usage logging middleware in `src/apps/middleware/llm_usage_logging.py`
- [X] T094 [US4] Register LLM usage logging middleware in `src/apps/main.py`
- [X] T095 [US4] Add configurable token pricing and middleware enablement settings in `src/apps/core/config.py`
- [X] T096 [US4] Document LLM token logging fields and privacy constraints in `docs/backend/architecture/overview.md`
- [X] T097 [US4] Document LLM token logging environment variables in `docs/backend/deployment/environment-variables.md`
- [X] T098 [US4] Document LLM provider usage collector contracts and token logging behavior in `docs/backend/api/llm-providers.md`

## Phase 4: Testing and Verification [US5]

**Goal**: Prove the feature can be run offline, preserves existing behavior outside the retired provider path, and avoids credential leakage.

**Independent Test**: Offline test suite passes, direct searches find no active VNDirect adapter usage, OpenAPI assertions pass, sandbox boundary scans pass, and docs contain the runnable validation path.

### Tests and Verification

- [X] T099 [P] [US5] Add offline integration tests covering tick listener to bot evaluation in `src/apps/tests/integration/test_background_bot_evaluation.py`
- [X] T100 [P] [US5] Add offline integration tests covering trigger to sandbox order delegation in `src/apps/tests/integration/test_sandbox_order_triggers.py`
- [X] T101 [P] [US5] Add offline integration tests covering LLM usage middleware database writes in `src/apps/tests/integration/test_llm_token_logging.py`
- [X] T102 [P] [US5] Add regression tests for Binance REST client behavior after VNDirect removal in `src/apps/tests/external/test_binance_client.py`
- [X] T103 [P] [US5] Add regression tests for Binance WebSocket behavior after background listener wiring in `src/apps/tests/external/test_binance_ws.py`
- [X] T104 [P] [US5] Add regression tests for Binance sandbox client behavior after `create_sandbox_order()` adoption in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T105 [US5] Run `python -m pytest src/apps/tests/db/test_provider_purge_migration.py -v` and record the result in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T106 [US5] Run `python -m pytest src/apps/tests/services/test_bot_tick_evaluator.py src/apps/tests/services/test_bot_engine.py -v` and record the result in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T107 [US5] Run `python -m pytest src/apps/tests/services/test_llm_usage_logging.py src/apps/tests/security/test_secret_hygiene.py -v` and record the result in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T108 [US5] Run `python -m pytest src/apps/tests/api/test_openapi_provider_rejection.py src/apps/tests/api/test_bot_execution_openapi.py -v` and record the result in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T109 [US5] Run strict active-surface scan `rg -n "VNDirect|vndirect|vndirect_client|VNDirectClient|provider_retired|retired provider" src/apps bruno .env.example docs/backend` and fail on any match outside explicit negative unit tests documented in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T110 [US5] Run `python -m pytest src/apps/tests/ -v` and record the full regression result in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T111 [US5] Run `rg -n "sk-|xoxb-|eyJ[a-zA-Z0-9_-]+\\.|SUPABASE_SERVICE_ROLE_KEY=.+|CREDENTIAL_ENCRYPTION_KEY=.+|api[_-]?key|secret|token|credential|signed_payload|prompt|completion" src/apps docs/backend bruno .env.example` and document false positives or required fixes in `specs/007-vndirect-retirement-bot-engine-completion/quickstart.md`
- [X] T112 [US5] Update backend getting-started instructions for the offline verification path in `docs/backend/getting-started.md`
- [X] T113 [US5] Update backend testing strategy with required offline coverage, OpenAPI assertions, sandbox safety checks, Bruno cleanup checks, and secret scans in `docs/backend/testing/testing-strategy.md`
- [X] T114 [US5] Update backend README with the final feature scope and validation commands in `docs/backend/README.md`

## Dependencies and Execution Order

- Phase 0 blocks any code that relies on the new `llm_token_logs` table or removed database provider values.
- Phase 1 can start after Phase 0 migration tests are written, but route and service changes should not merge before migration SQL exists.
- Phase 2 User Story 2 background evaluation must land before User Story 3 sandbox auto-ordering uses live tick events.
- Phase 2 User Story 3 depends on the sandbox service safety checks before bot engine trigger logic delegates orders.
- Phase 3 depends on Phase 0 table creation and can proceed independently of Phase 1 and Phase 2 after repository access patterns are confirmed.
- Phase 4 runs after the story phases, with targeted suites first and full regression last.

## Parallel Opportunities

- T001 through T005 are independent migration test tasks.
- T015 through T022 can be written in parallel because they cover separate route, service, OpenAPI, integration, and import boundaries.
- T042 through T048 can be written in parallel before implementing the queue and lifecycle code.
- T060 through T072 can be written in parallel because each isolates one sandbox execution or safety behavior.
- T085 through T089 can be written in parallel before middleware implementation.
- T099 through T104 can be split across integration and external regression coverage after the implementation is available.

## Implementation Strategy

1. Start with Phase 0 migration tests and SQL so schema and clean-state expectations are fixed.
2. Complete Phase 1 as the minimum viable scope for VNDirect retirement, then verify immediate HTTP 400 or 422 behavior, OpenAPI rejection schemas, and no dangling imports.
3. Implement Phase 2 in two passes: background tick evaluation first, sandbox order delegation second.
4. Implement Phase 3 after `llm_token_logs` exists, keeping persisted data limited to token metadata and calculated cost.
5. Complete Phase 4 with targeted offline tests, full regression, OpenAPI checks, Bruno and VNDirect scans, secret scans, and backend documentation updates.

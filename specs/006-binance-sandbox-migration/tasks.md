# Tasks: Unified Binance Sandbox Integration & Legacy API Migration

**Input**: Design documents from `/specs/006-binance-sandbox-migration/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/openapi.yaml`

**Tests**: Required. This feature touches backend service logic, authenticated routes, external exchange boundaries, and OpenAPI contracts. Add tests before or alongside implementation for each story.

**Organization**: Tasks are grouped by user story so each slice can be implemented and verified independently after shared setup and foundation work.

## Phase 1: Setup (Shared Environment and Safety Guardrails)

**Purpose**: Establish dependency, configuration, credential namespace, and hard safety defaults before any feature logic is added.

- [X] T001 Add `python-binance>=1.0.19,<2.0` to `requirements.txt`
- [X] T002 [P] Add `BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision` and preserve `LIVE_TRADING_ENABLED=false` in `.env.example`
- [X] T003 Add config tests for `LIVE_TRADING_ENABLED=false`, exact Testnet URL default, and fail-closed non-Testnet URLs in `src/apps/tests/core/test_binance_sandbox_config.py`
- [X] T004 Add `BINANCE_TESTNET_BASE_URL` and `validate_binance_testnet_url()` or equivalent exact-host helper in `src/apps/core/config.py`
- [X] T005 [P] Create migration allowing the `binance_testnet` credential namespace in `src/db/003_allow_binance_testnet_credentials.sql`
- [X] T006 Add credential namespace tests for accepting `binance_testnet` and rejecting unknown exchanges in `src/apps/tests/services/test_credentials.py`
- [X] T007 Update exchange-name validation to allow only `binance`, `vndirect`, and `binance_testnet` in `src/apps/api/routes/credentials.py`
- [X] T008 Update credential response examples or schema metadata without adding raw secret fields in `src/apps/schemas/credentials.py`
- [X] T009 Add safety audit assertions for no new `backend/app` or `backend/migrations` references in `src/apps/tests/core/test_binance_sandbox_config.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Add shared models, dependency wiring, adapter boundaries, and error mapping that all user stories depend on.

**Critical**: No user story implementation should begin until this phase is complete.

- [X] T010 [P] Define Binance sandbox constants, enums, `ApiError`, candle, balance, order, fill, and migration response models in `src/apps/schemas/binance_sandbox.py`
- [X] T011 Add fake Binance sandbox client, fake credential rows, and route dependency fixtures in `src/apps/tests/conftest.py`
- [X] T012 Create `BinanceSandboxClient` skeleton with constructor URL guard and provider exception classes in `src/apps/external/binance_sandbox_client.py`
- [X] T013 Create `BinanceSandboxService` skeleton with injected client factory, credential service, settings, and clock dependencies in `src/apps/services/binance_sandbox_service.py`
- [X] T014 Create FastAPI router skeleton with shared exception-to-`ApiError` mapping in `src/apps/api/routes/binance_sandbox.py`
- [X] T015 Register `binance_sandbox_router` under `settings.API_PREFIX` and attach `application.state.binance_sandbox_service` in `src/apps/main.py`
- [X] T016 Add test-app dependency overrides for the sandbox service and credential service in `src/apps/tests/conftest.py`
- [X] T017 Add OpenAPI contract test scaffolding for `/api/v1/candles`, `/api/v1/balances`, and `/api/v1/orders` in `src/apps/tests/api/test_binance_sandbox_openapi.py`
- [X] T018 Add source-boundary test proving only `src/apps/external/binance_sandbox_client.py` imports `binance` or `python-binance` modules in `src/apps/tests/external/test_binance_sandbox_client.py`

**Checkpoint**: Shared models, route registration, and adapter boundaries exist. Foundational tests should fail only on story-specific behavior.

---

## Phase 3: User Story 1 - View Binance Testnet Candles (Priority: P1) MVP

**Goal**: A client can fetch normalized historical candles from Binance Testnet through `GET /api/v1/candles`; legacy Binance OHLCV compatibility is handled later in US4.

**Independent Test**: Call `GET /api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20` using the route test client. Verify ordered normalized candles, `source=binance_testnet`, and no mainnet or VN Direct calls.

### Tests for User Story 1

- [X] T019 [P] [US1] Add mocked `python-binance` kline success and provider-error tests in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T020 [P] [US1] Add non-Testnet URL rejection tests for `api.binance.com`, `stream.binance.com`, `finfo-api.vndirect.com.vn`, empty URL, and non-HTTPS URL in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T021 [P] [US1] Add candle validation, interval validation, date-range validation, limit validation, chronological normalization, `BTCUSDT` allow-list acceptance, and `VNM` rejection-before-provider-call tests in `src/apps/tests/services/test_binance_sandbox_service.py`
- [X] T022 [P] [US1] Add `GET /api/v1/candles` route success, validation error, unsupported symbol, and provider-unavailable tests in `src/apps/tests/api/test_binance_sandbox_routes.py`
- [X] T023 [P] [US1] Add OpenAPI assertions for `/api/v1/candles` query parameters, response model, error responses, supported intervals, and Testnet-only description in `src/apps/tests/api/test_binance_sandbox_openapi.py`

### Implementation for User Story 1

- [X] T024 [US1] Implement candle query validation helpers, supported interval constants, uppercase symbol normalization, and Binance Spot syntax validation in `src/apps/schemas/binance_sandbox.py`
- [X] T025 [US1] Implement `BinanceSandboxClient.get_exchange_symbols()` and `get_klines()` with exact Testnet base URL enforcement and mocked `python-binance` calls in `src/apps/external/binance_sandbox_client.py`
- [X] T026 [US1] Implement cached Binance Testnet symbol allow-list validation and candle normalization into `CandleResponse` and `Candle` models in `src/apps/services/binance_sandbox_service.py`
- [X] T027 [US1] Implement `GET /candles` with `response_model=CandleResponse`, query validation, summaries, descriptions, and structured errors in `src/apps/api/routes/binance_sandbox.py`
- [X] T028 [US1] Add route dependency wiring for public candle retrieval from `request.app.state.binance_sandbox_service` in `src/apps/api/routes/binance_sandbox.py`
- [X] T029 [US1] Map Binance provider errors to `ApiError` bodies with stable `code`, `message`, and `details` in `src/apps/api/routes/binance_sandbox.py`
- [X] T030 [US1] Ensure generated OpenAPI for candles includes examples and Binance Testnet-only wording in `src/apps/api/routes/binance_sandbox.py`
- [X] T031 [US1] Run the US1 test slice documented in `specs/006-binance-sandbox-migration/quickstart.md`

**Checkpoint**: User Story 1 is the MVP. Candle retrieval works independently through the canonical route and can be tested without auth or network.

---

## Phase 4: User Story 2 - View Virtual Sandbox Balances (Priority: P1)

**Goal**: An authenticated user can view Binance Testnet virtual balances without exposing raw API credentials or falling back to live providers.

**Independent Test**: Store or fake a `binance_testnet` credential for a JWT user, call `GET /api/v1/balances`, and verify sandbox balances plus no `api_key`, `secret_key`, or live provider data in the response.

### Tests for User Story 2

- [X] T032 [P] [US2] Add internal decrypt-helper tests proving raw credentials are returned only to service code and never through public credential responses in `src/apps/tests/services/test_credentials.py`
- [X] T033 [P] [US2] Add mocked account balance tests for free, locked, total, zero-balance filtering, and provider failures in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T034 [P] [US2] Add balance service tests for missing `binance_testnet` credentials, credential decryption, sandbox source labels, and no mainnet fallback in `src/apps/tests/services/test_binance_sandbox_service.py`
- [X] T035 [P] [US2] Add `GET /api/v1/balances` route tests for auth required, setup-required error, success response, and no raw secrets in `src/apps/tests/api/test_binance_sandbox_routes.py`
- [X] T036 [P] [US2] Add OpenAPI assertions for `/api/v1/balances` bearer auth, response model, setup-required error, provider error, and Testnet-only description in `src/apps/tests/api/test_binance_sandbox_openapi.py`

### Implementation for User Story 2

- [X] T037 [US2] Add internal-only `SandboxCredential` model or typed dataclass with redaction-safe `repr` in `src/apps/schemas/binance_sandbox.py`
- [X] T038 [US2] Add `get_decrypted_credential_for_service()` or equivalent internal helper scoped to `binance_testnet` in `src/apps/services/credential_service.py`
- [X] T039 [US2] Implement `BinanceSandboxClient.get_account_balances()` with Testnet account calls and normalized provider errors in `src/apps/external/binance_sandbox_client.py`
- [X] T040 [US2] Implement `BinanceSandboxService.get_balances()` with authenticated `user_id`, credential lookup, virtual balance totals, and setup-required errors in `src/apps/services/binance_sandbox_service.py`
- [X] T041 [US2] Implement `GET /balances` with `Depends(get_current_user)`, `response_model=BalanceResponse`, summaries, descriptions, and structured errors in `src/apps/api/routes/binance_sandbox.py`
- [X] T042 [US2] Add logging safeguards so balance and credential paths log user and exchange metadata only in `src/apps/services/binance_sandbox_service.py`
- [X] T043 [US2] Run the US2 test slice documented in `specs/006-binance-sandbox-migration/quickstart.md`

**Checkpoint**: User Story 2 works independently with mocked credentials and account responses. No raw secrets appear in public responses or logs.

---

## Phase 5: User Story 3 - Place Virtual Market and Limit Orders (Priority: P1)

**Goal**: An authenticated user can place sandbox-only Spot Market and Limit orders using virtual Testnet funds, with idempotency and explicit rejection of unsafe order fields.

**Independent Test**: Call `POST /api/v1/orders` with a Market buy payload and a Limit buy payload. Verify `source=binance_testnet`, sandbox order shape, duplicate-safe client order ID behavior, and no live endpoint use.

### Tests for User Story 3

- [X] T044 [P] [US3] Add order request validation tests for Market, Limit, positive quantities, price rules, time-in-force, and unsupported unsafe fields in `src/apps/tests/services/test_binance_sandbox_service.py`
- [X] T045 [P] [US3] Add mocked `python-binance` order placement tests for Market and Limit payload mapping in `src/apps/tests/external/test_binance_sandbox_client.py`
- [X] T046 [P] [US3] Add service tests for virtual-fund checks, insufficient funds, generated idempotency key, duplicate client order ID, and `LIVE_TRADING_ENABLED=true` still blocked from live trading in `src/apps/tests/services/test_binance_sandbox_service.py`
- [X] T047 [P] [US3] Add `POST /api/v1/orders` route tests for auth required, success `201`, validation error, insufficient funds, duplicate idempotency, and provider unavailable in `src/apps/tests/api/test_binance_sandbox_routes.py`
- [X] T048 [P] [US3] Add OpenAPI assertions for `/api/v1/orders` request body examples, response model, bearer auth, error responses, and Market/Limit-only wording in `src/apps/tests/api/test_binance_sandbox_openapi.py`

### Implementation for User Story 3

- [X] T049 [US3] Implement `SandboxOrderRequest` validators for Market and Limit order invariants in `src/apps/schemas/binance_sandbox.py`
- [X] T050 [US3] Implement `BinanceSandboxClient.create_order()` using Testnet Spot order calls and `newClientOrderId` mapping in `src/apps/external/binance_sandbox_client.py`
- [X] T051 [US3] Implement `BinanceSandboxService.place_order()` with credential lookup, virtual balance checks, idempotency key handling, and no live fallback in `src/apps/services/binance_sandbox_service.py`
- [X] T052 [US3] Normalize Binance Testnet order responses, fills, cumulative quote quantity, timestamps, and virtual balance impact in `src/apps/services/binance_sandbox_service.py`
- [X] T053 [US3] Implement `POST /orders` with `Depends(get_current_user)`, `status_code=201`, `response_model=SandboxOrder`, summaries, descriptions, and structured errors in `src/apps/api/routes/binance_sandbox.py`
- [X] T054 [US3] Reject withdrawal, margin, futures, leverage, stop, OCO, trailing stop, and live-mode fields through model configuration in `src/apps/schemas/binance_sandbox.py`
- [X] T055 [US3] Ensure order logs never include raw credentials, signed payloads, or authorization tokens in `src/apps/services/binance_sandbox_service.py`
- [X] T056 [US3] Run the US3 test slice documented in `specs/006-binance-sandbox-migration/quickstart.md`

**Checkpoint**: User Story 3 completes the P1 feature surface. Orders are sandbox-only even when `LIVE_TRADING_ENABLED=true` is accidentally configured.

---

## Phase 6: User Story 4 - Migrate Legacy Provider Integrations Safely (Priority: P2)

**Goal**: Legacy Binance candle consumers are routed through the sandbox service, and VN Direct legacy paths return an explicit retired-provider response without external VN Direct calls.

**Independent Test**: Call legacy Binance OHLCV and VN Direct market-data paths using route tests. Verify Binance candle behavior delegates to the sandbox service, VN Direct returns documented migration responses, and no non-Testnet client is called.

### Tests for User Story 4

- [X] T057 [P] [US4] Add `MarketDataService` tests proving legacy Binance OHLCV delegates to `BinanceSandboxService.get_candles()` in `src/apps/tests/services/test_market_data_service.py`
- [X] T058 [P] [US4] Add route tests for `GET /api/v1/market-data/binance/ohlcv/{symbol}` compatibility and VN Direct retired-provider responses in `src/apps/tests/api/test_market_data_routes.py`
- [X] T059 [P] [US4] Add safety tests proving migrated paths do not instantiate or call `VNDirectClient` and do not call Binance mainnet URLs in `src/apps/tests/api/test_market_data_routes.py`
- [X] T060 [P] [US4] Add OpenAPI assertions that canonical `/candles`, `/balances`, and `/orders` are documented and legacy behavior is not ambiguous in `src/apps/tests/api/test_binance_sandbox_openapi.py`

### Implementation for User Story 4

- [X] T061 [US4] Extend `MarketDataService` to accept an optional `BinanceSandboxService` and delegate Binance OHLCV requests to it in `src/apps/services/market_data_service.py`
- [X] T062 [US4] Add `LegacyMigrationResponse` usage for retired VN Direct paths in `src/apps/schemas/binance_sandbox.py`
- [X] T063 [US4] Update market-data route handling so VN Direct legacy paths return structured retired-provider responses before service dispatch in `src/apps/api/routes/market_data.py`
- [X] T064 [US4] Update `main.py` wiring so only migrated sandbox paths use `application.state.binance_sandbox_service`, while preserving unrelated legacy VN Direct files and compatibility registrations in `src/apps/main.py`
- [X] T065 [US4] Update provider error mapping for legacy Binance compatibility and VN Direct retirement in `src/apps/api/routes/market_data.py`
- [X] T066 [US4] Run the US4 compatibility and safety tests documented in `specs/006-binance-sandbox-migration/quickstart.md`

**Checkpoint**: Supported legacy Binance candle behavior uses the same sandbox boundary as `GET /candles`; VN Direct external access is retired by behavior, not by deleting source files.

---

## Phase 7: User Story 5 - Test the Sandbox API with Bruno (Priority: P2)

**Goal**: A developer can open the repo-local Bruno collection, select a local environment, and run candle, balance, Market order, Limit order, and safety requests without embedded secrets.

**Independent Test**: Open `bruno/TradingClaw API` in Bruno, select `local`, set `jwt` locally, and run the Binance Sandbox folder requests against `http://localhost:8000/api/v1`.

### Tests for User Story 5

- [X] T067 [P] [US5] Add Bruno collection secret-scan assertions for local environment and Binance Sandbox requests in `src/apps/tests/api/test_binance_sandbox_openapi.py`
- [X] T068 [P] [US5] Add documentation test or checklist assertion that Bruno variables match the OpenAPI paths in `src/apps/tests/api/test_binance_sandbox_openapi.py`

### Implementation for User Story 5

- [X] T069 [P] [US5] Create the local Bruno environment with safe placeholders in `bruno/TradingClaw API/environments/local.yml`
- [X] T070 [P] [US5] Create the candle request in `bruno/TradingClaw API/Binance Sandbox/Get Candles.bru`
- [X] T071 [P] [US5] Create the balance request with bearer token variable in `bruno/TradingClaw API/Binance Sandbox/Get Balances.bru`
- [X] T072 [P] [US5] Create the Market order request body with placeholder values in `bruno/TradingClaw API/Binance Sandbox/Post Market Order.bru`
- [X] T073 [P] [US5] Create the Limit order request body with placeholder values in `bruno/TradingClaw API/Binance Sandbox/Post Limit Order.bru`
- [X] T074 [P] [US5] Create the unsupported-symbol invalid request using `VNM` in `bruno/TradingClaw API/Binance Sandbox/Unsupported Symbol Rejected.bru`
- [X] T075 [US5] Update collection metadata for the Binance Sandbox folder in `bruno/TradingClaw API/opencollection.yml`
- [X] T076 [US5] Keep or replace existing auth variables without real tokens in `bruno/TradingClaw API/environments/auth.yml`
- [X] T077 [US5] Document Bruno manual verification steps in `docs/backend/testing/demo-guide.md`

**Checkpoint**: Bruno provides the minimal runnable example for local manual verification and contains only placeholders.

---

## Phase 8: Documentation, Demo, and Cross-Cutting Verification

**Purpose**: Complete constitution-required docs, demo, OpenAPI coverage, safety audits, and regression verification.

- [X] T078 [P] Document canonical sandbox endpoints and legacy migration behavior in `docs/backend/api/endpoints.md`
- [X] T079 [P] Document candle, balance, order, fill, and `ApiError` contracts in `docs/backend/api/data-contracts.md`
- [X] T080 [P] Create dedicated sandbox service documentation in `docs/backend/services/binance-sandbox.md`
- [X] T081 [P] Update exchange connector guidance to Testnet-only sandbox rules in `docs/backend/services/connectors.md`
- [X] T082 [P] Document `BINANCE_TESTNET_BASE_URL`, `LIVE_TRADING_ENABLED=false`, and secret-handling rules in `docs/backend/deployment/environment-variables.md`
- [X] T083 [P] Document pytest, OpenAPI, outbound-host, and Bruno secret-scan coverage in `docs/backend/testing/testing-strategy.md`
- [X] T084 [P] Update local setup instructions for Binance Testnet credentials and Swagger verification in `docs/backend/getting-started.md`
- [X] T085 [P] Update backend documentation index with the Binance sandbox feature entry in `docs/backend/README.md`
- [X] T086 Add lightweight ASGI route overhead assertions for `/api/v1/candles` and `/api/v1/balances` with mocked Binance calls in `src/apps/tests/api/test_binance_sandbox_routes.py` and document optional manual timing in `docs/backend/testing/demo-guide.md`
- [X] T087 Run focused feature tests from `specs/006-binance-sandbox-migration/quickstart.md`
- [X] T088 Run full backend regression tests for `src/apps/tests/`
- [X] T089 Run safety audits against `src/apps`, `src/db`, `docs/backend`, `bruno`, and `specs/006-binance-sandbox-migration`
- [X] T090 Record final changed files, docs updated, tests added, demo added, and validation commands in `specs/006-binance-sandbox-migration/quickstart.md`

---

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 1 Setup**: No dependencies.
- **Phase 2 Foundational**: Depends on Phase 1 and blocks all user stories.
- **US1 Candles**: Depends on Phase 2. This is the MVP.
- **US2 Balances**: Depends on Phase 2 and can proceed after credential guardrails exist.
- **US3 Orders**: Depends on Phase 2 and should run after US2 if implementation reuses balance checks.
- **US4 Legacy Migration**: Depends on US1 because it delegates legacy Binance OHLCV to candle behavior.
- **US5 Bruno**: Depends on route contracts from US1, US2, and US3.
- **Phase 8 Verification**: Depends on all selected user stories.

### User Story Dependencies

- **US1**: Independent after Phase 2.
- **US2**: Independent after Phase 2, with shared credential safety from Phase 1.
- **US3**: Independent after Phase 2, but balance-check tests are clearer after US2.
- **US4**: Requires US1 candle service behavior.
- **US5**: Requires the endpoint paths and request bodies from US1 through US3.

### Within Each User Story

- Write tests before implementation tasks.
- Implement schemas before services.
- Implement services before routes.
- Run the focused pytest slice before marking the story complete.
- Update OpenAPI metadata as part of the route task, not as a trailing afterthought.

## Parallel Opportunities

- T002 and T005 can run in parallel because they touch `.env.example` and `src/db/003_allow_binance_testnet_credentials.sql`.
- T019, T021, T022, and T023 can run in parallel after Phase 2 because they cover separate test files for US1.
- T032, T033, T034, T035, and T036 can run in parallel after Phase 2 because they cover separate credential, client, service, route, and OpenAPI concerns for US2.
- T044, T045, T046, T047, and T048 can run in parallel after Phase 2 because they define separate order test scopes for US3.
- T057, T058, T059, and T060 can run in parallel after US1 because they verify separate legacy migration surfaces.
- T069 through T074 can run in parallel because each Bruno request is a separate file.
- T078 through T085 can run in parallel because they update separate documentation files.

## Implementation Strategy

### MVP First

1. Complete Phase 1.
2. Complete Phase 2.
3. Complete US1 only.
4. Run `python -m pytest src/apps/tests/core/test_binance_sandbox_config.py -v`, `python -m pytest src/apps/tests/external/test_binance_sandbox_client.py -v`, `python -m pytest src/apps/tests/services/test_binance_sandbox_service.py -v`, `python -m pytest src/apps/tests/api/test_binance_sandbox_routes.py -v`, and `python -m pytest src/apps/tests/api/test_binance_sandbox_openapi.py -v` for the candle slice.

### Incremental Delivery

1. Add US2 balances and verify auth, credential handling, and secret redaction.
2. Add US3 orders and verify Market, Limit, idempotency, insufficient-funds, and live-trading-block tests.
3. Add US4 legacy migration and verify no VN Direct or Binance mainnet path remains active for this feature.
4. Add US5 Bruno files and verify local manual flow.
5. Complete Phase 8 docs, demo, OpenAPI assertions, safety audits, and full regression tests.

## Independent Test Criteria

- **US1**: `GET /api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20` returns ordered normalized candles with `source=binance_testnet` and no non-Testnet calls.
- **US2**: `GET /api/v1/balances` requires JWT, returns virtual sandbox balances, and never returns raw credentials.
- **US3**: `POST /api/v1/orders` accepts only Spot Market and Limit sandbox orders, rejects unsafe fields, and prevents duplicate submission by client order ID.
- **US4**: Legacy Binance OHLCV delegates to the sandbox service and VN Direct paths return retired-provider responses without external VN Direct traffic.
- **US5**: Bruno local environment and request files resolve local variables, call canonical endpoints, and contain no real secrets.
- **Performance**: Mocked ASGI route checks verify `/api/v1/candles` and `/api/v1/balances` backend overhead without real Binance network latency.

## Notes

- All backend code tasks target `src/apps`.
- The only database script task targets `src/db`.
- No task deletes legacy files; migration happens through explicit behavior and tests.
- Base URL configuration rejection belongs in backend unit tests such as T020, not in Bruno request files.
- Raw API keys, secret keys, JWTs, signed payloads, and exchange credentials must not be written to responses, logs, docs, or Bruno files.
- `LIVE_TRADING_ENABLED=true` must not unlock live trading for this feature.

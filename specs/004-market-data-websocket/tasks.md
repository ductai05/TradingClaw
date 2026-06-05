# Tasks: Market Data Connectors & WebSocket Tick Streaming

**Input**: Design documents from `specs/004-market-data-websocket/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/api-contracts.md

**Tests**: Included — the spec requires unit tests with ≥80% coverage and no real exchange API calls.

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths in every task

## Audit Verification

Audit completed on 2026-06-01 by feature 008. Detailed evidence is recorded in `specs/008-audit-backlog-consolidation/audit-results.md`. Tasks are checked when the current codebase contains the expected implementation, a relocated equivalent, or an accepted supersession from Spec 007. VNDirect-specific work is closed by supersession because Spec 007 retired active VNDirect provider support.

---

## Phase 1: Setup

**Purpose**: Project structure, shared schemas, configuration, and error types.

- [x] T001 Extend Settings class with exchange and WebSocket env vars in `src/apps/core/config.py`
  - **Target**: `src/apps/core/config.py`
  - **Expected output**: 6 new fields: `BINANCE_BASE_URL`, `VNDIRECT_BASE_URL`, `BINANCE_WS_URL`, `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, `WS_POLLING_FALLBACK_TIMEOUT` with defaults
  - **Test**: Existing Phase 1 tests still pass; new fields have correct defaults
  - **Docs**: N/A (docs updated in Polish phase)

- [x] T002 [P] Create market data Pydantic schemas in `src/apps/schemas/market_data.py`
  - **Target**: `src/apps/schemas/market_data.py` (NEW)
  - **Expected output**: Three models: `Asset(symbol, base_asset, quote_asset, provider)`, `Ticker(symbol, provider, price, volume_24h, change_24h_pct, high_24h, low_24h, timestamp)`, `OHLCV(symbol, provider, timestamp, open, high, low, close, volume)` — all price fields as `str`
  - **Test**: Models can be instantiated with sample data; JSON serialization preserves string types
  - **Docs**: N/A

- [x] T003 [P] Create external package init and error types in `src/apps/external/__init__.py` and `src/apps/external/errors.py`
  - **Target**: `src/apps/external/__init__.py` (NEW), `src/apps/external/errors.py` (NEW)
  - **Expected output**: Four exception classes: `ProviderNotFound`, `SymbolNotFound`, `NotSupported`, `ProviderUnavailable` — all extending `Exception`
  - **Test**: Exceptions can be raised and caught
  - **Docs**: N/A

- [x] T004 [P] Create exchange client protocol interface in `src/apps/external/interface.py`
  - **Target**: `src/apps/external/interface.py` (NEW)
  - **Expected output**: `IExchangeClient(Protocol)` with three async methods: `get_assets() -> list[Asset]`, `get_ticker(symbol: str) -> Ticker`, `get_ohlcv(symbol: str, interval: str, limit: int) -> list[OHLCV]`
  - **Test**: A class implementing all three methods satisfies `isinstance` check (structural subtyping)
  - **Docs**: N/A

- [x] T005 Create connector registry in `src/apps/external/registry.py`
  - **Target**: `src/apps/external/registry.py` (NEW)
  - **Expected output**: `ConnectorRegistry` class with `register(provider, client)`, `get(provider) -> IExchangeClient` (raises `ProviderNotFound`), `providers() -> list[str]`
  - **Test**: Register a fake client, retrieve it by name, unknown name raises `ProviderNotFound`
  - **Docs**: N/A

**Checkpoint**: Schemas, error types, interface, and registry are ready. All Phase 1 tests still pass.

---

## Phase 2: Foundational — Exchange Connectors

**Purpose**: Implement Binance and VNDirect REST connectors behind the `IExchangeClient` interface. These are blocking prerequisites for all user stories.

**⚠️ CRITICAL**: No user story route/service work can begin until connectors are complete.

### Tests for Connectors

- [x] T006 [P] Write Binance client unit tests in `src/apps/tests/test_binance_client.py`
  - **Target**: `src/apps/tests/test_binance_client.py` (NEW)
  - **Expected output**: 6 tests using `httpx.MockTransport`: `test_get_assets` (parse exchangeInfo), `test_get_ticker` (parse 24hr ticker), `test_get_ticker_unknown_symbol` (400 → SymbolNotFound), `test_get_ohlcv` (parse klines), `test_retry_on_server_error` (500 → retry → success), `test_provider_unavailable_after_retries` (500 × 4 → ProviderUnavailable)
  - **Test**: All tests FAIL before T008 implementation
  - **Docs**: N/A

- [x] T007 [P] Write VNDirect client unit tests in `src/apps/tests/test_vndirect_client.py`
  - **Audit supersession**: Spec 007 retired active VNDirect provider support. Current evidence is provider and credential rejection coverage in `src/apps/tests/api/test_market_data_routes.py` and `src/apps/tests/services/test_credentials.py`; no active `src/apps/tests/test_vndirect_client.py` is expected.
  - **Target**: `src/apps/tests/test_vndirect_client.py` (NEW)
  - **Expected output**: 4 tests using `httpx.MockTransport`: `test_get_assets` (parse stock_prices), `test_get_ticker` (parse single stock), `test_get_ticker_unknown_symbol` (empty data → SymbolNotFound), `test_get_ohlcv_not_supported` (raises NotSupported)
  - **Test**: All tests FAIL before T009 implementation
  - **Docs**: N/A

### Implementation for Connectors

- [x] T008 Implement Binance REST connector in `src/apps/external/binance_client.py`
  - **Target**: `src/apps/external/binance_client.py` (NEW)
  - **Expected output**: `BinanceClient` class accepting `httpx.AsyncClient` + `base_url`. Implements `get_assets()` (GET /api/v3/exchangeInfo), `get_ticker(symbol)` (GET /api/v3/ticker/24hr), `get_ohlcv(symbol, interval, limit)` (GET /api/v3/klines). Retry wrapper (3 retries, exp backoff). Raises `SymbolNotFound` on 400, `ProviderUnavailable` after retries.
  - **Test**: T006 tests pass (6/6)
  - **Docs**: N/A

- [x] T009 Implement VNDirect REST connector in `src/apps/external/vndirect_client.py`
  - **Audit supersession**: Spec 007 retired active VNDirect provider support. Current evidence is absence of `src/apps/external/vndirect_client.py`, rejection coverage for `provider="vndirect"`, and migration `src/db/004_vndirect_purge_and_llm_token_logs.sql`.
  - **Target**: `src/apps/external/vndirect_client.py` (NEW)
  - **Expected output**: `VNDirectClient` class accepting `httpx.AsyncClient` + `base_url`. Implements `get_assets()` (GET /v4/stock_prices), `get_ticker(symbol)` (GET /v4/stock_prices?q=code:{symbol}). `get_ohlcv()` raises `NotSupported`. Retry wrapper. Raises `SymbolNotFound` on empty data.
  - **Test**: T007 tests pass (4/4)
  - **Docs**: N/A

- [x] T010 Add FakeExchangeClient and test fixtures in `src/apps/tests/conftest.py`
  - **Target**: `src/apps/tests/conftest.py` (MODIFY)
  - **Expected output**: `FakeExchangeClient` class implementing `IExchangeClient` with canned Asset/Ticker/OHLCV data. `fake_registry` fixture returning `ConnectorRegistry` with the fake client registered as `"fake"`. All existing Phase 1 fixtures remain unchanged.
  - **Test**: Existing 35 Phase 1 tests still pass
  - **Docs**: N/A

**Checkpoint**: Both connectors implemented and tested offline. 10 connector tests pass. 35 Phase 1 tests still pass.

---

## Phase 3: User Story 1 — Public Market Data Retrieval (Priority: P1) 🎯 MVP

**Goal**: Expose 3 REST endpoints that fetch and return normalized market data from Binance or VNDirect.

**Independent Test**: Call `GET /api/v1/market-data/binance/ticker/BTCUSDT` → receive 200 with normalized Ticker JSON. Call `GET /api/v1/market-data/vndirect/ohlcv/VNM` → receive 501.

### Tests for User Story 1

- [x] T011 [P] [US1] Write market data service tests in `src/apps/tests/test_market_data_service.py`
  - **Target**: `src/apps/tests/test_market_data_service.py` (NEW)
  - **Expected output**: 5 tests: `test_dispatch_to_binance`, `test_dispatch_to_vndirect`, `test_unknown_provider` (→ ProviderNotFound), `test_not_supported_translation` (→ NotSupported), `test_provider_unavailable` (→ ProviderUnavailable). All use `FakeExchangeClient` from conftest.
  - **Test**: All FAIL before T013
  - **Docs**: N/A

- [x] T012 [P] [US1] Write market data route tests in `src/apps/tests/test_market_data_routes.py`
  - **Target**: `src/apps/tests/test_market_data_routes.py` (NEW)
  - **Expected output**: 7 tests via ASGI TestClient: `test_get_assets_200`, `test_get_ticker_200`, `test_get_ohlcv_200`, `test_unknown_provider_404`, `test_not_supported_501`, `test_symbol_not_found_404`, `test_provider_unavailable_503`. Service dependency overridden with fake.
  - **Note**: WebSocket invalid-symbol test is in T016 (`test_invalid_symbol_error_frame`) since it tests manager behavior, not REST route behavior.
  - **Test**: All FAIL before T014
  - **Docs**: N/A

### Implementation for User Story 1

- [x] T013 [US1] Implement MarketDataService in `src/apps/services/market_data_service.py`
  - **Target**: `src/apps/services/market_data_service.py` (NEW)
  - **Expected output**: `MarketDataService` class accepting `ConnectorRegistry`. Three methods: `get_assets(provider)`, `get_ticker(provider, symbol)`, `get_ohlcv(provider, symbol, interval, limit)`. Dispatches to `registry.get(provider)`. Lets connector exceptions bubble up.
  - **Test**: T011 tests pass (5/5)
  - **Docs**: N/A

- [x] T014 [US1] Implement market data REST routes in `src/apps/api/routes/market_data.py`
  - **Target**: `src/apps/api/routes/market_data.py` (NEW)
  - **Expected output**: `APIRouter(prefix="/market-data", tags=["Market Data"])` with 3 endpoints: `GET /{provider}/assets`, `GET /{provider}/ticker/{symbol}`, `GET /{provider}/ohlcv/{symbol}` (query params: `interval`, `limit`). Exception handlers translate `ProviderNotFound` → 404, `SymbolNotFound` → 404, `NotSupported` → 501, `ProviderUnavailable` → 503. Dependency-injects `MarketDataService`.
  - **Test**: T012 tests pass (7/7)
  - **Docs**: N/A

- [x] T015 [US1] Register market data router in `src/apps/main.py`
  - **Target**: `src/apps/main.py` (MODIFY)
  - **Expected output**: Import `market_data_router`. In `create_app()`: create shared `httpx.AsyncClient`, build `ConnectorRegistry` with `BinanceClient` + `VNDirectClient`, store registry on `app.state.registry`. Include `market_data_router` with `prefix=settings.API_PREFIX`. Add shutdown event to close `httpx.AsyncClient`.
  - **Test**: T012 route tests pass end-to-end; health endpoint still returns 200
  - **Docs**: N/A

**Checkpoint**: 3 market-data REST endpoints working. 12 US1 tests pass. 35 Phase 1 tests still pass. MVP ready for demo.

---

## Phase 4: User Story 2 — Real-Time WebSocket Tick Streaming (Priority: P1)

**Goal**: Implement an in-memory WebSocket manager that streams normalized ticks from Binance WebSocket to connected clients, with reconnect and polling fallback.

**Independent Test**: Connect a test WebSocket client to `WS /ws/market/BTCUSDT`, receive at least one normalized tick payload, disconnect cleanly.

### Tests for User Story 2

- [x] T016 [P] [US2] Write WebSocket manager unit tests in `src/apps/tests/test_websocket_manager.py`
  - **Target**: `src/apps/tests/test_websocket_manager.py` (NEW)
  - **Expected output**: 9 tests (no real WebSocket connections):
    - `test_subscribe_and_broadcast` — client receives tick after subscribe
    - `test_multiple_subscribers` — all clients subscribed to same symbol get same tick
    - `test_unsubscribe_cleanup` — connection removed from pool after unsubscribe
    - `test_last_unsubscribe_closes_upstream_connection` — when last client leaves, the upstream Binance WS connection is closed (assert fake upstream `close()` called), not only asyncio task cancelled
    - `test_reconnect_on_disconnect` — reconnect fires within `WS_RECONNECT_DELAY` seconds
    - `test_polling_fallback` — polling starts after `WS_POLLING_FALLBACK_TIMEOUT` seconds of failed reconnects
    - `test_recovery_from_polling_to_websocket` — when upstream WS recovers during polling fallback, manager stops polling and resumes WS streaming (covers FR-017)
    - `test_ping_keepalive` — ping frame is sent to each connected client every `WS_PING_INTERVAL` seconds (covers FR-012)
    - `test_invalid_symbol_error_frame` — manager sends `{"type": "error", "message": "..."}` frame and closes connection for an invalid/unresolvable symbol (covers FR-018)
  - All use in-memory fake upstream.
  - **Test**: All FAIL before T018
  - **Docs**: N/A

### Implementation for User Story 2

- [x] T017 [US2] Implement Binance WebSocket upstream client in `src/apps/external/binance_ws.py`
  - **Target**: `src/apps/external/binance_ws.py` (NEW)
  - **Expected output**: Async function/class that connects to `{BINANCE_WS_URL}/ws/{symbol_lower}@ticker`, yields normalized `Ticker` objects, handles reconnection. Accepts a callback for each tick. Symbol converted to lowercase automatically.
  - **Test**: Mocked in WebSocket manager tests (no real Binance WS call)
  - **Docs**: N/A

- [x] T018 [US2] Implement WebSocketManager in `src/apps/services/websocket_manager.py`
  - **Target**: `src/apps/services/websocket_manager.py` (NEW)
  - **Expected output**: `WebSocketManager` class with `subscribe(symbol, ws)`, `unsubscribe(symbol, ws)`, `broadcast(symbol, data)`, `_start_upstream(symbol)`, `_stop_upstream(symbol)`, `_polling_fallback(symbol)`. Uses `asyncio.Task` per symbol. Tracks `_subscriptions: dict[str, set[WebSocket]]` and `_upstream_tasks: dict[str, asyncio.Task]`. Reconnect delay from `Settings.WS_RECONNECT_DELAY`. Polling fallback timeout from `Settings.WS_POLLING_FALLBACK_TIMEOUT`. Ping interval from `Settings.WS_PING_INTERVAL`.
  - **Test**: T016 tests pass (6/6)
  - **Docs**: N/A

- [x] T019 [US2] Implement WebSocket route in `src/apps/api/routes/ws_market.py`
  - **Target**: `src/apps/api/routes/ws_market.py` (NEW)
  - **Expected output**: `APIRouter()` with `@router.websocket("/ws/market/{symbol}")`. Accepts connection, calls `manager.subscribe(symbol, ws)`, keeps alive until disconnect, calls `manager.unsubscribe(symbol, ws)` on disconnect. Sends error frame for invalid symbols. Manager retrieved from `websocket.app.state.ws_manager`.
  - **Test**: WebSocket test via ASGI TestClient (if feasible, else manual verification)
  - **Docs**: N/A

- [x] T020 [US2] Register WebSocket manager and route in `src/apps/main.py`
  - **Target**: `src/apps/main.py` (MODIFY)
  - **Expected output**: Import `ws_market_router` and `WebSocketManager`. In `create_app()`: create `WebSocketManager(settings)`, store on `app.state.ws_manager`. Include `ws_market_router` (no prefix — path is `/ws/market/{symbol}`).
  - **Test**: WebSocket endpoint accepts connections; all previous tests still pass
  - **Docs**: N/A

**Checkpoint**: WebSocket streaming working. 9 US2 tests pass. All US1 and Phase 1 tests still pass.

---

## Phase 5: User Story 3 — Connector Adapter Interface (Priority: P2)

**Goal**: Verify that the `IExchangeClient` protocol is truly extensible — a new exchange can be added without modifying existing code.

**Independent Test**: Create a `FakeExchangeClient` implementing the protocol, register it, and verify all endpoints work with it.

- [x] T021 [US3] Verify protocol extensibility with a test in `src/apps/tests/test_market_data_service.py`
  - **Target**: `src/apps/tests/test_market_data_service.py` (MODIFY — add 1 test)
  - **Expected output**: New test `test_new_provider_extensibility` — creates a new class implementing `IExchangeClient`, registers it in the registry as `"test-exchange"`, calls `service.get_ticker("test-exchange", "TEST")`, verifies it returns the expected normalized data. Proves no existing code modification needed.
  - **Test**: Test passes without modifying any connector, service, or route code
  - **Docs**: N/A

**Checkpoint**: Extensibility proven. No code changes needed beyond the test itself.

---

## Phase 6: User Story 4 — Market Data Service Dispatching (Priority: P2)

**Goal**: Verify that the service layer correctly dispatches to connectors and translates errors.

**Independent Test**: Already covered by T011 tests. This phase validates edge cases.

- [x] T022 [US4] Add edge case tests for dispatching in `src/apps/tests/test_market_data_service.py`
  - **Target**: `src/apps/tests/test_market_data_service.py` (MODIFY — add 2 tests)
  - **Expected output**: `test_ohlcv_with_custom_interval_and_limit` — verifies interval/limit params pass through correctly. `test_empty_assets_returns_empty_list` — verifies connector returning empty list works.
  - **Test**: Both pass
  - **Docs**: N/A

**Checkpoint**: Service dispatching fully tested with edge cases.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, env updates, demo, and final validation.

- [x] T023 [P] Update `.env.example` with new env vars
  - **Target**: `.env.example` (MODIFY)
  - **Expected output**: Add `BINANCE_WS_URL`, `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, `WS_POLLING_FALLBACK_TIMEOUT` with defaults
  - **Test**: N/A
  - **Docs**: N/A

- [x] T024 [P] Update `requirements.txt` comment
  - **Target**: `requirements.txt` (MODIFY)
  - **Expected output**: Change comment from "Phase 1 Dependencies" to "Phase 1+2 Dependencies". No new packages.
  - **Test**: `pip install -r requirements.txt` succeeds
  - **Docs**: N/A

- [x] T025 [P] Update endpoint status in `docs/backend/api/endpoints.md`
  - **Target**: `docs/backend/api/endpoints.md` (MODIFY)
  - **Expected output**: Mark 4 endpoints as ✅ Phase 2: `GET /api/v1/market-data/{provider}/assets`, `GET /api/v1/market-data/{provider}/ticker/{symbol}`, `GET /api/v1/market-data/{provider}/ohlcv/{symbol}`, `WS /ws/market/{symbol}`
  - **Test**: N/A
  - **Docs**: ✅

- [x] T026 [P] Update connector docs in `docs/backend/services/connectors.md`
  - **Target**: `docs/backend/services/connectors.md` (MODIFY)
  - **Expected output**: Update test references, implementation file paths, and add "Implemented in Phase 2" status
  - **Test**: N/A
  - **Docs**: ✅

- [x] T027 [P] Update WebSocket docs in `docs/backend/api/websocket.md`
  - **Target**: `docs/backend/api/websocket.md` (MODIFY)
  - **Expected output**: Update with actual implementation file paths, add "Implemented in Phase 2" status
  - **Test**: N/A
  - **Docs**: ✅

- [x] T028 [P] Update env vars docs in `docs/backend/deployment/environment-variables.md`
  - **Target**: `docs/backend/deployment/environment-variables.md` (MODIFY)
  - **Expected output**: Add `BINANCE_WS_URL`, `WS_PING_INTERVAL`, `WS_RECONNECT_DELAY`, `WS_POLLING_FALLBACK_TIMEOUT` to Exchange Connectors or new WebSocket section
  - **Test**: N/A
  - **Docs**: ✅

- [x] T029 [P] Update testing strategy in `docs/backend/testing/testing-strategy.md`
  - **Target**: `docs/backend/testing/testing-strategy.md` (MODIFY)
  - **Expected output**: Add Phase 2 test files: `test_binance_client.py`, `test_vndirect_client.py`, `test_market_data_service.py`, `test_market_data_routes.py`, `test_websocket_manager.py` with ✅ Phase 2 status
  - **Test**: N/A
  - **Docs**: ✅

- [x] T030 Update demo guide with Demo 4 and Demo 5 in `docs/backend/testing/demo-guide.md`
  - **Target**: `docs/backend/testing/demo-guide.md` (MODIFY)
  - **Expected output**: Demo 4 — Market Data REST (curl for assets, ticker, OHLCV, VNDirect ticker, VNDirect OHLCV 501). Demo 5 — WebSocket Streaming (wscat or Python script connecting to `ws://localhost:8000/ws/market/BTCUSDT`).
  - **Test**: N/A
  - **Docs**: ✅

- [x] T035 [P] Update getting-started.md with Phase 2 notes in `docs/backend/getting-started.md`
  - **Target**: `docs/backend/getting-started.md` (MODIFY)
  - **Expected output**: Add a "WebSocket Testing (Optional)" section noting `npm install -g wscat` for WebSocket demo. Note that no new Python dependencies are needed for Phase 2. Reference Demo 5 in demo-guide.md.
  - **Test**: N/A
  - **Docs**: ✅

- [x] T031 Run Phase 1 regression tests
  - **Target**: `src/apps/tests/test_health.py`, `test_auth.py`, `test_profiles.py`, `test_agent_results.py`, `test_credentials.py`
  - **Expected output**: All 35 Phase 1 tests pass
  - **Test**: `python -m pytest src/apps/tests/test_health.py src/apps/tests/test_auth.py src/apps/tests/test_profiles.py src/apps/tests/test_agent_results.py src/apps/tests/test_credentials.py -v`
  - **Docs**: N/A

- [x] T032 Run full test suite with coverage
  - **Target**: All `src/apps/tests/`
  - **Expected output**: All tests pass (Phase 1 + Phase 2). Coverage ≥80% on `src/apps/external/`, `src/apps/services/market_data_service.py`, `src/apps/services/websocket_manager.py`, `src/apps/api/routes/market_data.py`, `src/apps/api/routes/ws_market.py`
  - **Test**: `python -m pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing --tb=short`
  - **Docs**: N/A

- [x] T033 Run hardcoded secrets audit
  - **Target**: All `src/apps/` Python files
  - **Expected output**: Zero matches for hardcoded exchange URLs outside config.py and test files
  - **Test**: `grep -rn "api.binance.com\|stream.binance.com\|finfo-api.vndirect" src/apps/ --include="*.py" | grep -v "config.py\|test_\|conftest"`
  - **Docs**: N/A

- [x] T034 Verify LIVE_TRADING_ENABLED is still false
  - **Target**: `src/apps/core/config.py`
  - **Expected output**: `LIVE_TRADING_ENABLED: bool = False` unchanged
  - **Test**: `grep "LIVE_TRADING_ENABLED" src/apps/core/config.py`
  - **Docs**: N/A

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately. T002, T003, T004 are parallel.
- **Phase 2 (Connectors)**: Depends on Phase 1 completion. T006, T007 (tests) are parallel. T008, T009 (implementations) depend on their tests.
- **Phase 3 (US1 REST)**: Depends on Phase 2. T011, T012 (tests) are parallel. T013 depends on T011. T014 depends on T012+T013. T015 depends on T014.
- **Phase 4 (US2 WebSocket)**: Depends on Phase 2. Can run in parallel with Phase 3 (different files). T017→T018→T019→T020.
- **Phase 5 (US3 Extensibility)**: Depends on Phase 2. Can run in parallel with Phase 3/4.
- **Phase 6 (US4 Edge Cases)**: Depends on Phase 3 (US1).
- **Phase 7 (Polish)**: Depends on all previous phases. T023–T030, T035 are parallel. T031–T034 are sequential validation.

### User Story Dependencies

- **US1 (P1 — REST)**: Depends on Phase 2 connectors only. No dependency on US2/US3/US4.
- **US2 (P1 — WebSocket)**: Depends on Phase 2 connectors + `binance_ws.py`. No dependency on US1.
- **US3 (P2 — Extensibility)**: Depends on Phase 2 registry. No dependency on US1/US2.
- **US4 (P2 — Edge Cases)**: Depends on US1 service. No dependency on US2/US3.

### Parallel Opportunities

```
Phase 1:  T001 → [T002 | T003 | T004] → T005
Phase 2:  [T006 | T007] → [T008 | T009] → T010
Phase 3:  [T011 | T012] → T013 → T014 → T015  }  can run in
Phase 4:  T016 → T017 → T018 → T019 → T020    }  parallel
Phase 5:  T021                                  }
Phase 7:  [T023 | T024 | T025 | T026 | T027 | T028 | T029 | T030 | T035] → T031 → T032 → T033 → T034
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T005)
2. Complete Phase 2: Connectors (T006–T010)
3. Complete Phase 3: US1 REST endpoints (T011–T015)
4. **STOP and VALIDATE**: 3 REST endpoints work, 12+ tests pass
5. Demo: `curl http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT`

### Full Delivery

1. Setup → Connectors → REST endpoints (MVP)
2. Add WebSocket streaming (US2: T016–T020)
3. Add extensibility proof (US3: T021)
4. Add edge case coverage (US4: T022)
5. Polish: docs, demo, validation (T023–T034)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to user story for traceability
- All connector tests use `httpx.MockTransport` — zero network calls
- All WebSocket manager tests use fake upstream — zero real WebSocket calls
- Phase 1 (backend foundation) tests must remain green at every checkpoint
- No new pip dependencies needed
- No database migrations needed
- `LIVE_TRADING_ENABLED` is never modified

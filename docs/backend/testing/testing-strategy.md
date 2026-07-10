# Testing Strategy — TradingClaw Backend

## Test Pyramid

```
         ╱ Cost Tests ╲
        ╱  Chaos Tests  ╲
       ╱ Contract Tests   ╲
      ╱ Integration Tests   ╲
     ╱    Unit Tests          ╲
    ╱_________________________ ╲
```

| Level | Scope | Speed | Count |
| --- | --- | --- | --- |
| **Unit** | Single function/class | <100ms | High |
| **Integration** | Service + repository | <1s | Medium |
| **Contract** | API response schema | <500ms | Medium |
| **Chaos** | Failure injection | <10s | Low |
| **Cost** | Budget compliance | <30s | Low |

## Coverage Requirements

- **Target**: ≥ 80% line coverage on `src/apps/services/` and `src/apps/api/routes/` (NFR-M-01)
- **Enforced**: Via `pytest-cov` in CI pipeline
- **Excluded**: Test files, config files, migrations

## Test Organization

> For project-wide testing including frontend and Bruno, see [`docs/testing/test-plan.md`](../../testing/test-plan.md).

```
src/apps/tests/
├── conftest.py                              # Shared fixtures (fake repos, JWT helper, async client)
├── test_ml_client.py                        # Backend-mediated ML client DTO mapping and safe states
├── test_ml_routes.py                        # ML Gateway route contracts
├── test_ml_history_routes.py                # Persisted ML history route contracts
├── api/                                     # Route-level tests (FastAPI ASGI transport)
│   ├── test_health_routes.py                # Health endpoint ✅ Phase 1
│   ├── test_auth_routes.py                  # JWT auth validation ✅ Phase 1
│   ├── test_bot_routes.py                   # Bot simulation routes + OpenAPI ✅ Phase 3A
│   ├── test_dashboard_routes.py             # Phase E0 dashboard data contracts
│   ├── test_monitor_routes.py               # Monitor status/alerts routes ✅ Phase 3A
│   ├── test_tutor_routes.py                 # Tutor explanation routes ✅ Phase 3A
│   ├── test_market_data_routes.py           # Market data REST routes ✅ Phase 2
│   ├── test_market_phase_d_routes.py        # Backend D0.1 market contract routes
│   ├── test_binance_sandbox_routes.py       # Binance sandbox REST routes
│   ├── test_binance_sandbox_openapi.py      # Binance sandbox OpenAPI schema assertions
│   ├── test_agent_results_routes.py         # Agent results ingestion routes
│   ├── test_credential_routes.py            # Credential CRUD routes
│   ├── test_profile_routes.py               # Profile CRUD routes
│   └── test_ws_market_routes.py             # WebSocket market data streaming routes
├── core/                                    # Configuration and encryption tests
│   ├── test_app_config.py                   # Application config / settings
│   ├── test_binance_sandbox_config.py       # Sandbox config guards (LIVE_TRADING_ENABLED, TESTNET)
│   └── test_encryption.py                   # Fernet credential encryption correctness
├── db/                                      # Database and migration tests
│   ├── test_provider_purge_migration.py     # Provider purge and LLM token log migration integrity
│   ├── test_market_phase_d_migration.py     # Backend D0.1 market contract migration integrity
│   └── test_ml_result_persistence_migration.py # ML result persistence migration integrity
├── external/                                # Exchange client wrapper tests
│   ├── test_binance_client.py               # Binance REST client ✅ Phase 2
│   ├── test_binance_sandbox_client.py       # Binance Testnet safety guards
│   └── test_binance_ws.py                   # Binance WebSocket wrapper
├── integration/                             # Conditional real-network tests
│   └── test_real_api.py                     # Live Binance Testnet connectivity (skipped by default)
├── security/                                # Security and secret hygiene
│   └── test_secret_hygiene.py               # Scans code/docs/Bruno for leaked secrets
└── services/                                # Service-layer business logic tests
    ├── test_profile_service.py              # Profile CRUD ✅ Phase 1
    ├── test_credential_service.py           # Credential management ✅ Phase 1
    ├── test_bot_engine.py                   # Trailing stop / OCO engine ✅ Phase 3A
    ├── test_simulation_store.py             # In-memory simulation store ✅ Phase 3A
    ├── test_bot_tick_evaluator.py            # Background tick evaluation
    ├── test_bot_sandbox_execution.py         # Bot-triggered sandbox order execution
    ├── test_binance_sandbox_service.py       # Sandbox service (funds, idempotency, orders)
    ├── test_market_data_service.py           # Market data routing & errors ✅ Phase 2
    ├── test_ml_history_service.py            # Sanitized ML history service mapping
    ├── test_websocket_manager.py             # WebSocket streaming, pings, fallback ✅ Phase 2
    ├── test_agent_result_service.py          # Agent result ingestion service
    ├── test_monitor_service.py               # Monitor alerts and status service
    └── test_tutor_service.py                 # Tutor explanation service
```

Future/planned test files (not yet implemented):
- `test_smart_orders.py` — smart order lifecycle; not Phase 3A
- `test_orders.py` — order execution guards; not Phase 3A
- `test_gemini_llm_client.py` - server-side Gemini client tests
- `test_agent_orchestrator.py` — fallback chain tests; not Phase 3A
- `test_quota_service.py` — cost governance tests; not Phase 3A
- `test_signal_explanations.py` — XAI tests; not Phase 3A
- `test_balances_invariant.py` — balance tests; not Phase 3A
- `test_semantic_cache.py` — cache tests; not Phase 3A

## Phase 3A Bot Engine Simulation Tests

Phase 3A tests are limited to in-memory backend simulation behavior. They must not require exchange credentials, database migrations, real exchange calls, LangChain, LangGraph, Groq, or any LLM provider.

Implemented Phase 3A test files:

- `src/apps/tests/services/test_bot_engine.py`
- `src/apps/tests/services/test_simulation_store.py`
- `src/apps/tests/api/test_bot_routes.py`
- `src/apps/tests/api/test_monitor_routes.py`
- `src/apps/tests/api/test_tutor_routes.py`

The Phase 3A test slice covers 63 tests in this implementation. It includes pure engine tests, direct store tests, route contract tests, OpenAPI assertions, and scope-boundary audits.

Required remediation checks:

- owner-scoped tutor alert explanation with `test_tutor_alert_cross_user_404`
- monitor component contract for 'bot_engine', 'bot_tick_evaluator', 'websocket_manager', 'market_data_service', and 'backend'
- monitor alert ordering and default limit 50
- trailing-distance greater than entry price rejected
- zero price rejected
- STOPPED simulations ignore later ticks
- OpenAPI includes all 7 Phase 3A endpoints, tags, and response schemas
- scope audits for no order execution, no credential decryption, no LLM imports/dependencies, and no `src/db` migration changes

## Fixture Patterns

### Fake Repository

```python
class FakeUserProfileRepository:
    def __init__(self):
        self.data = {}

    async def get_by_user_id(self, user_id: UUID) -> dict | None:
        return self.data.get(str(user_id))
```

### Fake Exchange Client

```python
class FakeBinanceClient:
    async def get_ticker(self, symbol: str) -> Ticker:
        return Ticker(symbol=symbol, price=Decimal("67000.00"), ...)
```

## Migration Testing

Migration testing applies to existing database schema only. Phase 3A must not add `src/db` migrations or table changes.

Implemented static migration integrity tests:

- `src/apps/tests/db/test_provider_purge_migration.py`
- `src/apps/tests/db/test_market_phase_d_migration.py`
- `src/apps/tests/db/test_ml_result_persistence_migration.py`

Ephemeral Postgres migration replay is still planned and not yet implemented.

> File `test_migrations.py` chưa được implement. Sẽ thực hiện khi có ephemeral Postgres trong CI.

`src/apps/tests/test_migrations.py`:

1. Drop all tables in an ephemeral Postgres
2. Apply `src/db/001_backend_tables.sql`
3. Apply `src/db/002_v1_schema.sql`
4. Assert all expected tables exist
5. Assert RLS is enabled on user-owned tables
6. Assert key indexes are present
7. Attempt illegal inserts to verify constraints

## Gemini LLM Testing

Active backend LLM tests are offline and deterministic. They must not require a
real Gemini key, and they must not introduce OpenAI, OpenRouter, Groq, LangChain,
LangGraph, or browser-side LLM configuration.

Required checks:

- `src/apps/tests/services/test_gemini_llm_client.py` verifies the Gemini
  `generateContent` request shape, no `Authorization` header, and token usage
  recording from `usageMetadata`.
- `src/apps/tests/services/test_tutor_feedback_service.py` verifies Gemini JSON
  parsing and deterministic fallback.
- `src/apps/tests/api/test_ml_routes.py` verifies optional composite signal
  narration uses the app-scoped Gemini client when `use_llm=true`.
- `src/apps/tests/security/test_secret_hygiene.py` verifies frontend artifacts do
  not expose `VITE_GEMINI_*` or browser-side LLM provider config.

## Unit Test References

- All test files under `src/apps/tests/`
- Run: `pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing`

## Binance Sandbox Tests

The Binance sandbox feature adds offline tests for:

- Testnet URL enforcement and `LIVE_TRADING_ENABLED=false` defaults.
- Mocked `python-binance` wrapper behavior.
- Candle validation, `BTCUSDT` allow-list acceptance, and `VNM` rejection.
- Virtual balances, Market orders, Limit orders, idempotency, and insufficient funds.
- FastAPI route behavior and OpenAPI schema coverage.
- Lightweight ASGI route timing for `/api/v1/candles` and `/api/v1/balances` with mocked exchange calls.
- Bruno collection secret scans and variable checks.

## Demo Procedure

1. Run full test suite: `pytest src/apps/tests/ -v`
2. Check coverage: `pytest --cov=src/apps --cov-report=html`
3. Open `htmlcov/index.html` to review coverage report

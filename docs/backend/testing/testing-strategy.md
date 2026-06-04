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

```
src/apps/tests/
├── conftest.py                 # Shared fixtures (fake repos, JWT helper, async client)
├── test_health.py              # Health endpoint tests ✅ Phase 1
├── test_auth.py                # JWT auth tests ✅ Phase 1
├── test_profiles.py            # Profile CRUD tests ✅ Phase 1
├── test_agent_results.py       # Agent ingestion/retrieval tests ✅ Phase 1
├── test_credentials.py         # Credential encryption tests ✅ Phase 1
├── test_binance_client.py      # Binance REST connector tests ✅ Phase 2
├── test_binance_sandbox_client.py # Binance Testnet safety tests
├── test_market_data_service.py # Market data service routing & errors ✅ Phase 2
├── test_market_data_routes.py  # Market data REST route tests ✅ Phase 2
├── test_websocket_manager.py   # WebSocket streaming, pings & fallback tests ✅ Phase 2
├── test_smart_orders.py        # Future/planned smart order lifecycle tests; not Phase 3A
├── test_orders.py              # Future/planned order execution guard tests; not Phase 3A
├── test_llm_providers.py       # Future/planned LLM provider tests; not Phase 3A
├── test_agent_orchestrator.py  # Future/planned fallback chain tests; not Phase 3A
├── test_quota_service.py       # Future/planned cost governance tests; not Phase 3A
├── test_migrations.py          # Existing schema migration tests; Phase 3A adds no migrations
├── test_signal_explanations.py # Future/planned XAI tests; not Phase 3A
├── test_balances_invariant.py  # Future/planned balance tests; not Phase 3A
└── test_semantic_cache.py      # Future/planned cache tests; not Phase 3A
```

## Phase 3A Bot Engine Simulation Tests

Phase 3A tests are limited to in-memory backend simulation behavior. They must not require exchange credentials, database migrations, real exchange calls, LangChain, LangGraph, Groq, or any LLM provider.

Implemented Phase 3A test files:

- `src/apps/tests/test_bot_engine.py`
- `src/apps/tests/test_simulation_store.py`
- `src/apps/tests/test_bot_routes.py`
- `src/apps/tests/test_monitor_routes.py`
- `src/apps/tests/test_tutor_routes.py`

## Spec 014 AI Signals and News Tests

Spec 014 unit and route tests are offline and deterministic. External Kronos,
LLM, Vietstock, Reuters, Twitter/X, Reddit, and exchange execution calls are
replaced by local fakes or injected service state in unit tests only.

Spec 014 acceptance/demo validation also requires a real-provider run. That run
must fetch recent market data and news/social items through configured providers,
persist source metadata, and prove the Dashboard/API output is not sourced from
mock, fixture, seed, or demo content. Provider credentials must never appear in
test output, logs, browser state, or fixtures.

Added test files:

- `src/apps/tests/services/test_kronos_signal_service.py`
- `src/apps/tests/services/test_signal_explainer_service.py`
- `src/apps/tests/services/test_signal_order_service.py`
- `src/apps/tests/services/test_news_crawler_service.py`
- `src/apps/tests/services/test_news_dedup_service.py`
- `src/apps/tests/services/test_news_summary_service.py`
- `src/apps/tests/api/test_signal_routes.py`
- `src/apps/tests/api/test_news_routes.py`

Frontend dashboard coverage is under `src/web/src/features/dashboard/` and
checks shared API client usage, chart marker states, explanation fallback copy,
sandbox order preview dialog behavior, and morning briefing labels.

The Phase 3A test slice covers 63 tests in this implementation. It includes pure engine tests, direct store tests, route contract tests, OpenAPI assertions, and scope-boundary audits.

Required Spec 014 real-provider checks:

- signal snapshots include provider name, source timestamp, ingestion timestamp, and live source mode
- news summaries include source attribution and exclude fixture/mock/demo items in normal runtime mode
- missing or stale provider data returns unavailable/limited-data states instead of fabricated content
- provider-contract/integration tests can be skipped only when the required provider credentials are absent, and skipped runs must not count as acceptance/demo validation

Required remediation checks:

- owner-scoped tutor alert explanation with `test_tutor_alert_cross_user_404`
- monitor component contract for `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`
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

Migration testing applies to existing Phase 1-2 database schema only. Phase 3A must not add `src/db` migrations or table changes.

`src/apps/tests/test_migrations.py`:

1. Drop all tables in an ephemeral Postgres
2. Apply `src/db/001_backend_tables.sql`
3. Apply `src/db/002_v1_schema.sql`
4. Assert all expected tables exist
5. Assert RLS is enabled on user-owned tables
6. Assert key indexes are present
7. Attempt illegal inserts to verify constraints

## LLM Testing - Future / Out of Scope for Phase 3A

LLM provider tests are future/planned only. Phase 3A does not call Groq, OpenRouter, Gemini, OpenAI, LangChain, LangGraph, or any LLM provider.

### VCR Cassettes

Future LLM phases may record provider responses and replay them in tests:

```python
@vcr.use_cassette("cassettes/groq_insight.yaml")
async def test_groq_insight():
    result = await groq_provider.complete(prompt="...")
    assert result.provider == "groq"
```

### Chaos Testing

Future LLM phases may simulate provider failures:

```python
async def test_fallback_on_groq_failure():
    fake_groq = FakeProvider(raises=TimeoutError)
    orchestrator = AgentOrchestrator(providers=[fake_groq, real_openrouter])
    result = await orchestrator.complete(prompt="...")
    assert result.provider == "openrouter"
```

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

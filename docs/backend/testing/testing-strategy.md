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
├── test_vndirect_client.py     # VNDirect REST connector tests ✅ Phase 2
├── test_market_data_service.py # Market data service routing & errors ✅ Phase 2
├── test_market_data_routes.py  # Market data REST route tests ✅ Phase 2
├── test_websocket_manager.py   # WebSocket streaming, pings & fallback tests ✅ Phase 2
├── test_smart_orders.py        # Smart order lifecycle tests (Phase 2)
├── test_orders.py              # Order execution guard tests (Phase 2)
├── test_llm_providers.py       # LLM provider VCR tests (Phase 2)
├── test_agent_orchestrator.py  # Fallback chain tests (Phase 2)
├── test_quota_service.py       # Cost governance tests (Phase 2)
├── test_migrations.py          # Schema migration tests (Phase 2)
├── test_signal_explanations.py # XAI 1-1 relationship tests (Phase 2)
├── test_balances_invariant.py  # Balance constraint tests (Phase 2)
└── test_semantic_cache.py      # Cache TTL and hit tests (Phase 2)
```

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

`src/apps/tests/test_migrations.py`:

1. Drop all tables in an ephemeral Postgres
2. Apply `src/db/001_backend_tables.sql`
3. Apply `src/db/002_v1_schema.sql`
4. Assert all expected tables exist
5. Assert RLS is enabled on user-owned tables
6. Assert key indexes are present
7. Attempt illegal inserts to verify constraints

## LLM Testing

### VCR Cassettes

Record real LLM responses and replay in tests:

```python
@vcr.use_cassette("cassettes/groq_insight.yaml")
async def test_groq_insight():
    result = await groq_provider.complete(prompt="...")
    assert result.provider == "groq"
```

### Chaos Testing

Simulate provider failures:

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

## Demo Procedure

1. Run full test suite: `pytest src/apps/tests/ -v`
2. Check coverage: `pytest --cov=src/apps --cov-report=html`
3. Open `htmlcov/index.html` to review coverage report

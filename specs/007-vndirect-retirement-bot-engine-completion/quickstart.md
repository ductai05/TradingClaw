# Quickstart: VNDirect Retirement and Bot Engine Completion

## Prerequisites

```env
LIVE_TRADING_ENABLED=false
BINANCE_USE_TESTNET=true
BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision
```

Use placeholder credentials only in local examples. Do not commit `.env`.

## 1. Apply Migration in a Local Database

Expected migration:

```text
src/db/004_vndirect_purge_and_llm_token_logs.sql
```

Before applying, confirm no active rows still use VNDirect:

```sql
select 'exchange_credentials' as table_name, count(*) from public.exchange_credentials where exchange_name = 'vndirect'
union all
select 'market_data_snapshots', count(*) from public.market_data_snapshots where provider = 'vndirect'
union all
select 'smart_orders', count(*) from public.smart_orders where exchange = 'vndirect'
union all
select 'portfolio_balances', count(*) from public.portfolio_balances where exchange = 'vndirect'
union all
select 'portfolio_snapshots', count(*) from public.portfolio_snapshots where exchange = 'vndirect'
union all
select 'orders', count(*) from public.orders where exchange = 'vndirect'
union all
select 'assets', count(*) from public.assets where exchange = 'vndirect'
union all
select 'balances', count(*) from public.balances where exchange = 'vndirect';
```

The migration should fail if any count is greater than zero.

## 2. Start Backend

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

## 3. Verify VNDirect Rejection

```bash
curl -i http://localhost:8000/api/v1/market-data/vndirect/ticker/VNM
```

Expected:

- HTTP 400 or 422
- Stable error body
- No `provider_retired` code

```bash
curl -i -X PUT http://localhost:8000/api/v1/credentials/vndirect \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"api_key":"<placeholder>","secret_key":"<placeholder>","key_label":"demo"}'
```

Expected:

- HTTP 400 or 422
- No credential row written

## 4. Verify Streaming Bot Evaluation

Create a trailing stop simulation with sandbox execution intent:

```bash
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "simulation_type": "trailing_stop",
    "symbol": "BTCUSDT",
    "config": {
      "entry_price": "50000.00",
      "trailing_distance": "2000.00"
    },
    "execution_intent": {
      "enabled": true,
      "side": "SELL",
      "type": "MARKET",
      "quantity": "0.001"
    }
  }' | python -m json.tool
```

Use the local test harness or a mocked WebSocket tick publisher to emit:

```json
{"symbol":"BTCUSDT","provider":"binance","price":"53000.00","timestamp":"2026-06-01T00:00:01Z"}
```

Then emit:

```json
{"symbol":"BTCUSDT","provider":"binance","price":"50900.00","timestamp":"2026-06-01T00:00:02Z"}
```

Expected:

- Simulation status becomes `TRIGGERED`.
- One alert is emitted.
- One sandbox order call is made through `BinanceSandboxService.create_sandbox_order()`.
- Replaying the same trigger tick does not create a second order.

## 5. Verify LLM Token Logging With Fake Provider

Use a test route or fake provider adapter that records:

```json
{
  "model_name": "llama-3.1-70b-versatile",
  "prompt_tokens": 100,
  "completion_tokens": 50
}
```

Expected database row:

```sql
select model_name, prompt_tokens, completion_tokens, total_tokens, cost
from public.llm_token_logs
where user_id = '<current-user-id>'
order by timestamp desc
limit 1;
```

Expected:

- `total_tokens = 150`
- `cost >= 0`
- no prompt text
- no completion text
- no provider secret

## 6. Run Validation

```bash
python -m pytest src/apps/tests/api/test_market_data_routes.py -v
python -m pytest src/apps/tests/services/test_bot_tick_evaluator.py -v
python -m pytest src/apps/tests/services/test_llm_usage_logging.py -v
python -m pytest src/apps/tests/db/test_provider_purge_migration.py -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
python -m pytest src/apps/tests/ -v
```

Run safety scans:

```bash
rg -n "VNDirect|vndirect|vndirect_client|VNDirectClient|provider_retired|retired provider" src/apps --glob '!src/apps/tests/**' docs/backend bruno .env.example
rg -n "api\.binance\.com|stream\.binance\.com|finfo-api" src/apps --glob '!src/apps/tests/**' docs/backend bruno .env.example
```

Expected:

- No active retired-provider connector import in `src/apps`.
- Non-Testnet hosts appear only in negative tests.

Allowed negative unit-test references:

- `src/apps/tests/api/test_market_data_routes.py`
- `src/apps/tests/services/test_credentials.py`

Validation recorded during implementation:

- `python -m pytest src/apps/tests/ -q`: 260 passed, 1 skipped, 2 deprecation warnings.
- Health-only Bruno check against FastAPI on port 8001: passed.
- Full Bruno recursive run: blocked by sanitized placeholder environment values and missing local service credentials, with 1 request passed and 23 failed. This is expected until a local developer supplies non-committed environment values.

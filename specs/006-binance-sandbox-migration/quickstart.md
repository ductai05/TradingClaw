# Quickstart: Unified Binance Sandbox Integration

## Prerequisites

1. Backend dependencies installed from `requirements.txt`.
2. Supabase auth available for a local JWT.
3. `LIVE_TRADING_ENABLED=false`.
4. `BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision`.
5. A Binance Spot Testnet API key and secret stored through the backend credential API as `binance_testnet`.

Do not put real API secrets into Bruno files, docs, or committed environment files.

## Start Backend

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Open Swagger UI:

```text
http://localhost:8000/docs
```

## Store Binance Testnet Credential

```bash
export JWT="<supabase_access_token>"

curl -s -X PUT http://localhost:8000/api/v1/credentials/binance_testnet \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"api_key":"<binance-testnet-api-key>","secret_key":"<binance-testnet-secret-key>","key_label":"binance-testnet"}' \
  | python -m json.tool
```

Expected: response contains metadata only. It must not contain `api_key` or `secret_key`.

## Fetch Candles

```bash
curl -s "http://localhost:8000/api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20" \
  | python -m json.tool
```

Expected:

- `source` is `binance_testnet`
- `candles` contains normalized candle objects
- no request is made to Binance mainnet

## View Balances

```bash
curl -s http://localhost:8000/api/v1/balances \
  -H "Authorization: Bearer ${JWT}" \
  | python -m json.tool
```

Expected:

- `account_mode` is `sandbox`
- balances are virtual Binance Testnet balances
- no raw credential fields appear

## Place Market Order

```bash
curl -s -X POST http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","side":"BUY","type":"MARKET","quote_order_qty":"25.00","client_order_id":"demo-market-001"}' \
  | python -m json.tool
```

Expected: response `source` is `binance_testnet` and order is sandbox-only.

## Place Limit Order

```bash
curl -s -X POST http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","side":"BUY","type":"LIMIT","quantity":"0.001","price":"50000.00","time_in_force":"GTC","client_order_id":"demo-limit-001"}' \
  | python -m json.tool
```

Expected: response `source` is `binance_testnet` and no live order is possible.

## Bruno Manual Verification

1. Open `bruno/TradingClaw API` in Bruno.
2. Select the `local` environment.
3. Set `jwt` locally in Bruno. Do not commit it.
4. Run:
   - `Binance Sandbox/Get Candles`
   - `Binance Sandbox/Get Balances`
   - `Binance Sandbox/Post Market Order`
   - `Binance Sandbox/Post Limit Order`
   - `Binance Sandbox/Unsupported Symbol Rejected`

## Automated Verification

```bash
python -m pytest src/apps/tests/core/test_binance_sandbox_config.py -v
python -m pytest src/apps/tests/external/test_binance_sandbox_client.py -v
python -m pytest src/apps/tests/services/test_binance_sandbox_service.py -v
python -m pytest src/apps/tests/api/test_binance_sandbox_routes.py -v
python -m pytest src/apps/tests/api/test_binance_sandbox_openapi.py -v
python -m pytest src/apps/tests/ -v
```

## Safety Checks

```bash
rg -n "api.binance.com|stream.binance.com|finfo-api.vndirect.com.vn" src/apps specs/006-binance-sandbox-migration docs/backend bruno
rg -n "api_key|secret_key|JWT|FERNET|CREDENTIAL" bruno docs/backend specs/006-binance-sandbox-migration
rg -n "backend/app|backend/migrations" src/apps src/db specs/006-binance-sandbox-migration
```

Interpretation:

- Mainnet or VN Direct URLs may appear only in tests or docs as rejected examples.
- No real secret values may appear.
- No new backend code may use forbidden paths.

## Implementation Record

Recorded on 2026-05-29 after implementation.

### Files Changed

- Core backend: `src/apps/core/config.py`, `src/apps/main.py`, `src/apps/api/routes/binance_sandbox.py`, `src/apps/api/routes/credentials.py`, `src/apps/api/routes/market_data.py`
- Service and adapter code: `src/apps/services/binance_sandbox_service.py`, `src/apps/services/credential_service.py`, `src/apps/services/market_data_service.py`, `src/apps/external/binance_sandbox_client.py`, `src/apps/external/vndirect_client.py`
- Schemas: `src/apps/schemas/binance_sandbox.py`, `src/apps/schemas/credentials.py`
- Database script: `src/db/003_allow_binance_testnet_credentials.sql`
- Environment and dependencies: `.env.example`, `requirements.txt`

### Docs Updated

- `docs/backend/README.md`
- `docs/backend/getting-started.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/api/data-contracts.md`
- `docs/backend/services/binance-sandbox.md`
- `docs/backend/services/connectors.md`
- `docs/backend/deployment/environment-variables.md`
- `docs/backend/testing/testing-strategy.md`
- `docs/backend/testing/demo-guide.md`

### Tests Added or Updated

- `src/apps/tests/core/test_binance_sandbox_config.py`
- `src/apps/tests/external/test_binance_sandbox_client.py`
- `src/apps/tests/services/test_binance_sandbox_service.py`
- `src/apps/tests/api/test_binance_sandbox_routes.py`
- `src/apps/tests/api/test_binance_sandbox_openapi.py`
- `src/apps/tests/services/test_credentials.py`
- `src/apps/tests/services/test_market_data_service.py`
- `src/apps/tests/api/test_market_data_routes.py`
- `src/apps/tests/integration/test_real_api.py`

### Demo Added

- Bruno local environment: `bruno/TradingClaw API/environments/local.yml`
- Bruno requests under `bruno/TradingClaw API/Binance Sandbox/`:
  - `Get Candles.bru`
  - `Get Balances.bru`
  - `Post Market Order.bru`
  - `Post Limit Order.bru`
  - `Unsupported Symbol Rejected.bru`

### Validation Commands

```bash
python -m pytest src/apps/tests/core/test_binance_sandbox_config.py -q
python -m pytest src/apps/tests/external/test_binance_sandbox_client.py -q
python -m pytest src/apps/tests/services/test_binance_sandbox_service.py -q
python -m pytest src/apps/tests/api/test_binance_sandbox_routes.py src/apps/tests/api/test_binance_sandbox_openapi.py -q
python -m pytest src/apps/tests/services/test_credentials.py src/apps/tests/services/test_market_data_service.py src/apps/tests/api/test_market_data_routes.py -q
python -m pytest src/apps/tests/ -v
rg -n "backend/app|backend/migrations" specs/006-binance-sandbox-migration src/apps src/db bruno docs/backend
rg -n "https://api\.binance\.com|https://stream\.binance\.com|https://finfo-api\.vndirect\.com\.vn" src/apps src/db bruno docs/backend specs/006-binance-sandbox-migration
rg -n '(?i)(api[_-]?key|secret[_-]?key|jwt|token)\s*[:=]\s*['"'"'\"]?[A-Za-z0-9_-]{24,}' bruno docs/backend specs/006-binance-sandbox-migration src/apps
```

### Validation Results

- Full backend suite: `255 passed, 2 skipped, 3 warnings`.
- The two skipped tests are opt-in real-provider integration checks gated by `RUN_EXTERNAL_INTEGRATION_TESTS=1`.
- Secret-pattern scan returned no matches.
- Forbidden-path scan contains only policy references, docs migration history, and tests asserting those paths are not used by feature code.
- Live-provider URL scan contains only rejected examples, legacy documentation values, and opt-in integration tests. New sandbox runtime code validates exact use of `https://testnet.binance.vision`.

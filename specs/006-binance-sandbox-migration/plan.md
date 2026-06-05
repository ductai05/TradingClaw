# Implementation Plan: Unified Binance Sandbox Integration & Legacy API Migration

**Branch**: `006-binance-sandbox-migration` | **Date**: 2026-05-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-binance-sandbox-migration/spec.md`

## Summary

Implement a dedicated Binance Testnet sandbox surface under the existing FastAPI backend. The feature adds a `python-binance` based wrapper inside `src/apps`, exposes canonical `/api/v1/candles`, `/api/v1/balances`, and `/api/v1/orders` endpoints, and migrates legacy exchange behavior so Binance-compatible candle paths use the sandbox service while VN Direct paths return a documented retired-provider response. Live trading remains blocked by default and by design.

## Technical Context

**Language/Version**: Python 3.12+

**Primary Dependencies**: FastAPI, Pydantic v2, pytest, pytest-asyncio, httpx test fixtures, `python-binance>=1.0.19,<2.0`

**Storage**: Existing Supabase `exchange_credentials` table, plus one migration under `src/db` to add `binance_testnet` as a credential namespace. No sandbox order-history table in this feature.

**Testing**: pytest unit tests, FastAPI route tests through httpx ASGI transport, OpenAPI schema assertions, safety audits, and mocked `python-binance` clients.

**Target Platform**: TradingClaw backend service running locally or in deployed API environments.

**Project Type**: Backend service

**Performance Goals**:

- Candle and balance route overhead under 300 ms excluding Binance Testnet network latency.
- Unit tests remain offline and deterministic.
- OpenAPI schema generated without runtime external calls.

**Constraints**:

- External exchange HTTP calls for this feature must target only `https://testnet.binance.vision`.
- `LIVE_TRADING_ENABLED=false` remains the default and does not unlock live behavior for this feature.
- No raw API keys, secret keys, JWTs, Fernet keys, exchange credentials, or signed request payloads in responses, logs, docs, or Bruno files.
- Unit tests must mock `python-binance`; no default test may call Binance Testnet, Binance mainnet, or VN Direct.

**Scale/Scope**:

- One authenticated user request maps to one Binance Testnet credential namespace, `binance_testnet`.
- Supports historical candles, virtual sandbox balances, and Spot `MARKET` and `LIMIT` orders only.
- Legacy compatibility covers existing market-data paths enough to prevent unsafe external calls.

**Trading Safety**: This is sandbox-only. `LIVE_TRADING_ENABLED=false` stays default. Even if set to true, the new service refuses non-testnet hosts and cannot route to live Binance.

**Secret Handling**: Secrets remain encrypted at rest in the existing credential store. Internal decryption is limited to the sandbox service call boundary. Raw values are never returned, logged, committed, or written into Bruno files.

**FastAPI/OpenAPI Contract**: Add Pydantic request, response, error, balance, candle, and order schemas. Routes use `response_model`, explicit error responses, summaries, descriptions, auth dependencies for balances and orders, and examples stating Binance Testnet-only behavior.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | New schemas, services, external wrapper, routes, and tests are under `src/apps` |
| Database scripts under `src/db` | PASS | New credential namespace migration planned as `src/db/003_allow_binance_testnet_credentials.sql` |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Config default remains false; sandbox service does not treat true as live permission |
| No raw secrets exposed | PASS | Credentials are decrypted only inside service boundary; response/log/docs/Bruno audit included |
| Unit tests planned | PASS | External wrapper, service, route, config, migration, and safety tests planned |
| FastAPI OpenAPI docs planned | PASS | OpenAPI contract assertions planned for all three canonical endpoints |
| Backend docs update planned | PASS | `docs/backend` endpoint, connector, env, testing, and demo docs updated |
| Demo or minimal runnable example planned | PASS | `quickstart.md`, demo-guide update, and Bruno collection planned |

## Architecture and Architecture Guidelines

### Layered Shape

```text
FastAPI routes
  -> BinanceSandboxService
    -> CredentialService internal decrypt helper
    -> BinanceSandboxClient wrapper
      -> python-binance Client or AsyncClient
        -> https://testnet.binance.vision only
```

### Service Boundaries

- `src/apps/external/binance_sandbox_client.py` is the only module allowed to touch `python-binance`.
- `src/apps/services/binance_sandbox_service.py` owns request validation that depends on user context, virtual-fund checks, idempotency behavior, legacy migration mapping, and normalization into API schemas.
- `src/apps/api/routes/binance_sandbox.py` owns HTTP concerns only: auth dependencies, request parsing, OpenAPI metadata, and exception mapping.
- `src/apps/schemas/binance_sandbox.py` owns all request and response models for candles, balances, orders, and structured errors.
- Existing `market_data` routes may delegate to `BinanceSandboxService` for Binance compatibility and must return a retired-provider response for VN Direct without calling VN Direct.

### Binance Testnet Guard

All sandbox clients must validate configuration before any outbound call:

- Allowed base URL: `https://testnet.binance.vision`
- Disallowed examples: `https://api.binance.com`, `https://stream.binance.com:9443`, `https://finfo-api.vndirect.com.vn`, any empty URL, any non-HTTPS URL
- `python-binance` must be initialized with testnet behavior and an explicit post-init guard must verify the resolved API base URL is Testnet.
- Tests must assert a non-Testnet URL fails before the wrapper can call the underlying client.

### Symbol Validation Strategy

Use a two-stage Binance Testnet symbol validation strategy:

1. Request validation normalizes symbols to uppercase and enforces Binance Spot-style syntax with `^[A-Z0-9]{5,20}$`. This rejects legacy equity symbols such as `VNM` before any provider call.
2. Service validation checks the normalized symbol against a Testnet symbol allow-list loaded from Binance Testnet `exchangeInfo` through `BinanceSandboxClient.get_exchange_symbols()` and cached in process. If Testnet symbol metadata is unavailable, fail closed with a structured provider-unavailable response rather than falling back to mainnet, VN Direct, or a permissive accept-all mode.

Tests must prove `BTCUSDT` is accepted when present in the mocked Testnet symbol set and `VNM` is rejected before `get_klines()` can call the provider.

### Credential Strategy

Use a new credential namespace, `binance_testnet`, rather than reusing `binance`.

Rationale:

- Testnet keys and mainnet keys are different credentials.
- A separate namespace prevents users from accidentally storing or reusing live credentials for sandbox order flows.
- The required database change is a narrow check-constraint update under `src/db`.

### Legacy API Migration Strategy

- Keep legacy route files and unrelated legacy integration files for compatibility, but remove active VN Direct external calls from the request paths governed by this sandbox feature.
- Map `GET /api/v1/market-data/binance/ohlcv/{symbol}` to the same service logic as `GET /api/v1/candles`.
- For legacy Binance assets and ticker paths, either delegate to `BinanceSandboxService` if included in implementation or return a documented migration response if excluded by tasks.
- For migrated legacy VN Direct market-data paths, return a structured retired-provider response before dispatch. Do not instantiate or call `VNDirectClient` from those migrated paths.
- Preserve `src/apps/external/vndirect_client.py`, existing VN Direct tests, and unrelated compatibility registrations unless a separate approved feature explicitly removes them.

## Files to Modify, Add, and Delete

### Modify

| Path | Change |
| --- | --- |
| `requirements.txt` | Add `python-binance>=1.0.19,<2.0` |
| `.env.example` | Add `BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision`; keep `LIVE_TRADING_ENABLED=false`; no real keys |
| `src/apps/core/config.py` | Add `BINANCE_TESTNET_BASE_URL` default and helper validation for Testnet URL |
| `src/apps/main.py` | Create and attach `binance_sandbox_service`; include `binance_sandbox_router` under `API_PREFIX`; ensure migrated sandbox paths do not call VN Direct while preserving unrelated legacy VN Direct compatibility wiring |
| `src/apps/api/routes/credentials.py` | Allow `binance_testnet` credential namespace |
| `src/apps/schemas/credentials.py` | Keep masked responses; add docs/examples if needed for `binance_testnet` |
| `src/apps/services/credential_service.py` | Add internal-only decrypt helper for sandbox service use; never expose raw values |
| `src/apps/api/routes/market_data.py` | Route legacy Binance candle path to sandbox service; return retired-provider response for VN Direct paths |
| `src/apps/services/market_data_service.py` | Add compatibility delegation or reduce dependency on retired VN Direct behavior |
| `docs/backend/api/endpoints.md` | Document `/candles`, `/balances`, `/orders`, legacy migration behavior, and auth |
| `docs/backend/api/data-contracts.md` | Add candle, balance, order, fill, and error response contracts |
| `docs/backend/services/connectors.md` | Replace mainnet Binance/VN Direct implementation guidance for this feature with Testnet-only sandbox rules |
| `docs/backend/deployment/environment-variables.md` | Add `BINANCE_TESTNET_BASE_URL` and keep safety default clear |
| `docs/backend/testing/testing-strategy.md` | Add pytest and OpenAPI verification scope |
| `docs/backend/testing/demo-guide.md` | Add Bruno and curl sandbox demos |
| `AGENTS.md` | Point Spec Kit context to this plan |
| `bruno/TradingClaw API/opencollection.yml` | Ensure collection metadata remains valid |
| `bruno/TradingClaw API/environments/auth.yml` | Keep or replace with local environment variables without secrets |

### New

| Path | Purpose |
| --- | --- |
| `src/apps/schemas/binance_sandbox.py` | Pydantic request, response, and error models |
| `src/apps/external/binance_sandbox_client.py` | `python-binance` wrapper and Testnet URL guard |
| `src/apps/services/binance_sandbox_service.py` | User-scoped sandbox use cases and normalization |
| `src/apps/api/routes/binance_sandbox.py` | Canonical `/candles`, `/balances`, `/orders` routes |
| `src/apps/tests/core/test_binance_sandbox_config.py` | Test Testnet URL defaults and fail-closed behavior |
| `src/apps/tests/external/test_binance_sandbox_client.py` | Mocked `python-binance` wrapper tests |
| `src/apps/tests/services/test_binance_sandbox_service.py` | Candle, balance, order, idempotency, and safety service tests |
| `src/apps/tests/api/test_binance_sandbox_routes.py` | Route behavior, auth, and structured error tests |
| `src/apps/tests/api/test_binance_sandbox_openapi.py` | OpenAPI schema contract tests |
| `src/db/003_allow_binance_testnet_credentials.sql` | Extend exchange credential check constraints to include `binance_testnet` |
| `docs/backend/services/binance-sandbox.md` | Dedicated sandbox service documentation |
| `bruno/TradingClaw API/Binance Sandbox/Get Candles.bru` | Bruno candle request |
| `bruno/TradingClaw API/Binance Sandbox/Get Balances.bru` | Bruno balance request |
| `bruno/TradingClaw API/Binance Sandbox/Post Market Order.bru` | Bruno Market order request |
| `bruno/TradingClaw API/Binance Sandbox/Post Limit Order.bru` | Bruno Limit order request |
| `bruno/TradingClaw API/Binance Sandbox/Unsupported Symbol Rejected.bru` | Bruno invalid request proving legacy symbols such as `VNM` are rejected locally |
| `bruno/TradingClaw API/environments/local.yml` | Local Bruno variables without real secrets |

### Delete

No source files are deleted in this plan. Legacy files remain as compatibility entry points until implementation proves no existing tests or docs depend on them. VN Direct active external access is retired by route/service behavior for migrated sandbox paths first, not by deleting files or globally disabling unrelated legacy compatibility.

## Project Structure

### Documentation (this feature)

```text
specs/006-binance-sandbox-migration/
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- openapi.yaml
`-- tasks.md
```

### Source Code (repository root)

```text
src/apps/
|-- api/routes/
|   |-- binance_sandbox.py
|   `-- market_data.py
|-- core/
|   `-- config.py
|-- external/
|   `-- binance_sandbox_client.py
|-- schemas/
|   |-- binance_sandbox.py
|   `-- credentials.py
|-- services/
|   |-- binance_sandbox_service.py
|   |-- credential_service.py
|   `-- market_data_service.py
`-- tests/
    |-- api/
    |   |-- test_binance_sandbox_openapi.py
    |   `-- test_binance_sandbox_routes.py
    |-- core/
    |   `-- test_binance_sandbox_config.py
    |-- external/
    |   `-- test_binance_sandbox_client.py
    `-- services/
        `-- test_binance_sandbox_service.py

src/db/
`-- 003_allow_binance_testnet_credentials.sql

docs/backend/
|-- api/
|-- deployment/
|-- services/
`-- testing/
```

**Structure Decision**: Backend application changes stay under `src/apps`; the only database artifact is under `src/db`; Bruno files remain under the existing repo-local `bruno/TradingClaw API` collection.

## Data and Flow Design

### Candle Flow

1. `GET /api/v1/candles` validates symbol, interval, time bounds, and limit.
2. Route calls `BinanceSandboxService.get_candles`.
3. Service calls `BinanceSandboxClient.get_klines`.
4. Client calls Binance Testnet through `python-binance`.
5. Service normalizes provider arrays into `Candle` models with source metadata.

### Balance Flow

1. `GET /api/v1/balances` requires JWT user context.
2. Service loads `binance_testnet` credential for the user.
3. Credential service decrypts only inside the backend process.
4. Client calls Testnet account balances.
5. Service returns masked, virtual-fund balance models.

### Order Flow

1. `POST /api/v1/orders` requires JWT user context.
2. Request model accepts only `MARKET` and `LIMIT` Spot orders.
3. Service validates idempotency key, symbol, quantity, and limit price rules.
4. Service checks virtual balances when available.
5. Client places Testnet Spot order with `newClientOrderId`.
6. Response is normalized and labeled `sandbox`.

## Verification Plan

### Automated Pytest Verification

Run these as the implementation validation suite:

```bash
python -m pytest src/apps/tests/core/test_binance_sandbox_config.py -v
python -m pytest src/apps/tests/external/test_binance_sandbox_client.py -v
python -m pytest src/apps/tests/services/test_binance_sandbox_service.py -v
python -m pytest src/apps/tests/api/test_binance_sandbox_routes.py -v
python -m pytest src/apps/tests/api/test_binance_sandbox_openapi.py -v
python -m pytest src/apps/tests/ -v
```

Required automated assertions:

- `LIVE_TRADING_ENABLED` defaults to false.
- `BINANCE_TESTNET_BASE_URL` defaults to `https://testnet.binance.vision`.
- Non-Testnet base URLs fail before any client call.
- `BTCUSDT` is accepted when present in the mocked Binance Testnet symbol allow-list, while `VNM` is rejected before any provider kline call.
- `python-binance` is mocked in unit tests.
- `/api/v1/candles` returns normalized chronological candles.
- `/api/v1/balances` requires auth and never returns raw credentials.
- `/api/v1/orders` supports only Market and Limit order requests.
- Duplicate idempotency keys do not create duplicate sandbox orders.
- Lightweight ASGI route timing tests or documented local timing checks verify `/api/v1/candles` and `/api/v1/balances` overhead remains within the 300 ms target when external Binance calls are mocked.
- OpenAPI includes route summaries, request models, response models, structured errors, examples, and auth requirements.
- Legacy VN Direct paths do not call VN Direct.
- No new code uses `backend/app` or `backend/migrations`.

### Performance Verification

Automated route tests should measure lightweight backend overhead with mocked Binance Testnet clients and fake credentials, excluding real network latency. The target is under 300 ms for `/api/v1/candles` and `/api/v1/balances` in the local ASGI test client. Manual timing may be documented in `docs/backend/testing/demo-guide.md` for a local backend run, but it must be labeled as environment-dependent and must not replace deterministic mocked tests.

### Manual Bruno Verification

1. Start the backend:

   ```bash
   uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
   ```

2. Open `bruno/TradingClaw API` in Bruno.
3. Select `local` environment.
4. Set `jwt` to a local Supabase access token.
5. Store a `binance_testnet` credential through the existing credentials API or an auth setup request if added.
6. Run requests in order:
   - `Binance Sandbox/Get Candles`
   - `Binance Sandbox/Get Balances`
   - `Binance Sandbox/Post Market Order`
   - `Binance Sandbox/Post Limit Order`
   - `Binance Sandbox/Unsupported Symbol Rejected`
7. Confirm every response source is `binance_testnet` or `sandbox`, never `live`.

## Open Questions and Defaults

| Question | Default for this plan | Why it is not blocking |
| --- | --- | --- |
| Which candle intervals should be accepted? | Accept Binance Spot kline intervals: `1s`, `1m`, `3m`, `5m`, `15m`, `30m`, `1h`, `2h`, `4h`, `6h`, `8h`, `12h`, `1d`, `3d`, `1w`, `1M`; expose this list in OpenAPI. | It matches Binance behavior and can later be narrowed by product UI. |
| How should supported symbols be validated? | Enforce uppercase Binance Spot syntax first, then verify against a cached Binance Testnet `exchangeInfo` allow-list. Reject `VNM` before provider calls and fail closed if symbol metadata is unavailable. | It satisfies Testnet-only support without hardcoding a permanent symbol list. |
| Should credentials use `binance` or `binance_testnet`? | Use `binance_testnet`. | Safer separation from live credentials. |
| Should sandbox orders be persisted locally? | No local order-history table in this feature. Use Binance Testnet response plus idempotent client order ID. | Spec does not require persisted order history. |
| Should legacy VN Direct code be deleted? | No deletion in this feature. Retire by response behavior first. | Avoids unrelated regressions while still preventing VN Direct external calls. |
| Should `/candles` be public? | Yes for candles, matching current public market-data behavior. Balances and orders require JWT. | Candles are read-only market data; auth can be tightened later without affecting safety. |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | PASS | All planned app files under `src/apps` |
| Database scripts under `src/db` | PASS | Credential namespace migration under `src/db` |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Explicit config and tests |
| No raw secrets exposed | PASS | Internal decrypt helper only; response/log/Bruno audits |
| Unit tests planned | PASS | Config, wrapper, service, route, OpenAPI, safety |
| FastAPI OpenAPI docs planned | PASS | Contract and route tests require schema coverage |
| Backend docs update planned | PASS | Multiple `docs/backend` files listed |
| Demo or minimal runnable example planned | PASS | Quickstart plus Bruno |

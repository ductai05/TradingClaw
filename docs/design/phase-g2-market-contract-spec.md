# Phase G2 Market Contract Specification

Status: Backend D0.1 implemented on 2026-06-07
Scope: database migration design and backend API contracts for Phase D Market
Date: 2026-06-06, updated 2026-06-07

This document defines the smallest backend contract set needed before Phase D Market can safely implement a Binance-inspired workspace with real credential status, sandbox order logs, asset summaries, trading rules, order book, recent trades, and controlled stream behavior.

Backend D0.1 has implemented the minimum backend contracts described here. No frontend Market UI, Dashboard redesign, ML integration, provider backend, Supabase Auth change, mock removal, or live trading behavior is implemented by this document or the D0.1 code slice.

## Backend D0.1 Implementation Status

Implemented files:

- `src/db/005_market_phase_d_contracts.sql`
- `src/apps/schemas/credentials.py`
- `src/apps/schemas/binance_sandbox.py`
- `src/apps/schemas/market_data.py`
- `src/apps/repositories/credential_repository.py`
- `src/apps/repositories/order_repository.py`
- `src/apps/services/credential_service.py`
- `src/apps/services/binance_sandbox_service.py`
- `src/apps/services/market_data_service.py`
- `src/apps/external/binance_client.py`
- `src/apps/api/routes/credentials.py`
- `src/apps/api/routes/binance_sandbox.py`
- `src/apps/api/routes/market_data.py`

Implemented contracts:

- Credential status fields and validation events.
- `POST /api/v1/credentials/{exchange_name}/validate`.
- `PATCH /api/v1/credentials/{exchange_name}/state`.
- Sandbox order persistence behind `POST /api/v1/orders`.
- Owner-scoped `GET /api/v1/orders` and `GET /api/v1/orders/{order_id}`.
- `order_fills` and `order_status_events` persistence.
- `GET /api/v1/market-data/{provider}/asset-summaries`.
- `GET /api/v1/market-data/{provider}/order-book/{symbol}`.
- `GET /api/v1/market-data/{provider}/trades/{symbol}`.
- Stream ownership documentation remains ticker-only for `/ws/market/{symbol}`.

Validation completed:

- `python -m pytest src/apps/tests -q`
- `python -m ruff check src/apps`

## Inputs Reviewed

- `AGENTS.md`
- `src/web/AGENTS.md`
- `specs/016-tradingclaw-ui-program/spec.md`
- `specs/016-tradingclaw-ui-program/plan.md`
- `specs/016-tradingclaw-ui-program/tasks.md`
- `docs/design/backend-frontend-api-gap-audit.md`
- `docs/design/database-schema-persistence-audit.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/api/data-contracts.md`
- `docs/backend/api/websocket.md`
- `docs/backend/services/auth-iam.md`
- `docs/backend/services/binance-sandbox.md`
- `docs/backend/testing/testing-strategy.md`
- `src/db/001_backend_tables.sql`
- `src/db/002_v1_schema.sql`
- `src/db/003_allow_binance_testnet_credentials.sql`
- `src/db/004_vndirect_purge_and_llm_token_logs.sql`
- `src/apps/api/routes/credentials.py`
- `src/apps/api/routes/binance_sandbox.py`
- `src/apps/api/routes/market_data.py`
- `src/apps/api/routes/ws_market.py`
- `src/apps/schemas/credentials.py`
- `src/apps/schemas/binance_sandbox.py`
- `src/apps/schemas/market_data.py`
- `src/apps/services/credential_service.py`
- `src/apps/services/binance_sandbox_service.py`
- `src/apps/services/market_data_service.py`
- `src/apps/services/websocket_manager.py`
- `src/apps/repositories/credential_repository.py`
- `src/apps/external/binance_client.py`
- `src/apps/external/binance_sandbox_client.py`

## Spec Kit Analyze Result

The normal `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks` preflight fails in this repo path because the path contains bracket characters and the script checks paths through non-literal PowerShell path handling. The same tooling risk is already recorded in the active plan. Manual analysis was completed against `spec.md`, `plan.md`, `tasks.md`, and the constitution.

Findings fixed before this contract was finalized:

1. `tasks.md` and `plan.md` referred to `docs/design/database-schema-audit.md`, while the approved database audit file is `docs/design/database-schema-persistence-audit.md`.
2. Phase G2 had no explicit task subset even though it is now the approved planning slice. T111 through T119 now track the G2 design tasks.

No constitution conflict was found after those fixes. Backend code remains under `src/apps`, database scripts remain under `src/db`, no live trading is enabled, and no raw secrets are exposed.

## Minimum Contract Set

Phase D Market is blocked by these exact backend contracts:

| Contract | Required before Phase D real-data UI? | Implementation target |
| --- | --- | --- |
| Credential validation status | Yes | Backend D0.1 |
| Credential capability validation | Yes | Backend D0.1 |
| Sandbox order history | Yes | Backend D0.1 |
| Order fills | Yes | Backend D0.1 |
| Order status events | Yes | Backend D0.1 |
| Symbol trading rules | Yes | Backend D0.1 |
| Market asset summaries | Yes | Backend D0.1 |
| Order book | Yes, read-only | Backend D0.1 |
| Recent trades | Yes, read-only | Backend D0.1 |
| Stream ownership rules | Yes, docs and tests first | Backend D0.1 |
| Candle delta stream | No | Future Phase D backend follow-up if needed |
| Funding rate | No for Spot Testnet | Must be explicitly unsupported |

## Backend D0.1 Boundary

Backend D0.1 is the implemented backend slice for the minimum Phase D Market contracts.

Backend D0.1 may add:

- A database migration under `src/db`.
- Backend schemas under `src/apps/schemas`.
- Backend repositories under `src/apps/repositories`.
- Backend services under `src/apps/services`.
- Backend routes under `src/apps/api/routes`.
- Backend tests under `src/apps/tests`.
- Backend documentation updates under `docs/backend`.

Backend D0.1 must not add:

- Frontend Market redesign.
- Dashboard real-data widgets.
- ML routes or ML service clients.
- Provider configuration backend.
- Supabase Auth flow changes.
- Live trading.
- Direct browser calls to exchange, provider, or ML services.

## A. Credential Validation Status

### Decision

Add durable status fields to `exchange_credentials` and add a validation event table. The status fields let the credential list and order panel read the latest state cheaply. The event table preserves auditable history without exposing raw provider payloads.

### Status States

Allowed credential connection states:

- `unknown`: no capability check has completed yet.
- `connected`: a real provider capability check succeeded.
- `invalid`: credentials were rejected by the provider.
- `timeout`: provider did not respond within the configured timeout.
- `insufficient_permission`: credentials exist but cannot perform the required capability.
- `disabled`: user or backend disabled this credential.
- `error`: provider or backend returned another sanitized error.

`connected` must never be set by namespace-only validation.

### Proposed Migration

Add fields to `public.exchange_credentials`:

| Field | Type | Notes |
| --- | --- | --- |
| `enabled` | boolean not null default true | Disabling does not delete encrypted credentials |
| `connection_status` | text not null default `unknown` | Check constraint for the allowed states above |
| `last_checked_at` | timestamptz null | Last completed validation attempt |
| `last_error_code` | text null | Sanitized machine-readable code |
| `last_error_message` | text null | Sanitized user-safe message |
| `capabilities` | jsonb not null default `{}` | Safe capability metadata only |
| `status_updated_at` | timestamptz null | Last status mutation |

Create `public.credential_validation_events`:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | uuid primary key default `gen_random_uuid()` | Stable event id |
| `credential_id` | uuid references `exchange_credentials(id)` on delete cascade | Owning credential |
| `user_id` | uuid not null references `auth.users(id)` on delete cascade | Owner filter |
| `exchange_name` | text not null | `binance` or `binance_testnet` after current provider purge |
| `status` | text not null | Same allowed states |
| `capability` | text not null | Example: `account_balance` |
| `error_code` | text null | Sanitized |
| `message` | text null | Sanitized |
| `capabilities` | jsonb not null default `{}` | Safe metadata |
| `checked_at` | timestamptz not null default now() | Validation time |

Indexes:

- `exchange_credentials_user_exchange_status_idx` on `(user_id, exchange_name, connection_status)`.
- `exchange_credentials_last_checked_idx` on `(user_id, last_checked_at desc)`.
- `credential_validation_events_user_checked_idx` on `(user_id, checked_at desc)`.
- `credential_validation_events_credential_checked_idx` on `(credential_id, checked_at desc)`.

RLS:

- Keep direct access to `exchange_credentials` revoked from `anon` and `authenticated`.
- Enable RLS on `credential_validation_events`.
- Grant authenticated users `select` on their own validation events if needed by UI.
- Do not grant insert, update, or delete on validation events to browser clients. Service-role backend writes only.

Rollback notes:

- Additive columns can be dropped if no released code depends on them.
- Validation events can be dropped before release if no downstream audit dependency exists.
- Do not drop or rewrite encrypted credential columns.

### API Contracts

#### `GET /api/v1/credentials`

Extend each credential response with safe status metadata:

```json
{
  "id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  "exchange_name": "binance_testnet",
  "key_label": "binance-testnet",
  "metadata": {},
  "enabled": true,
  "connection_status": "connected",
  "last_checked_at": "2026-06-06T00:00:00Z",
  "last_error_code": null,
  "last_error_message": null,
  "capabilities": {
    "account_balance": true,
    "sandbox_order": true,
    "market_data": true,
    "stream": false
  },
  "created_at": "2026-05-29T00:00:00Z",
  "updated_at": "2026-06-06T00:00:00Z"
}
```

Response must not include `api_key`, `secret_key`, encrypted values, request signatures, provider raw payloads, auth tokens, or account identifiers that are not already intended for the user.

#### `POST /api/v1/credentials/{exchange_name}/validate`

Authenticated endpoint. Performs a real capability check and persists status.

For `binance_testnet`, Backend D0.1 should validate `account_balance` by using the internal decrypted credential path and calling Binance Testnet account balance retrieval. A successful balance retrieval sets `connected`.

Request:

```json
{
  "capability": "account_balance"
}
```

Response:

```json
{
  "exchange_name": "binance_testnet",
  "status": "connected",
  "capability": "account_balance",
  "checked_at": "2026-06-06T00:00:00Z",
  "error_code": null,
  "message": "Binance Testnet account balance check succeeded.",
  "capabilities": {
    "account_balance": true,
    "sandbox_order": true,
    "market_data": true,
    "stream": false
  }
}
```

Error mapping:

| Provider or backend outcome | Status | HTTP status |
| --- | --- | --- |
| Missing credential | `unknown` | 404 |
| Disabled credential | `disabled` | 409 |
| Provider rejects key or signature | `invalid` | 401 or 422 |
| Provider timeout | `timeout` | 504 |
| Missing permission for account endpoint | `insufficient_permission` | 403 |
| Provider unavailable | `error` | 503 |
| Internal sanitized failure | `error` | 500 |

#### `PATCH /api/v1/credentials/{exchange_name}/state`

Authenticated endpoint. Enables or disables a saved credential without deleting encrypted values.

Request:

```json
{
  "enabled": false
}
```

Response: the extended safe credential response.

Disabled credentials:

- Must not be used for validation calls.
- Must not be used for balance calls.
- Must not be used for sandbox order placement.
- Must return `connection_status = "disabled"`.

### Tests Required

- Success validation sets `connected` only after mocked balance retrieval succeeds.
- Invalid key maps to `invalid` and does not expose raw provider message.
- Timeout maps to `timeout`.
- Insufficient permission maps to `insufficient_permission`.
- Disabled credential skips provider call and maps to `disabled`.
- Missing credential maps to 404.
- Raw API keys, encrypted values, signatures, and provider payloads never appear in responses or logs.

## B. Sandbox Order History

### Decision

Continue using the existing `POST /api/v1/orders` sandbox order gateway. Add durable persistence behind it and add authenticated read endpoints for current-user sandbox order history.

Do not introduce a second order-submission path. Do not enable paper, margin, futures, OCO, trailing-stop, leverage, withdrawal, or live order behavior.

### Proposed Migration

Extend `public.orders` for sandbox history alignment:

| Field | Type | Notes |
| --- | --- | --- |
| `source` | text not null default `binance_testnet` | Check `source in ('binance_testnet')` for Backend D0.1 |
| `account_mode` | text not null default `sandbox` | Check `account_mode = 'sandbox'` |
| `credential_id` | uuid null references `exchange_credentials(id)` on delete set null | Link to masked credential metadata |
| `orig_qty` | numeric(38,18) null | Binance original quantity |
| `executed_qty` | numeric(38,18) null | Binance executed quantity |
| `cumulative_quote_qty` | numeric(38,18) null | Binance cumulative quote quantity |
| `quote_order_qty` | numeric(38,18) null | Market quote quantity when used |
| `time_in_force` | text null | `GTC`, `IOC`, or `FOK` for limit orders |
| `submitted_at` | timestamptz null | Service submit time |
| `provider_updated_at` | timestamptz null | Provider event time when available |
| `status_reason_code` | text null | Sanitized |
| `status_reason_message` | text null | Sanitized |

Existing fields to reuse:

- `exchange_order_id` for Binance `orderId`.
- `idempotency_key` for `client_order_id`.
- `order_type` for `MARKET` or `LIMIT`, normalized to lowercase if current schema requires lowercase.
- `mode` must be service-set to `testnet` for sandbox orders.

Add or adjust constraints:

- `orders_source_check`: `source in ('binance_testnet')` for Backend D0.1.
- `orders_account_mode_check`: `account_mode = 'sandbox'`.
- `orders_no_live_mode_check`: `mode in ('paper', 'testnet')`. Backend D0.1 must write `testnet`.
- `orders_order_type_check`: must remain Market or Limit only.

Indexes:

- `orders_user_created_at_idx` on `(user_id, created_at desc)`.
- `orders_user_symbol_created_at_idx` on `(user_id, symbol, created_at desc)`.
- `orders_user_status_created_at_idx` on `(user_id, status, created_at desc)`.
- Existing unique `(user_id, idempotency_key)` remains useful for idempotency.

RLS:

- Existing user-owned select policy remains.
- Browser clients should not get direct insert, update, or delete grants.
- Service-role backend writes must filter by authenticated `user_id`.

Rollback notes:

- Additive columns can be dropped before release if no data migration depends on them.
- Tightening mode constraints requires checking existing rows first.
- Do not delete historical order rows during rollback.

### API Contracts

#### `POST /api/v1/orders`

Existing route remains the only sandbox submission path. Backend D0.1 changes behavior by persisting the normalized order, fills, and status events.

Submission rules:

- Authenticated with Supabase JWT.
- Uses only `binance_testnet` credentials.
- Places Binance Spot Testnet Market or Limit orders only.
- Rejects extra live, margin, futures, leverage, stop, OCO, trailing-stop, withdrawal, or unsupported fields through the strict request model.
- Uses provider balance retrieval before submit.
- Persists a `submitted` event before provider submission.
- Persists `accepted`, `filled`, `partially_filled`, `rejected`, or `failed` events according to provider outcome.

#### `GET /api/v1/orders`

Authenticated endpoint. Lists current-user sandbox order records.

Query parameters:

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `symbol` | string optional | null | Uppercase Spot symbol |
| `status` | string optional | null | Provider status or normalized status |
| `limit` | integer | 50 | 1 to 100 |
| `cursor` | string optional | null | Opaque cursor, newest first |

Response:

```json
{
  "orders": [
    {
      "id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
      "exchange_order_id": "123456",
      "client_order_id": "demo-market-001",
      "symbol": "BTCUSDT",
      "side": "BUY",
      "type": "MARKET",
      "status": "FILLED",
      "source": "binance_testnet",
      "account_mode": "sandbox",
      "price": "0",
      "orig_qty": "0",
      "executed_qty": "0.0004",
      "cumulative_quote_qty": "25.00",
      "fills_count": 1,
      "created_at": "2026-06-06T00:00:00Z"
    }
  ],
  "next_cursor": null,
  "limit": 50
}
```

#### `GET /api/v1/orders/{order_id}`

Authenticated endpoint. Returns one current-user order record with fills and status events.

Cross-user access must return 404, not 403, to avoid existence leaks.

## C. Order Fills

### Proposed Migration

Create `public.order_fills`:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | uuid primary key default `gen_random_uuid()` | Stable fill id |
| `order_id` | uuid not null references `orders(id)` on delete cascade | Parent order |
| `user_id` | uuid not null references `auth.users(id)` on delete cascade | Owner filter |
| `exchange_trade_id` | text null | Binance trade id if available |
| `price` | numeric(38,18) not null | Fill price |
| `quantity` | numeric(38,18) not null | Fill quantity |
| `commission` | numeric(38,18) not null default 0 | Commission amount |
| `commission_asset` | text null | Commission asset |
| `filled_at` | timestamptz not null default now() | Fill time |
| `metadata` | jsonb not null default `{}` | Sanitized metadata only |
| `created_at` | timestamptz not null default now() | Insert time |

Indexes:

- `order_fills_order_idx` on `(order_id)`.
- `order_fills_user_filled_idx` on `(user_id, filled_at desc)`.
- Unique partial index on `(order_id, exchange_trade_id)` where `exchange_trade_id is not null`.

RLS:

- Enable RLS.
- Authenticated users may select rows where `auth.uid() = user_id`.
- No direct browser insert, update, or delete grants.

Response rules:

- Include fill price, quantity, commission asset, commission amount, trade id if available, and fill timestamp.
- Do not include raw provider response bodies.

## D. Order Status Events

### Proposed Migration

Create `public.order_status_events`:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | uuid primary key default `gen_random_uuid()` | Stable event id |
| `order_id` | uuid not null references `orders(id)` on delete cascade | Parent order |
| `user_id` | uuid not null references `auth.users(id)` on delete cascade | Owner filter |
| `event_type` | text not null | Allowed values below |
| `status` | text null | Provider status if available |
| `error_code` | text null | Sanitized |
| `message` | text null | Sanitized |
| `metadata` | jsonb not null default `{}` | Safe metadata only |
| `created_at` | timestamptz not null default now() | Event time |

Allowed event types:

- `submitted`
- `accepted`
- `filled`
- `partially_filled`
- `rejected`
- `cancelled`
- `failed`

Indexes:

- `order_status_events_order_created_idx` on `(order_id, created_at asc)`.
- `order_status_events_user_created_idx` on `(user_id, created_at desc)`.

RLS:

- Enable RLS.
- Authenticated users may select rows where `auth.uid() = user_id`.
- No direct browser insert, update, or delete grants.

Event mapping:

| Provider or service outcome | Event |
| --- | --- |
| Request accepted by backend before provider call | `submitted` |
| Provider returns order id and non-terminal status | `accepted` |
| Provider status is `FILLED` | `filled` |
| Provider status is `PARTIALLY_FILLED` | `partially_filled` |
| Provider rejects order | `rejected` |
| Provider status is `CANCELED` | `cancelled` |
| Backend configuration, credential, timeout, or provider outage failure | `failed` |

## E. Symbol Trading Rules

### Decision

Extend the asset contract with explicit trading rules instead of relying only on opaque metadata. The rules should come from Binance exchange information or a cached backend normalization of that information.

Funding is explicitly unsupported for the current Binance Spot Testnet scope.

### Proposed Migration

Extend `public.assets`:

| Field | Type | Notes |
| --- | --- | --- |
| `display_name` | text null | Example: `Bitcoin / Tether` |
| `status` | text not null default `TRADING` | Provider symbol status |
| `icon_key` | text null | Frontend-safe icon key if available |
| `base_precision` | integer null | Provider base precision |
| `quote_precision` | integer null | Provider quote precision |
| `min_quantity` | numeric(38,18) null | Lot size minimum |
| `min_notional` | numeric(38,18) null | Minimum notional |
| `step_size` | numeric(38,18) null | Lot size step |
| `tick_size` | numeric(38,18) null | Price tick size |
| `supported_intervals` | text[] not null default `{}` | Supported candle intervals |
| `supported_order_types` | text[] not null default `{}` | For D0.1: `MARKET`, `LIMIT` |
| `funding_supported` | boolean not null default false | False for Spot Testnet |
| `funding_support_state` | text not null default `unsupported` | `unsupported`, `available`, `unavailable` |
| `rules_updated_at` | timestamptz null | Last rules refresh |

Indexes:

- Existing `assets_exchange_idx` remains.
- Add `assets_exchange_status_idx` on `(exchange, status)`.
- Add `assets_quote_asset_idx` on `(quote_currency)` if the exact column name remains `quote_currency`.

RLS:

- Current authenticated read policy is acceptable for public market symbol metadata.
- Backend service role writes only.

### Contract Rules

Trading rules must be safe enough for frontend pre-validation but backend remains authoritative. The backend must still validate order requests against provider rules before submission.

Funding behavior:

```json
{
  "supported": false,
  "state": "unsupported",
  "rate": null,
  "next_funding_time": null,
  "source": null
}
```

The frontend must not display a numeric funding rate unless backend returns `supported = true` and `state = "available"`.

## F. Market Asset Summary Endpoint

### Endpoint

`GET /api/v1/market-data/{provider}/asset-summaries`

Public read-only endpoint. It supports the Phase D asset selector without one ticker request per symbol.

Query parameters:

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `symbols` | comma-separated string optional | null | Optional symbol filter |
| `quote_asset` | string optional | null | Example: `USDT` |
| `limit` | integer | 50 | 1 to 200 |
| `include_ticker` | boolean | true | If false, returns rules and metadata only |

Response:

```json
{
  "provider": "binance",
  "source": "binance_testnet",
  "retrieved_at": "2026-06-06T00:00:00Z",
  "assets": [
    {
      "symbol": "BTCUSDT",
      "base_asset": "BTC",
      "quote_asset": "USDT",
      "display_name": "Bitcoin / Tether",
      "icon_key": "btc",
      "status": "TRADING",
      "last_price": "67234.50",
      "change_24h_pct": "2.34",
      "volume_24h": "12345.67",
      "trading_rules": {
        "min_quantity": "0.000001",
        "min_notional": "5",
        "step_size": "0.000001",
        "tick_size": "0.01",
        "quote_precision": 8,
        "base_precision": 8,
        "supported_intervals": ["1m", "5m", "15m", "1h", "4h", "1d"],
        "supported_order_types": ["MARKET", "LIMIT"]
      },
      "funding": {
        "supported": false,
        "state": "unsupported",
        "rate": null,
        "next_funding_time": null,
        "source": null
      }
    }
  ],
  "unavailable": []
}
```

Error behavior:

- 400 for retired provider.
- 404 for unknown provider.
- 422 for invalid symbol filter.
- 503 for provider unavailable.
- Return partial assets with `unavailable` entries only when some requested symbols fail and others succeed.

## G. Order Book And Recent Trades

### Decision

Use read-only on-demand backend endpoints. Do not persist order book or recent trades in the database for Backend D0.1. Fast-changing data should be treated as volatile. If provider pressure becomes a problem, add short-lived server cache in service memory first and document TTL.

### Order Book Endpoint

`GET /api/v1/market-data/{provider}/order-book/{symbol}`

Query parameters:

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `limit` | integer | 20 | Allowed values: 5, 10, 20, 50, 100 |

Response:

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "source": "binance_testnet",
  "retrieved_at": "2026-06-06T00:00:00Z",
  "last_update_id": "123456",
  "bids": [
    { "price": "67234.50", "quantity": "0.25" }
  ],
  "asks": [
    { "price": "67235.10", "quantity": "0.30" }
  ]
}
```

### Recent Trades Endpoint

`GET /api/v1/market-data/{provider}/trades/{symbol}`

Query parameters:

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `limit` | integer | 50 | 1 to 100 |

Response:

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "source": "binance_testnet",
  "retrieved_at": "2026-06-06T00:00:00Z",
  "trades": [
    {
      "trade_id": "987654",
      "price": "67234.50",
      "quantity": "0.01",
      "side": "unknown",
      "traded_at": "2026-06-06T00:00:00Z"
    }
  ]
}
```

Side may be `buy`, `sell`, or `unknown`. If provider data does not support reliable aggressor side, return `unknown` rather than guessing.

## H. Stream Ownership Rules

### Current Stream

Current route:

```text
WS /ws/market/{symbol}
```

Current behavior:

- Public endpoint.
- One symbol per path.
- Ticker-shaped payloads.
- Periodic `{"type":"ping"}` frames.
- Error frames may be `{"type":"error","message":"..."}`.
- Backend manager supports multiple subscribers and backend listeners.
- No candle, order book, recent trade, or funding frames.

### Phase D Ownership Contract

Frontend ownership rules:

1. The Market workspace owns one active market stream for the currently selected symbol.
2. When selected symbol changes, the frontend must close the previous socket before opening the new one.
3. Child widgets consume stream state from the workspace. They should not open separate sockets for the same selected symbol.
4. Stale frames whose symbol does not match the selected workspace symbol must be ignored.
5. Ping frames update heartbeat state and must not create user-facing warning toasts.
6. Error frames update stream state and must be rate-limited or surfaced as controlled status, not repeated push warnings.
7. Unsupported frames are ignored and counted for diagnostics only.

Backend D0.1 stream rules:

1. Keep `/ws/market/{symbol}` ticker-only.
2. Preserve backward compatibility for ticker payloads that do not include `type`.
3. Optionally add `type = "ticker"` to ticker frames only if route tests and frontend stream mapping are updated together.
4. Ping frames should include `type = "ping"` and may include a timestamp.
5. Error frames must contain sanitized messages only.

Future candle delta policy:

- Candle delta frames are not required for Backend D0.1.
- If added later, use `type = "candle_delta"`, `symbol`, `interval`, `is_closed`, and a normalized candle payload.
- Do not call chart `fitContent` on every delta. That is a Phase D frontend behavior rule.

## Backend File Targets For D0.1

Implemented migration:

- `src/db/005_market_phase_d_contracts.sql`

Implemented backend schemas:

- `src/apps/schemas/credentials.py`
- `src/apps/schemas/binance_sandbox.py`
- `src/apps/schemas/market_data.py`

Implemented repositories:

- `src/apps/repositories/credential_repository.py`
- `src/apps/repositories/order_repository.py`

Implemented services:

- `src/apps/services/credential_service.py`
- `src/apps/services/binance_sandbox_service.py`
- `src/apps/services/market_data_service.py`

Implemented routes:

- `src/apps/api/routes/credentials.py`
- `src/apps/api/routes/binance_sandbox.py`
- `src/apps/api/routes/market_data.py`

Updated docs:

- `docs/backend/api/endpoints.md`
- `docs/backend/api/data-contracts.md`
- `docs/backend/api/websocket.md`
- `docs/backend/services/binance-sandbox.md`
- `docs/backend/testing/demo-guide.md`

## Backend D0.1 Test Plan

Migration and schema tests:

- Apply migrations `001` through `005` in order.
- Assert new columns exist on `exchange_credentials`, `orders`, and `assets`.
- Assert `credential_validation_events`, `order_fills`, and `order_status_events` exist.
- Assert RLS is enabled on new user-owned tables.
- Assert authenticated users can select only own validation events, order fills, and order events.
- Assert direct browser roles cannot insert, update, or delete credential validation events, fills, or status events.
- Assert order constraints do not allow live-mode sandbox rows.

Credential tests:

- Validation success with mocked balance retrieval sets `connected`.
- Invalid provider credentials set `invalid`.
- Provider timeout sets `timeout`.
- Missing account permission sets `insufficient_permission`.
- Disabled credential returns `disabled` and does not call provider.
- Status fields appear in credential list response.
- Raw keys, encrypted keys, signatures, provider payloads, and tokens do not appear in responses.

Order tests:

- `POST /api/v1/orders` persists order, fills, and status events.
- Duplicate `client_order_id` remains idempotent across process restart after persistence exists.
- `GET /api/v1/orders` returns only current-user rows, newest first, with pagination.
- `GET /api/v1/orders/{order_id}` returns fills and events for owner.
- Cross-user order detail returns 404.
- Provider rejection persists sanitized `rejected` or `failed` event.
- Unsafe fields remain rejected.
- `LIVE_TRADING_ENABLED=true` does not change sandbox route behavior.

Market data tests:

- Asset summary returns trading rules, ticker fields, and explicit funding unsupported state for Spot Testnet.
- Invalid symbol filters return 422.
- Provider unavailable returns 503 without mock fallback.
- Order book returns read-only depth response.
- Recent trades returns read-only trades response.
- Funding numeric fields remain null unless backend has a real funding source.

WebSocket tests:

- One subscriber receives ticker frames and ping frames.
- Unsupported frame behavior is documented for frontend mapping.
- Error frames are sanitized.
- Multiple subscribers do not change ownership rule for the Market workspace.

Security tests:

- Static scan for raw keys, service role keys, JWTs, exchange credentials, provider payloads, and ML keys.
- API response scan proves credential responses do not include raw or encrypted secret fields.
- Logs use sanitized error codes and messages.
- No ML service URL or ML key is introduced.

## Acceptance Criteria For Backend D0.1

Backend D0.1 is complete only when:

1. Credential `connected` status requires real Binance Testnet balance retrieval or an equivalent provider capability check.
2. Credential list responses include safe status metadata and no secret material.
3. Disabled credentials cannot validate, fetch balances, or place sandbox orders.
4. Sandbox orders are durably persisted for the current user.
5. Order fills and status events are durably persisted and owner-scoped.
6. Order history endpoints are authenticated, paginated, and owner-safe.
7. Asset summary returns real or unavailable ticker data, explicit trading rules, and funding unsupported state for Spot Testnet.
8. Order book and recent trades endpoints are read-only and on demand.
9. WebSocket ownership rules are documented and tested without requiring candle deltas.
10. No live trading is enabled or implied.
11. No raw secrets are exposed in responses, logs, docs, demos, tests, screenshots, or browser artifacts.
12. Backend tests, route/OpenAPI tests, migration tests, and secret scans pass.

## Remaining Blockers After Backend D0.1

Backend D0.1 removes the hard backend blockers for Phase D real-data wiring in these areas:

- Credential connected status.
- Credential disabled state.
- Order logs.
- Trade/fill logs.
- Order status timeline.
- Asset selector summaries.
- Trading rules.
- Order book.
- Recent trades.

Remaining Phase D constraints:

- The frontend must apply these contracts through the shared API client and must not create ad hoc clients.
- The database migration must be applied in the target environment before order history and credential status can be relied on.
- Funding remains explicitly unsupported for Binance Spot Testnet. The frontend must not show numeric funding rates for this scope.
- `/ws/market/{symbol}` remains ticker-only. Phase D should own one workspace stream per selected symbol and use REST for candles, order book, and recent trades.
- Market mock removal is still a separate decision. Do not remove useful fallbacks until the deployed backend has the migration and contracts available.

## Recommended Next Prompt

Use this prompt for the next implementation approval:

```text
Approve Phase D Market frontend redesign only.

Use specs/016-tradingclaw-ui-program, docs/design/phase-g2-market-contract-spec.md, docs/design/backend-frontend-api-gap-audit.md, and docs/backend/api/endpoints.md.

Implement Phase D Market frontend redesign using the Backend D0.1 contracts only:
1. Asset selector from `GET /api/v1/market-data/{provider}/asset-summaries`.
2. Candle history from existing backend candle/OHLCV contracts.
3. Read-only order book from `GET /api/v1/market-data/{provider}/order-book/{symbol}`.
4. Recent trades from `GET /api/v1/market-data/{provider}/trades/{symbol}`.
5. Credential status and disabled states from credential list, validate, and state endpoints.
6. Sandbox order submission through existing `POST /api/v1/orders`.
7. Order and fill logs through `GET /api/v1/orders` and `GET /api/v1/orders/{order_id}`.
8. One Market workspace-owned ticker stream per selected symbol.
9. Explicit unsupported funding state for Binance Spot Testnet.

Do not implement Dashboard real data, ML integration, provider backend, Supabase Auth changes, database migrations, mock removal beyond verified real replacements, or live trading.

Before coding, run Spec Kit analyze for Phase D, add focused frontend tests, then implement only the Market frontend files. Run browser QA at 375px, 768px, 1024px, and 1440px, plus lint, tests, build, diff check, and static scans for secrets and out-of-scope backend changes.
```

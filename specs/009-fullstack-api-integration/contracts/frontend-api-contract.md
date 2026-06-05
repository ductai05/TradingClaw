# Contract: Frontend to Backend Integration

## Runtime Configuration Contract

| Variable | Required | Default | Consumer | Notes |
| --- | --- | --- | --- | --- |
| `VITE_API_URL` | yes | `http://localhost:8000/api/v1` | `src/web/src/lib/api-client.ts` | Base URL for real backend HTTP requests. |
| `VITE_WS_URL` | yes | `ws://localhost:8000/ws/market` | `src/web/src/lib/ws-client.ts` | Base URL for market stream WebSocket subscriptions. |
| `VITE_ENABLE_MOCKS` | yes | `false` | `src/web/src/main.tsx` and test setup | True only for explicit mock/test/storybook-style modes. |

Rejected runtime config:

- `VITE_API_BASE_URL` as the primary integration setting.
- Any committed token, service role key, exchange key, Fernet key, or JWT.
- Automatic mock fallback when backend requests fail.

## Shared HTTP Client Contract

File: `src/web/src/lib/api-client.ts`

Required behavior:

- Creates one shared Axios client.
- Uses `VITE_API_URL` with default `http://localhost:8000/api/v1`.
- Applies a bounded timeout.
- Adds `Authorization: Bearer <token>` only through an existing auth-token provider when a token is present.
- Normalizes errors into a non-secret frontend error shape.
- Exposes helpers for `get`, `post`, `put`, `patch`, and `delete` as needed by feature modules.

Error categories:

| Category | Trigger | UI behavior |
| --- | --- | --- |
| `network_error` | Backend unreachable, DNS, connection refused | Show recoverable error and retry affordance. |
| `timeout` | Request exceeds timeout | Show recoverable error and retry affordance. |
| `unauthorized` | 401 | Prompt sign-in or show auth-required state. |
| `forbidden` | 403 | Show permission error. |
| `not_found` | 404 | Show empty or missing-resource state. |
| `validation_error` | 422 or structured 400 validation | Show user-correctable validation message. |
| `server_error` | 5xx | Show service unavailable state. |

Retry policy:

- Reads may retry automatically with a small bounded count.
- Mutations do not retry automatically unless the backend operation is explicitly idempotent.
- User-triggered retry is allowed for all recoverable states.

## Shared WebSocket Client Contract

File: `src/web/src/lib/ws-client.ts`

Required behavior:

- Uses `VITE_WS_URL` with default `ws://localhost:8000/ws/market`.
- Connects to `${VITE_WS_URL}/${symbol}`.
- Parses ticker frames from backend market stream.
- Treats `{ "type": "ping" }` frames as keepalive, not market data.
- Tracks connection states: `idle`, `connecting`, `open`, `stale`, `closed`, `error`.
- Cleans up the previous socket on symbol change or component unmount.
- Uses bounded reconnect with backoff.

Ticker frame input shape:

```json
{
  "symbol": "BTCUSDT",
  "provider": "binance",
  "price": "50000.00",
  "volume_24h": "12345.67",
  "change_24h_pct": "1.23",
  "high_24h": "51000.00",
  "low_24h": "49000.00",
  "timestamp": "2026-06-01T00:00:00Z"
}
```

Frontend normalized ticker shape:

```json
{
  "symbol": "BTCUSDT",
  "price": 50000,
  "changePct": 1.23,
  "volume": 12345.67,
  "timestamp": "2026-06-01T00:00:00Z"
}
```

## Endpoint Binding Contract

### Dashboard

| Operation | Backend contract | Auth | Frontend result |
| --- | --- | --- | --- |
| Load monitor status | `GET /monitor/status` | Supabase JWT | Status cards or empty state using `total_simulations`, `by_status`, `components`, `timestamp`. |
| Load recent alerts | `GET /monitor/alerts?limit=5` | Supabase JWT | Recent alert summary or empty state. |

Current mock-only endpoints to retire from normal runtime:

- `/api/forecast/latest`
- `/api/forecast/fear-greed`
- `/api/portfolio`

Implementation rule: dashboard components that cannot be mapped to backend monitor data must render an unavailable or coming-soon state rather than calling mocks.

### Market

| Operation | Backend contract | Auth | Frontend result |
| --- | --- | --- | --- |
| Load ticker | `GET /market-data/{provider}/ticker/{symbol}` | public | Symbol info and latest ticker data. |
| Load candles for chart | Prefer `GET /market-data/{provider}/ohlcv/{symbol}?interval=1h&limit=...` or existing `GET /candles` if Testnet-only chart data is desired | public | Candlestick chart data after string-to-number transform. |
| Stream ticker | `WS /ws/market/{symbol}` | public | Real-time ticker updates, ping keepalive handling, disconnected state. |

Default provider: `binance`.

Current mock-only endpoints to retire from normal runtime:

- `/api/market/{symbol}/candles`
- `/api/market/{symbol}/ticker`
- `/api/market/{symbol}/signal`

Implementation rule: signal panels without a current backend signal endpoint must show unavailable or future-scope state, not mock AI output.

### Bots

| Operation | Backend contract | Auth | Frontend result |
| --- | --- | --- | --- |
| Create simulation | `POST /bots/simulations` | Supabase JWT | New simulation detail with runtime state. |
| Read simulation | `GET /bots/simulations/{simulation_id}` | Supabase JWT | Simulation detail. |
| Process tick | `POST /bots/simulations/{simulation_id}/ticks` | Supabase JWT | Tick response, alert, and optional sandbox order status. |
| Stop simulation | `POST /bots/simulations/{simulation_id}/stop` | Supabase JWT | Stopped simulation status. |

Known contract gap:

- The frontend currently expects `GET /api/bots` list behavior.
- Current backend route file does not expose `GET /api/v1/bots/simulations`.

Resolution options for implementation:

1. Add `GET /api/v1/bots/simulations` with owner scoping, response model, route tests, OpenAPI assertions, docs, and demo update.
2. Remove or alter list UI behavior so normal runtime only uses supported create and read-by-id operations.

Current mock-only endpoints to retire from normal runtime:

- `/api/bots`
- `/api/bots/{id}`
- `/api/bots/{id}/status`

### Alerts

| Operation | Backend contract | Auth | Frontend result |
| --- | --- | --- | --- |
| Load alerts | `GET /monitor/alerts?limit={limit}` | Supabase JWT | Paginated or limited alert list, newest first. |

Current screen behavior:

- Static empty state only.

Implementation rule: add real query state, empty state, error state, and limit controls aligned with backend `limit` query range 1 to 200.

## MSW Contract

Files retained:

- `src/web/src/mocks/browser.ts`
- `src/web/src/mocks/server.ts`
- `src/web/src/mocks/handlers/*.ts`
- `src/web/src/mocks/fixtures/*.json`

Activation rules:

| Mode | `VITE_ENABLE_MOCKS` | Expected behavior |
| --- | --- | --- |
| normal development | `false` | Do not start browser worker; requests hit backend. |
| production-like build | `false` | Do not start browser worker. |
| test | `true` or test setup server | Use MSW for deterministic test data. |
| storybook-style mode | `true` | Use MSW for isolated visual states. |

Forbidden behavior:

- Starting MSW automatically because the backend is unavailable.
- Deleting handlers or fixtures.
- Rewriting mock handlers to include real secrets.

## Backend Contract Change Rules

Any backend behavior change in this feature must include:

- Source under `src/apps`.
- Tests under `src/apps/tests`.
- OpenAPI assertion for HTTP endpoints.
- Backend docs update under `docs/backend`.
- Demo or quickstart update.
- Security scan proving no secrets and `LIVE_TRADING_ENABLED=false`.

No database change is planned. If persistence is required, the plan must be amended before implementation.

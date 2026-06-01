# Data Model: Full-Stack API Integration

## Entity: UnifiedDevelopmentBranch

Represents the final branch used for integrated local development.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | yes | Must be `develop` for implementation output unless the user changes the requirement. |
| `base_branch` | string | yes | Defaults to `main`; implementation must verify this is the stable base. |
| `backend_source` | string | yes | Expected `origin/feat/backend`. |
| `frontend_source` | string | yes | Expected `origin/feat/frontend`. |
| `merge_order` | list[string] | yes | Backend first, frontend second. |
| `conflict_resolution_notes` | list[string] | yes | Records shared-file decisions. |

Validation rules:

- Must contain `src/apps`, `src/db`, and `src/web`.
- Must not recreate `backend/app` or `backend/migrations`.
- Must preserve `LIVE_TRADING_ENABLED=false`.

## Entity: RuntimeApiConfig

Represents frontend runtime connection settings.

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `api_url` | URL string | yes | `http://localhost:8000/api/v1` | From `VITE_API_URL`. |
| `ws_url` | URL string | yes | `ws://localhost:8000/ws/market` | From `VITE_WS_URL`. |
| `enable_mocks` | boolean | yes | `false` | From `VITE_ENABLE_MOCKS`; true only for explicit mock/test/storybook-style mode. |
| `timeout_ms` | number | yes | implementation-defined | Must be bounded. |

Validation rules:

- `api_url` must include the backend API prefix for normal runtime.
- `ws_url` must use a WebSocket scheme.
- `enable_mocks=true` is not allowed in normal local development or production-like runtime.
- No config value may contain raw secrets or bearer tokens.

## Entity: BackendEndpointBinding

Represents one frontend workflow binding to a backend contract.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `workflow` | enum | yes | `dashboard`, `market`, `bots`, `alerts`. |
| `operation` | string | yes | Human-readable operation name. |
| `method` | enum | yes | `GET`, `POST`, or `WS`. |
| `path` | string | yes | Backend path relative to `api_url`, or WebSocket path relative to `ws_url`. |
| `auth_required` | boolean | yes | True for monitor, bot, and alert operations. |
| `request_shape` | string | conditional | Required for POST operations. |
| `response_shape` | string | yes | Backend schema or frontend normalized shape. |
| `transform` | string | yes | How backend fields map to existing UI types. |
| `fallback_behavior` | string | yes | Loading, empty, error, or disconnected handling. |

Validation rules:

- Bindings must use documented backend endpoints.
- Any new backend HTTP binding requires backend route tests and OpenAPI assertions.
- WebSocket binding is verified by route registration and local stream behavior.

## Entity: ApiRequestState

Represents frontend UI state for one HTTP request.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `status` | enum | yes | `idle`, `loading`, `success`, `empty`, `error`. |
| `data` | object or null | no | Parsed response data. |
| `error_code` | string or null | no | Normalized network or backend error code. |
| `error_message` | string or null | no | User-visible, non-secret message. |
| `retryable` | boolean | yes | False for unsafe automatic mutation retries. |
| `last_updated_at` | datetime or null | no | Useful for stale data display. |

Validation rules:

- Backend unavailable state must exit loading within 10 seconds.
- Error messages must not include raw response bodies that may contain secrets.
- Mutation retries require explicit user action unless backend idempotency is proven.

## Entity: MarketWebSocketSubscription

Represents one market stream subscription in the frontend.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `symbol` | string | yes | Normalized market symbol such as `BTCUSDT`. |
| `url` | URL string | yes | Constructed from `RuntimeApiConfig.ws_url` and symbol. |
| `status` | enum | yes | `idle`, `connecting`, `open`, `stale`, `closed`, `error`. |
| `last_ticker` | object or null | no | Last parsed backend ticker frame. |
| `last_message_at` | datetime or null | no | Includes ticker or ping frames. |
| `retry_attempt` | number | yes | Bounded reconnect attempt count. |

Validation rules:

- Cleanup must close the previous socket when symbol changes or component unmounts.
- Ping frames must not be rendered as ticker data.
- Reconnect must not create duplicate active sockets for the same component.

## Entity: MockRuntimeMode

Represents an execution mode where MSW may intercept requests.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `mode_name` | string | yes | Examples: `test`, `storybook`, `mock-dev`. |
| `enabled_by` | string | yes | Explicit environment variable or test setup. |
| `handlers` | list[string] | yes | Handler groups retained under `src/web/src/mocks`. |
| `normal_runtime_allowed` | boolean | yes | Must be false. |

Validation rules:

- MSW must not start in normal local development by default.
- Handlers remain available for isolated tests and storybook-style rendering.
- Backend outage must not trigger automatic mock fallback.

## Entity: ValidationResult

Represents evidence collected before implementation is complete.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `command` | string | yes | Validation command or manual verification step. |
| `result` | enum | yes | `passed`, `failed`, `skipped`. |
| `evidence` | string | yes | Summary without secrets. |
| `follow_up` | string or null | no | Required when failed or skipped. |

Required validation records:

- Backend tests: `python -m pytest src/apps/tests/ -v`.
- Frontend build: `cd src/web && npm run build`.
- Mock runtime check: normal mode has `VITE_ENABLE_MOCKS=false`.
- CORS check: local frontend origin allowed.
- Real API check: dashboard, market, bots, and alerts requests target backend.

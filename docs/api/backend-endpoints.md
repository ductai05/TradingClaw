# TradingClaw Backend — API & Implementation Reference

> Moved from `backend/docs/backend-architecture.md`. For high-level architecture see `docs/architecture/overview.md`; for database schema rationale see `docs/architecture/database-design.md`.

## Purpose

This backend provides the PA2 foundation for TradingClaw: authenticated user profile management, encrypted exchange credential storage, market data access, WebSocket polling streams, smart-order alerts, guarded paper/testnet order execution, and LangGraph AI insight/cost persistence.

## Folder Structure

- `app/main.py`: FastAPI app factory, health route, router registration.
- `app/core/`: environment settings and credential encryption.
- `app/dependencies/`: Supabase JWT auth, service wiring, agent ingest key validation.
- `app/api/routes/`: HTTP route handlers.
- `app/schemas/`: Pydantic request/response contracts.
- `app/services/`: business rules and user ownership enforcement.
- `app/repositories/`: Supabase PostgreSQL access wrappers.
- `app/external/`: `IExchangeClient` protocol plus Binance and VNDirect polling clients.
- `tests/`: offline unit/API tests with fake repositories and clients.
- `migrations/`: SQL table definitions, indexes, grants, and RLS policies.

## API Endpoints

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /health` | Public | Runtime health check. |
| `GET /api/v1/profiles/me` | Supabase JWT | Fetch current user's profile. |
| `POST /api/v1/profiles/me` | Supabase JWT | Create current user's profile. |
| `PATCH /api/v1/profiles/me` | Supabase JWT | Update current user's profile. |
| `DELETE /api/v1/profiles/me` | Supabase JWT | Delete current user's profile. |
| `GET /api/v1/credentials` | Supabase JWT | List saved exchanges without secret material. |
| `GET /api/v1/credentials/{exchange_name}` | Supabase JWT | Read masked exchange credential metadata. |
| `PUT /api/v1/credentials/{exchange_name}` | Supabase JWT | Save or rotate Binance/VNDirect API keys. |
| `POST /api/v1/credentials/{exchange_name}/verify` | Supabase JWT | Verify provider permissions and reject withdrawal-capable usage. |
| `DELETE /api/v1/credentials/{exchange_name}` | Supabase JWT | Delete exchange credentials. |
| `GET /api/v1/market-data/{provider}/assets` | Public | List normalized static assets. |
| `GET /api/v1/market-data/{provider}/ticker/{symbol}` | Public | Fetch normalized polling ticker data with safe fallback. |
| `GET /api/v1/market-data/{provider}/ohlcv/{symbol}` | Public | Fetch OHLCV/kline data where available. |
| `WS /ws/market/{symbol}` | Public | Stream normalized ticker payloads via polling fallback. |
| `POST /api/v1/agent-results` | `X-Agent-Api-Key` | LangGraph agent insight ingestion. |
| `GET /api/v1/agent-results/me` | Supabase JWT | Frontend retrieval of user-specific AI results. |
| `POST /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}` | Supabase JWT | Create typed agent output for the current user. |
| `GET /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}` | Supabase JWT | List typed agent outputs for the current user. |
| `GET /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}/{result_id}` | Supabase JWT | Read one typed agent output owned by the current user. |
| `POST /api/v1/monitor/trigger` | Supabase JWT | Store monitor output placeholder/stable JSON. |
| `GET /api/v1/monitor` | Supabase JWT | List current user's monitor outputs. |
| `POST /api/v1/tutor/trigger` | Supabase JWT | Store tutor output placeholder/stable JSON. |
| `GET /api/v1/tutor` | Supabase JWT | List current user's tutor outputs. |
| `POST /api/v1/smart-orders` | Supabase JWT | Create price alert, trailing stop, or OCO alert/execution intent. |
| `GET /api/v1/smart-orders` | Supabase JWT | List current user's smart orders. |
| `POST /api/v1/smart-orders/evaluate` | Supabase JWT | Evaluate active smart orders against a tick. |
| `POST /api/v1/orders` | Supabase JWT | Place guarded paper/testnet/live order request. |
| `GET /api/v1/orders` | Supabase JWT | List current user's order records. |
| `POST /api/v1/llm-usage` | Supabase JWT | Log provider/model token and cost usage. |
| `GET /api/v1/llm-usage/me/summary` | Supabase JWT | Summarize current user's quota usage. |
| `GET /api/v1/llm-usage/admin/summary` | Admin JWT | Summarize all usage. |

## Database Tables

### `user_profiles`

Fields: `id`, `user_id`, `full_name`, `email`, `risk_level`, `investment_goal`, `onboarding_completed`, `user_state`, `created_at`, `updated_at`.

Indexes: `user_id`.

RLS: authenticated users can manage only rows where `auth.uid() = user_id`.

### `exchange_credentials`

Fields: `id`, `user_id`, `exchange_name`, `encrypted_api_key`, `encrypted_secret_key`, `key_label`, `metadata`, `created_at`, `updated_at`.

Indexes: `user_id`, `exchange_name`, `(user_id, exchange_name)`.

Security: RLS is enabled and direct `anon`/`authenticated` grants are revoked. The backend uses the server-only Supabase service key and always filters by authenticated `user_id`. Credentials are encrypted before storage, masked in responses, verified through provider adapters, and live trading never supports withdrawal operations.

### `agent_results`

Fields: `id`, `user_id`, `agent_name`, `asset_symbol`, `insight_type`, `summary`, `recommendation`, `confidence_score`, `payload`, `created_at`.

Indexes: `user_id`, `asset_symbol`, `created_at`, `(user_id, created_at)`.

RLS: authenticated users can read only their own results. Inserts are performed through the backend ingestion endpoint.

### `market_data_snapshots`

Optional persistence for static polling snapshots.

Fields: `id`, `provider`, `asset_symbol`, `price`, `payload`, `created_at`.

Indexes: `asset_symbol`, `created_at`, `(provider, asset_symbol, created_at)`.

### `smart_orders` / `smart_order_events`

Smart orders store price alert, trailing stop, and OCO definitions. Events persist alert-only trigger notifications.

Indexes: `user_id`, `symbol`, `status`, active `(symbol, status)`, and event `(user_id, created_at)`.

### `portfolio_balances` / `portfolio_snapshots`

`PortfolioSyncService` saves exchange account balances and portfolio snapshots. Market ticker snapshots are saved through `market_data_snapshots` and can be returned as cached fallback payloads.

Indexes: balance `(user_id, created_at)`, `(exchange, asset)`, and snapshot `(user_id, created_at)`.

### `orders`

Guarded execution records default to paper/testnet. Live mode requires `LIVE_TRADING_ENABLED=true`, explicit confirmation, unlocked user state, verified trade-capable credentials, sufficient balance, a met trigger condition, and a unique user idempotency key.

Indexes: `user_id`, `symbol`, `status`, `exchange`, and unique `(user_id, idempotency_key)`.

### `api_usage_logs`

LLM token/cost tracking stores provider, model, token counts, estimated cost, request id, user id, and agent type. `QuotaService` returns `allow`, `downgrade`, or `block`; usage summaries warn at 80% of monthly budget and block after the budget is reached.

Indexes: `(user_id, created_at)` and `agent_type`.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `APP_NAME` | FastAPI app title. |
| `ENVIRONMENT` | `development`, `test`, or production-like value. |
| `API_PREFIX` | API router prefix, default `/api/v1`. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed by CORS. |
| `LIVE_TRADING_ENABLED` | Enables guarded live order execution when `true`; default is `false`. |
| `MONTHLY_LLM_BUDGET_USD` | Per-summary monthly LLM budget threshold for warnings/blocks. |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for backend persistence. Never expose to frontend. |
| `SUPABASE_JWT_AUDIENCE` | Expected Supabase JWT audience, default `authenticated`. |
| `SUPABASE_JWT_SECRET` | Optional legacy HS256 JWT secret fallback. |
| `SUPABASE_JWT_ISSUER` | Optional issuer override. Defaults to `{SUPABASE_URL}/auth/v1`. |
| `CREDENTIAL_ENCRYPTION_KEY` | Fernet key used to encrypt exchange credentials. |
| `AGENT_INGEST_API_KEY` | Shared secret for LangGraph result ingestion outside development. |
| `BINANCE_BASE_URL` | Binance static/polling API base URL. |
| `VNDIRECT_BASE_URL` | VNDirect static/polling API base URL. |

## Security Decisions

- Supabase access tokens are verified by issuer, audience, expiry, and `sub`; JWKS is used by default for asymmetric signing keys, with optional legacy HS256 secret support.
- User-owned profile, credential, and result operations derive `user_id` from the verified JWT, not from request bodies.
- Exchange API keys are accepted as Pydantic `SecretStr`, encrypted before persistence, and excluded from repository list selects and response schemas.
- Credential create/delete/verify audit events include `user_id`, exchange, request IP, action, and timestamp in credential metadata.
- `exchange_credentials` direct Data API access is revoked for `anon` and `authenticated`; the app enforces ownership when using the server-only service key.
- LangGraph ingestion is separated from frontend user auth and guarded by `X-Agent-Api-Key` outside development.
- Market WebSocket uses managed connections, emits normalized combined ticker/kline payloads, retries provider failures after 5 seconds, and falls back to HTTPS polling payloads.
- Order execution defaults to paper/testnet. Live mode is disabled unless explicitly configured and guarded by credential, confirmation, user-state, and idempotency checks.
- Withdrawal is never supported.

## PA2 SAD Component Mapping

- Presentation/API boundary: FastAPI routers expose frontend and agent contracts.
- Application services: `services/` contains profile, credential, market data, and AI result orchestration.
- Persistence component: `repositories/` maps service operations to Supabase PostgreSQL tables.
- IAM/security component: `dependencies/auth.py`, RLS policies, grants, and encrypted credential handling.
- External integration component: `external/binance.py` and `external/vndirect.py` isolate provider APIs and normalize in `MarketDataService`.
- AI agent integration component: `agent_results` endpoint and table persist LangGraph outputs for user-specific frontend retrieval.

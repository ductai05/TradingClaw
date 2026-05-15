# TradingClaw Backend Architecture

## Purpose

This backend provides the PA2 foundation for TradingClaw: authenticated user profile management, encrypted exchange credential storage, static market data access, and LangGraph AI insight persistence.

## Folder Structure

- `app/main.py`: FastAPI app factory, health route, router registration.
- `app/core/`: environment settings and credential encryption.
- `app/dependencies/`: Supabase JWT auth, service wiring, agent ingest key validation.
- `app/api/routes/`: HTTP route handlers.
- `app/schemas/`: Pydantic request/response contracts.
- `app/services/`: business rules and user ownership enforcement.
- `app/repositories/`: Supabase PostgreSQL access wrappers.
- `app/external/`: Binance and VNDirect polling clients.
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
| `PUT /api/v1/credentials/{exchange_name}` | Supabase JWT | Save or rotate Binance/VNDirect API keys. |
| `DELETE /api/v1/credentials/{exchange_name}` | Supabase JWT | Delete exchange credentials. |
| `GET /api/v1/market-data/{provider}/assets` | Public | List normalized static assets. |
| `GET /api/v1/market-data/{provider}/ticker/{symbol}` | Public | Fetch normalized polling ticker data. |
| `POST /api/v1/agent-results` | `X-Agent-Api-Key` | LangGraph agent insight ingestion. |
| `GET /api/v1/agent-results/me` | Supabase JWT | Frontend retrieval of user-specific AI results. |

## Database Tables

### `user_profiles`

Fields: `id`, `user_id`, `full_name`, `email`, `risk_level`, `investment_goal`, `onboarding_completed`, `created_at`, `updated_at`.

Indexes: `user_id`.

RLS: authenticated users can manage only rows where `auth.uid() = user_id`.

### `exchange_credentials`

Fields: `id`, `user_id`, `exchange_name`, `encrypted_api_key`, `encrypted_secret_key`, `key_label`, `metadata`, `created_at`, `updated_at`.

Indexes: `user_id`, `exchange_name`, `(user_id, exchange_name)`.

Security: RLS is enabled and direct `anon`/`authenticated` grants are revoked. The backend uses the server-only Supabase service key and always filters by authenticated `user_id`. Credentials are encrypted with Fernet before storage and response schemas never include encrypted or decrypted values. A TODO is present for future withdrawal-permission validation before trading actions are enabled.

### `agent_results`

Fields: `id`, `user_id`, `agent_name`, `asset_symbol`, `insight_type`, `summary`, `recommendation`, `confidence_score`, `payload`, `created_at`.

Indexes: `user_id`, `asset_symbol`, `created_at`, `(user_id, created_at)`.

RLS: authenticated users can read only their own results. Inserts are performed through the backend ingestion endpoint.

### `market_data_snapshots`

Optional persistence for static polling snapshots.

Fields: `id`, `provider`, `asset_symbol`, `price`, `payload`, `created_at`.

Indexes: `asset_symbol`, `created_at`, `(provider, asset_symbol, created_at)`.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `APP_NAME` | FastAPI app title. |
| `ENVIRONMENT` | `development`, `test`, or production-like value. |
| `API_PREFIX` | API router prefix, default `/api/v1`. |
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
- `exchange_credentials` direct Data API access is revoked for `anon` and `authenticated`; the app enforces ownership when using the server-only service key.
- LangGraph ingestion is separated from frontend user auth and guarded by `X-Agent-Api-Key` outside development.
- Market data clients are static/polling only. There is no streaming, no trading execution, and no withdrawal permission usage.

## PA2 SAD Component Mapping

- Presentation/API boundary: FastAPI routers expose frontend and agent contracts.
- Application services: `services/` contains profile, credential, market data, and AI result orchestration.
- Persistence component: `repositories/` maps service operations to Supabase PostgreSQL tables.
- IAM/security component: `dependencies/auth.py`, RLS policies, grants, and encrypted credential handling.
- External integration component: `external/binance.py` and `external/vndirect.py` isolate provider APIs and normalize in `MarketDataService`.
- AI agent integration component: `agent_results` endpoint and table persist LangGraph outputs for user-specific frontend retrieval.

# TradingClaw Backend - API & Implementation Reference

> **Source**: Migrated from `docs/api/backend-endpoints.md` on 2026-05-23.
> For high-level architecture see [`docs/backend/architecture/overview.md`](../architecture/overview.md); for database schema rationale see [`docs/backend/architecture/database-design.md`](../architecture/database-design.md).

## Purpose

This backend provides the PA2 foundation for TradingClaw: authenticated user profile management, encrypted exchange credential storage, market data access, WebSocket polling streams, Phase 3A in-memory bot simulation APIs, backend-mediated ML routes, and server-side Gemini AI features.

Phase 3A `/bots`, `/monitor/status`, `/monitor/alerts`, and `/tutor/explain` endpoints are simulation-only and deterministic. Later LLM-backed routes use Gemini only through backend environment variables. Users do not provide LLM API keys in browser requests.

## Folder Structure

- `src/apps/main.py`: FastAPI app factory, health route, router registration.
- `src/apps/core/`: environment settings and credential encryption.
- `src/apps/dependencies/`: Supabase JWT auth, service wiring, agent ingest key validation.
- `src/apps/api/routes/`: HTTP route handlers.
- `src/apps/schemas/`: Pydantic request/response contracts.
- `src/apps/services/`: business rules and user ownership enforcement.
- `src/apps/repositories/`: Supabase PostgreSQL access wrappers.
- `src/apps/external/`: exchange client wrappers, including the Binance Testnet sandbox client.
- `src/apps/tests/`: offline unit/API tests with fake repositories and clients.
- `src/db/`: SQL table definitions, indexes, grants, and RLS policies.

## API Endpoints

| Endpoint | Auth | Purpose | Status |
| --- | --- | --- | --- |
| `GET /health` | Public | Runtime health check. | ✅ Phase 1 |
| `GET /api/v1/profiles/me` | Supabase JWT | Fetch current user's profile. | ✅ Phase 1 |
| `POST /api/v1/profiles/me` | Supabase JWT | Create current user's profile. | ✅ Phase 1 |
| `PATCH /api/v1/profiles/me` | Supabase JWT | Update current user's profile. | ✅ Phase 1 |
| `DELETE /api/v1/profiles/me` | Supabase JWT | Delete current user's profile. | ✅ Phase 1 |
| `GET /api/v1/credentials` | Supabase JWT | List saved exchanges without secret material. | ✅ Phase 1 |
| `GET /api/v1/credentials/{exchange_name}` | Supabase JWT | Read masked exchange credential metadata. | ✅ Phase 1 |
| `PUT /api/v1/credentials/{exchange_name}` | Supabase JWT | Save or rotate active Binance credential namespaces. | ✅ Phase 1 |
| `POST /api/v1/credentials/{exchange_name}/verify` | Supabase JWT | Verify provider permissions and reject withdrawal-capable usage. | 🔜 Phase 2 |
| `DELETE /api/v1/credentials/{exchange_name}` | Supabase JWT | Delete exchange credentials. | ✅ Phase 1 |
| `GET /api/v1/candles` | Public | Fetch normalized Binance Testnet candles only. | Binance sandbox |
| `GET /api/v1/balances` | Supabase JWT | Fetch virtual Binance Testnet balances for `binance_testnet` credentials. | Binance sandbox |
| `POST /api/v1/orders` | Supabase JWT | Place Binance Testnet Spot Market or Limit sandbox orders only. | Binance sandbox |
| `GET /api/v1/market-data/{provider}/assets` | Public | List normalized static assets. | ✅ Phase 2 |
| `GET /api/v1/market-data/{provider}/ticker/{symbol}` | Public | Fetch normalized polling ticker data with safe fallback. | ✅ Phase 2 |
| `GET /api/v1/market-data/{provider}/ohlcv/{symbol}` | Public | Fetch OHLCV/kline data where available. | ✅ Phase 2 |
| `WS /ws/market/{symbol}` | Public | Stream normalized ticker payloads via polling fallback. | ✅ Phase 2 |
| `POST /api/v1/bots/simulations` | Supabase JWT | Create an in-memory trailing stop or OCO simulation; no orders, no persistence. | ✅ Phase 3A |
| `GET /api/v1/bots/simulations` | Supabase JWT | List the current user's in-memory bot simulations. | ✅ Phase 3A |
| `GET /api/v1/bots/simulations/{simulation_id}` | Supabase JWT | Read a current user's in-memory simulation. | ✅ Phase 3A |
| `POST /api/v1/bots/simulations/{simulation_id}/ticks` | Supabase JWT | Manually inject one REST tick into a simulation. | ✅ Phase 3A |
| `POST /api/v1/bots/simulations/{simulation_id}/stop` | Supabase JWT | Stop a running simulation. | ✅ Phase 3A |
| `GET /api/v1/monitor/status` | Supabase JWT | Return Phase 3A simulation counts and deterministic component health. | ✅ Phase 3A |
| `GET /api/v1/monitor/alerts` | Supabase JWT | Return current-user simulation alerts, newest first. | ✅ Phase 3A |
| `POST /api/v1/tutor/explain` | Supabase JWT | Return deterministic rule-based explanations; alert explanations are owner-scoped. | ✅ Phase 3A |
| `POST /api/v1/tutor/feedback` | Supabase JWT | Gemini-backed tutor feedback for `journal_feedback` and `market_analysis` contexts. Falls back to deterministic guidance when server-side Gemini config is missing or the call fails. Raw journal notes are never echoed or logged. | ✅ Phase 3B |
| `GET /api/v1/dashboard/portfolio` | Supabase JWT | Return current-user portfolio summary from existing snapshots, or explicit unavailable state. | Phase E0 |
| `GET /api/v1/dashboard/portfolio/history` | Supabase JWT | Return current-user portfolio value points from existing snapshots, or explicit unavailable state. | Phase E0 |
| `GET /api/v1/dashboard/market-trend/{symbol}` | Supabase JWT | Return Binance ticker/OHLCV trend with AI/news/ML fields explicitly unavailable. | Phase E0 |
| `GET /api/v1/dashboard/bot-status` | Supabase JWT | Return current-user in-memory simulation counts for dashboard bot status. | Phase E0 |
| `GET /api/v1/dashboard/alerts` | Supabase JWT | Return current-user simulation/system alerts only. | Phase E0 |
| `GET /api/v1/dashboard/recent-activity` | Supabase JWT | Return current-user Binance Spot Testnet sandbox order activity only. | Phase E0 |
| `GET /api/v1/dashboard/status` | Supabase JWT | Return backend/component status and unsupported AI/news/ML states. | Phase E0 |
| `GET /api/v1/dashboard/news` | Supabase JWT | Return latest backend-scored financial news from RSS/API/TinyFish ingestion. | News ingestion |
| `GET /api/v1/ml/status` | Supabase JWT | Return sanitized main-backend ML gateway and model availability state. | Phase F0 |
| `POST /api/v1/ml/kronos/forecast` | Supabase JWT | Run a backend-mediated Kronos forecast with validated candle input. | Phase F0 |
| `POST /api/v1/ml/finbert/sentiment` | Supabase JWT | Run backend-mediated FinBERT sentiment scoring without echoing raw text. | Phase F0 |
| `POST /api/v1/ml/isolation-forest/anomaly` | Supabase JWT | Run backend-mediated Isolation Forest anomaly detection with validated features. | Phase F0 |
| `GET /api/v1/ml/history/runs` | Supabase JWT | List persisted ML model run metadata visible to the current user. | Phase F5 |
| `GET /api/v1/ml/kronos/forecasts` | Supabase JWT | List persisted Kronos forecast records with stale metadata and no advice. | Phase F5 |
| `GET /api/v1/ml/finbert/sentiment` | Supabase JWT | List persisted FinBERT sentiment records without raw text. | Phase F5 |
| `GET /api/v1/ml/isolation-forest/anomalies` | Supabase JWT | List persisted Isolation Forest anomaly records. | Phase F5 |
| `POST /api/v1/agent-results` | `X-Agent-Api-Key` | Legacy/planned agent result ingestion; not used by Phase 3A Monitor/Tutor. | ✅ Phase 1 |
| `GET /api/v1/agent-results/me` | Supabase JWT | Frontend retrieval of user-specific AI results. | ✅ Phase 1 |
| `POST /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}` | Supabase JWT | Create typed agent output for the current user. | 🔜 Phase 2 |
| `GET /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}` | Supabase JWT | List typed agent outputs for the current user. | 🔜 Phase 2 |
| `GET /api/v1/agent-outputs/{insight\|monitor\|tutor\|backtest\|riskguard}/{result_id}` | Supabase JWT | Read one typed agent output owned by the current user. | 🔜 Phase 2 |
| `POST /api/v1/monitor/trigger` | Supabase JWT | Store monitor output placeholder/stable JSON. | 🔜 Phase 2 |
| `GET /api/v1/monitor` | Supabase JWT | List current user's monitor outputs. | 🔜 Phase 2 |
| `POST /api/v1/tutor/trigger` | Supabase JWT | Store tutor output placeholder/stable JSON. | 🔜 Phase 2 |
| `GET /api/v1/tutor` | Supabase JWT | List current user's tutor outputs. | 🔜 Phase 2 |
| `POST /api/v1/smart-orders` | Supabase JWT | Create price alert, trailing stop, or OCO alert/execution intent. | 🔜 Phase 2 |
| `GET /api/v1/smart-orders` | Supabase JWT | List current user's smart orders. | 🔜 Phase 2 |
| `POST /api/v1/smart-orders/evaluate` | Supabase JWT | Evaluate active smart orders against a tick. | 🔜 Phase 2 |
| `POST /api/v1/orders` | Supabase JWT | Place guarded paper/testnet/live order request. | 🔜 Phase 2 |
| `GET /api/v1/orders` | Supabase JWT | List current user's order records. | 🔜 Phase 2 |
| `POST /api/v1/llm-usage` | Supabase JWT | Planned direct usage write route. Active Gemini usage logging is request-scoped middleware writing `llm_token_logs`. | 🔜 Phase 2 |
| `GET /api/v1/llm-usage/me/summary` | Supabase JWT | Summarize current user's quota usage. | 🔜 Phase 2 |
| `GET /api/v1/llm-usage/admin/summary` | Admin JWT | Summarize all usage. | 🔜 Phase 2 |

Binance sandbox routes are Testnet-only. `LIVE_TRADING_ENABLED=true` does not unlock live trading for these routes. Unsupported legacy provider values fail validation before service dispatch, and legacy Binance OHLCV delegates to the sandbox candle service.

Phase 3A `/bots`, `/monitor/status`, `/monitor/alerts`, and `/tutor/explain` endpoints are simulation-only. They must not be implemented by reusing persisted smart-order execution, order placement, LLM provider chains, LangGraph, or BE-6.5 behavior.

## Backend D0.1 Active Market Contracts

Status: implemented and covered by backend tests. Apply `src/db/005_market_phase_d_contracts.sql` before relying on these persistence-backed fields in an environment.

| Endpoint | Auth | Purpose | Status |
| --- | --- | --- | --- |
| `POST /api/v1/credentials/{exchange_name}/validate` | Supabase JWT | Perform a real provider capability check and persist sanitized credential status. `binance_testnet` uses account balance retrieval first. | Implemented Backend D0.1 |
| `PATCH /api/v1/credentials/{exchange_name}/state` | Supabase JWT | Enable or disable a saved credential without deleting encrypted values. Disabled credentials cannot validate, fetch balances, or place sandbox orders. | Implemented Backend D0.1 |
| `GET /api/v1/orders` | Supabase JWT | List current user's persisted sandbox order records with URL-safe opaque cursor pagination. | Implemented Backend D0.1 |
| `GET /api/v1/orders/{order_id}` | Supabase JWT | Read one owner-scoped sandbox order record with fills and status events. Cross-user reads return 404. | Implemented Backend D0.1 |
| `GET /api/v1/market-data/{provider}/asset-summaries` | Public | Return batch asset selector data with ticker fields, trading rules, and explicit funding support state. | Implemented Backend D0.1 |
| `GET /api/v1/market-data/{provider}/order-book/{symbol}` | Public | Return read-only on-demand order book depth. | Implemented Backend D0.1 |
| `GET /api/v1/market-data/{provider}/trades/{symbol}` | Public | Return read-only on-demand recent trades. | Implemented Backend D0.1 |

Backend D0.1 safety rules:

- Credential `connected` status must require a real provider capability check. Namespace-only validation is insufficient.
- Sandbox order history must remain Binance Spot Testnet only.
- Funding is explicitly unsupported for current Spot Testnet scope unless a later approved contract adds a real funding source.
- Order book and recent trades should not be persisted for Backend D0.1.
- No endpoint may expose raw API keys, encrypted keys, request signatures, provider payloads, JWTs, service role keys, ML keys, or account secrets.
- No endpoint may enable live trading.

## Phase E0 Dashboard Data Contracts

Status: implemented as backend/data preparation for Phase E Dashboard integration.

| Endpoint | Auth | Data source | Contract behavior |
| --- | --- | --- | --- |
| `GET /api/v1/dashboard/portfolio` | Supabase JWT | `portfolio_snapshots` read through `PortfolioRepository` | Returns latest current-user `total_value_usd`, change from the previous snapshot when present, or `state="unavailable"` with `portfolio_snapshot_writer_missing`. |
| `GET /api/v1/dashboard/portfolio/history` | Supabase JWT | `portfolio_snapshots` | Returns chronological current-user points when snapshots exist, or an explicit unavailable state when no points exist. |
| `GET /api/v1/dashboard/market-trend/{symbol}` | Supabase JWT | Existing Binance ticker and OHLCV contracts | Returns real ticker/OHLCV data for the requested Spot/Testnet symbol. AI prediction, news, sentiment, and ML fields are marked unavailable. |
| `GET /api/v1/dashboard/bot-status` | Supabase JWT | `SimulationStore` | Returns current-user simulation counts and labels the source as `in_memory_simulation`, not durable bot inventory. |
| `GET /api/v1/dashboard/alerts` | Supabase JWT | `SimulationStore` alerts | Returns simulation/system alerts only. This is not a persistent notification center. |
| `GET /api/v1/dashboard/recent-activity` | Supabase JWT | D0.1 sandbox order history | Returns current-user Binance Spot Testnet sandbox orders only. |
| `GET /api/v1/dashboard/status` | Supabase JWT | App state component checks | Returns connected, degraded, or unavailable component states and unsupported AI/news/ML states. |
| `GET /api/v1/dashboard/news` | Supabase JWT | `NewsService` over `news_articles` | Returns latest persisted articles. When the table is empty, the service attempts on-demand ingestion from RSS, optional news APIs, and TinyFish when configured. |

Phase E0 does not add migrations. Portfolio values become `available` only when existing `portfolio_snapshots` rows with `total_value_usd` exist for the authenticated user. The active backend still lacks a portfolio snapshot writer, durable bot definitions, durable bot run history, and persistent notification state.

Safety rules:

- Dashboard routes derive user ownership from the Supabase JWT and never from request bodies.
- Dashboard routes must not return raw credentials, provider payloads, JWTs, service role keys, ML keys, or account secrets.
- Recent activity is sandbox/Testnet order history only and does not include live, futures, margin, leverage, or withdrawal activity.
- Dashboard market-trend AI prediction and generic ML fields remain unavailable
  until a later approved frontend phase consumes the Phase F0 backend ML gateway.
  News is exposed through the separate `/dashboard/news` feed and scored through
  the backend news pipeline when FinBERT and sources are configured.

## Phase F0 ML Gateway Contracts

Status: implemented as backend-mediated ML gateway preparation for Phase F frontend work.

| Endpoint | Auth | Upstream source | Contract behavior |
| --- | --- | --- | --- |
| `GET /api/v1/ml/status` | Supabase JWT | External ML service health through server-side client | Returns gateway state plus Kronos, FinBERT, and Isolation Forest availability. Missing config, timeout, and upstream failures return typed unavailable states. |
| `POST /api/v1/ml/kronos/forecast` | Supabase JWT | External ML service Kronos forecast through server-side client | Accepts validated symbol, interval, horizon, and OHLCV candle window. Returns forecast points, safe model metadata, generated timestamp, and `advisory="not_trading_advice"`. |
| `POST /api/v1/ml/finbert/sentiment` | Supabase JWT | External ML service FinBERT endpoint through server-side client | Accepts bounded text input, returns label, score, probabilities, and safe model metadata. The gateway does not echo raw text. |
| `POST /api/v1/ml/isolation-forest/anomaly` | Supabase JWT | External ML service Isolation Forest endpoint through server-side client | Accepts a finite numeric feature vector and optional symbol/interval context. Returns anomaly flag, score, threshold, severity, and safe model metadata. |
| `POST /api/v1/ml/composite/signal` | Supabase JWT | Persisted ML history plus optional server-side Gemini narration | Combines Kronos, Isolation Forest, and FinBERT history. When `use_llm=true`, narration uses backend Gemini config only. |

Phase F0 does not add database migrations or persistence. It does not implement Dashboard, Market, or Reports ML widgets. Browser clients must call only the main backend routes under `/api/v1/ml`; they must not call the external ML service directly.

Safety rules:

- ML routes derive user identity from the Supabase JWT and never from request bodies.
- The ML service base URL, service key, protected request header, provider credentials, raw upstream payloads, and raw FinBERT text are not returned by API responses.
- Timeout, unavailable, invalid request, model error, and upstream error states are represented with sanitized typed fields.
- Kronos forecasts are not trading advice and do not enable order execution.
- Phase F0 does not change sandbox orders, bot execution, exchange credentials, Supabase Auth, frontend mocks, or live trading. LLM narration uses backend Gemini configuration only.

## Phase F5 ML History Read Contracts

Status: implemented as authenticated read routes over the Phase F4 ML
persistence tables. Phase F5 does not add gateway persistence writes, frontend
ML history UI, report mock removal, provider backend changes, Supabase Auth
changes, raw FinBERT text storage, or live trading.

| Endpoint | Auth | Data source | Contract behavior |
| --- | --- | --- | --- |
| `GET /api/v1/ml/history/runs` | Supabase JWT | `ml_model_runs` through `MLHistoryRepository` | Supports `limit`, `cursor`, `model_family`, `status`, `visibility`, and `include_expired`. Returns `public_market` rows and the current user's `user_private` rows only. |
| `GET /api/v1/ml/kronos/forecasts` | Supabase JWT | `ml_forecasts` | Supports `symbol`, `timeframe`, `visibility`, `limit`, `cursor`, and `include_expired`. Returns forecast payloads, stale metadata, and `advisory="not_trading_advice"`. |
| `GET /api/v1/ml/finbert/sentiment` | Supabase JWT | `ml_sentiment_results` | Supports `symbol`, `source_type`, `visibility`, `limit`, `cursor`, and `include_expired`. Returns source references, hashes, sanitized metadata, labels, scores, and probabilities. It does not return raw text. |
| `GET /api/v1/ml/isolation-forest/anomalies` | Supabase JWT | `ml_anomaly_events` | Supports `symbol`, `timeframe`, `severity`, `visibility`, `limit`, `cursor`, and `include_expired`. Returns anomaly score, threshold, flag, severity, stale metadata, and source feature-window metadata. |

History route state rules:

- `state="available"` means at least one visible row matched the filters.
- `state="empty"` means persistence is reachable but no visible row matched.
- `state="unavailable"` with `unavailable_reason="persistence_unavailable"`
  means the repository could not read the persistence layer.
- Expired records are hidden by default. `include_expired=true` returns them
  with `is_stale=true` when their `expires_at` is in the past.

History route safety rules:

- Routes derive ownership from the Supabase JWT. They never accept `user_id`
  filters from clients.
- Public-market rows are returned only when `visibility="public_market"` and
  `user_id` is null. User-private rows are returned only for the current user.
- Responses omit `user_id`, raw FinBERT text, raw provider payloads, prompt or
  completion text, request headers, exchange credentials, ML secrets, Supabase
  tokens, and service-role secrets.
- The service recursively drops suspicious metadata keys before returning
  summaries or metadata to frontend clients.
- Phase F5 keeps the Phase F0 gateway transient by default. Gateway calls still
  do not write these tables.

## Database Tables

> For complete table documentation with design rationale, see [`architecture/database-design.md`](../architecture/database-design.md).

### `user_profiles`

Fields: `id`, `user_id`, `full_name`, `email`, `risk_level`, `investment_goal`, `onboarding_completed`, `user_state`, `created_at`, `updated_at`.
Indexes: `user_id`. RLS: authenticated users can manage only rows where `auth.uid() = user_id`.

### `exchange_credentials`

Fields: `id`, `user_id`, `exchange_name`, `encrypted_api_key`, `encrypted_secret_key`, `key_label`, `metadata`, `enabled`, `connection_status`, `last_checked_at`, `last_error_code`, `last_error_message`, `capabilities`, `status_updated_at`, `created_at`, `updated_at`.
Security: RLS is enabled and direct `anon`/`authenticated` grants are revoked.

### `agent_results` (LEGACY)

> **⚠️ Legacy table**: New code should use the typed `agent-outputs` endpoints and their corresponding tables instead.

Fields: `id`, `user_id`, `agent_name`, `asset_symbol`, `insight_type`, `summary`, `recommendation`, `confidence_score`, `payload`, `created_at`.

### `smart_orders` / `smart_order_events`

Smart-order persistence is future/planned context for later phases. Phase 3A does not use these tables; it stores simulation state and alerts in memory only.

### `orders`

Backend D0.1 uses `orders` for persisted Binance Spot Testnet sandbox order history only. The sandbox service writes `source=binance_testnet`, `account_mode=sandbox`, and `mode=testnet`; `src/db/005_market_phase_d_contracts.sql` adds constraints that prevent D0.1 rows from representing live trading. Any future live mode must require a separate approved migration and backend safety review.

### `order_fills` / `order_status_events`

Backend D0.1 adds owner-readable, service-written fill and status-event tables for sandbox order detail. Browser clients can select their own rows through RLS but cannot directly insert, update, or delete these records.

### `portfolio_snapshots`

Phase E0 reads this existing owner-scoped table for dashboard portfolio summary and history. Rows must include `total_value_usd` to become dashboard value points. No Phase E0 writer or migration was added, so missing rows return explicit unavailable states instead of fabricated portfolio values.

### `api_usage_logs`

Gemini token/cost tracking uses `llm_token_logs` through request-scoped
middleware. `api_usage_logs` is legacy/planned context and is not used for
active Gemini logging.

### `ml_model_runs`

Phase F4 adds sanitized ML execution metadata for durable history. Phase F5
adds authenticated read routes over these rows. Rows
separate public-market records from user-private records through `visibility`
and `user_id` constraints. Browser roles may read only allowed rows through RLS
and may not write records directly.

### `ml_forecasts`

Phase F4 adds Kronos forecast records linked to `ml_model_runs`. Forecast rows
store symbol, timeframe, horizon, forecast payloads, source candle metadata,
stale and retention timestamps, and `advisory="not_trading_advice"`. Phase F5
exposes read-only history through `/api/v1/ml/kronos/forecasts`.

### `ml_sentiment_results`

Phase F4 adds FinBERT sentiment records linked to `ml_model_runs`. Rows store
source references, hashes, optional sanitized title/snippet metadata, label,
score, confidence, probabilities, and retention metadata. The schema does not
store raw FinBERT text by default. Phase F5 exposes read-only history through
`/api/v1/ml/finbert/sentiment`.

### `ml_anomaly_events`

Phase F4 adds Isolation Forest anomaly records linked to `ml_model_runs`. Rows
store symbol, timeframe, anomaly score, threshold, anomaly flag, severity,
source feature window metadata, and retention timestamps. Phase F5 exposes
read-only history through `/api/v1/ml/isolation-forest/anomalies`.

## Environment Variables

> For the full consolidated reference, see [`deployment/environment-variables.md`](../deployment/environment-variables.md).

| Variable | Purpose |
| --- | --- |
| `APP_NAME` | FastAPI app title. |
| `ENVIRONMENT` | `development`, `test`, or production-like value. |
| `API_PREFIX` | API router prefix, default `/api/v1`. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed by CORS. |
| `LIVE_TRADING_ENABLED` | Future guarded live-order flag; **default is `false`** and Phase 3A does not read it. |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key. Never expose to frontend. |
| `CREDENTIAL_ENCRYPTION_KEY` | Fernet key for exchange credential encryption. |
| `AGENT_INGEST_API_KEY` | Shared secret for legacy/planned agent result ingestion; not required by Phase 3A Monitor/Tutor. |
| `BINANCE_BASE_URL` | Binance static/polling API base URL. |
| `ML_SERVICE_BASE_URL` | Server-side external ML service origin for the main-backend gateway. Leave empty to return unavailable ML states. |
| `ML_SERVICE_API_KEY` | Server-side ML service credential. Never expose to frontend. |
| `ML_SERVICE_TIMEOUT_SECONDS` | Timeout for backend-to-ML service calls. |

## Security Decisions

- Supabase access tokens are verified by issuer, audience, expiry, and `sub`; JWKS is used by default for asymmetric signing keys.
- User-owned operations derive `user_id` from the verified JWT, not from request bodies.
- Exchange API keys are accepted as Pydantic `SecretStr`, encrypted before persistence.
- `exchange_credentials` direct Data API access is revoked for `anon` and `authenticated`.
- Legacy/planned agent-result ingestion is guarded by `X-Agent-Api-Key` outside development.
- Market WebSocket uses managed connections, emits normalized payloads, retries after 5s, falls back to HTTPS polling.
- Order execution is outside Phase 3A. Future order execution must default to paper/testnet, with live mode disabled unless explicitly configured and guarded.
- **Withdrawal is never supported.**

## Unit Test References

- src/apps/tests/api/test_auth_routes.py
- src/apps/tests/api/test_agent_results_routes.py
- src/apps/tests/api/test_binance_sandbox_openapi.py
- src/apps/tests/api/test_binance_sandbox_routes.py
- src/apps/tests/api/test_bot_routes.py
- src/apps/tests/api/test_credential_routes.py
- src/apps/tests/api/test_dashboard_routes.py
- src/apps/tests/api/test_health_routes.py
- src/apps/tests/api/test_market_data_routes.py
- src/apps/tests/api/test_market_phase_d_routes.py
- src/apps/tests/api/test_monitor_routes.py
- src/apps/tests/api/test_profile_routes.py
- src/apps/tests/api/test_tutor_routes.py
- src/apps/tests/api/test_ws_market_routes.py
- src/apps/tests/core/test_app_config.py
- src/apps/tests/core/test_binance_sandbox_config.py
- src/apps/tests/core/test_encryption.py
- src/apps/tests/db/test_market_phase_d_migration.py
- src/apps/tests/db/test_ml_result_persistence_migration.py
- src/apps/tests/db/test_provider_purge_migration.py
- src/apps/tests/external/test_binance_client.py
- src/apps/tests/external/test_binance_sandbox_client.py
- src/apps/tests/external/test_binance_ws.py
- src/apps/tests/integration/test_real_api.py
- src/apps/tests/security/test_secret_hygiene.py
- src/apps/tests/services/test_agent_result_service.py
- src/apps/tests/services/test_binance_sandbox_service.py
- src/apps/tests/services/test_bot_engine.py
- src/apps/tests/services/test_bot_sandbox_execution.py
- src/apps/tests/services/test_bot_tick_evaluator.py
- src/apps/tests/services/test_credential_service.py
- src/apps/tests/services/test_market_data_service.py
- src/apps/tests/services/test_ml_history_service.py
- src/apps/tests/services/test_monitor_service.py
- src/apps/tests/services/test_profile_service.py
- src/apps/tests/services/test_simulation_store.py
- src/apps/tests/services/test_tutor_service.py
- src/apps/tests/services/test_websocket_manager.py
- src/apps/tests/test_ml_client.py
- src/apps/tests/test_ml_history_routes.py
- src/apps/tests/test_ml_routes.py

Future smart-order persistence, order execution, and provider-cost tests are not Phase 3A tests.

## Demo Procedure

1. Start the backend: `uvicorn src.apps.main:app --reload`
2. Open Swagger UI at `/docs`
3. Authenticate via Supabase JWT
4. Create a profile via `POST /api/v1/profiles/me`
5. Store exchange credentials via `PUT /api/v1/credentials/binance`
6. Fetch market data via `GET /api/v1/market-data/binance/ticker/BTCUSDT`
7. For Phase 3A, follow Demo 6-9 in `docs/backend/testing/demo-guide.md`
8. For Phase E0 dashboard contracts, follow Demo 10 in `docs/backend/testing/demo-guide.md`
9. For Phase F0 backend-mediated ML contracts, follow Demo 11 in `docs/backend/testing/demo-guide.md`

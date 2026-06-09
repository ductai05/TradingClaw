# TradingClaw Database Schema Persistence Audit

Status: audit complete
Scope: database schema and persistence readiness only
Date: 2026-06-06

This audit checks whether the current schema and active backend persistence layer can support the next TradingClaw real-data phases:

- Phase D: Market trading workspace
- Phase E: Dashboard real data
- Phase F: backend-mediated ML integration
- Credential validation and status
- Portfolio history
- Sandbox order history
- Bot persistence
- Journal persistence
- Alerts and notification state
- ML-derived forecast, sentiment, and anomaly records

No product code, backend route, frontend UI, database migration, live trading, or ML integration change was made for this audit.

## Evidence Reviewed

Project instructions and planning:

- `AGENTS.md`
- `src/web/AGENTS.md`
- `specs/016-tradingclaw-ui-program/plan.md`
- `specs/016-tradingclaw-ui-program/tasks.md`
- `docs/design/backend-frontend-api-gap-audit.md`

Database schema files:

- `src/db/001_backend_tables.sql`
- `src/db/002_v1_schema.sql`
- `src/db/003_allow_binance_testnet_credentials.sql`
- `src/db/004_vndirect_purge_and_llm_token_logs.sql`

Backend docs and implementation areas:

- `docs/backend/README.md`
- `docs/backend/getting-started.md`
- `docs/backend/architecture/overview.md`
- `docs/backend/architecture/database-design.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/services/auth-iam.md`
- `docs/backend/services/binance-sandbox.md`
- `docs/backend/services/bot-engine.md`
- `docs/backend/deployment/environment-variables.md`
- `docs/backend/deployment/ml-service-deployment.md`
- `docs/backend/testing/testing-strategy.md`
- `docs/backend/testing/demo-guide.md`
- `src/apps/repositories/*`
- `src/apps/services/*`
- `src/apps/schemas/*`

Frontend persistence fallback reviewed:

- `src/web/src/features/journal/journal-storage.ts`
- `src/web/src/features/journal/types.ts`

## Executive Finding

The database has a useful Phase 1 and Phase 2 foundation, especially for profiles, encrypted exchange credentials, user-owned balances, portfolio snapshots, public market assets, public signal records, and LLM token usage logs. However, several active backend services still use in-memory or on-demand data instead of durable persistence. That means the schema alone does not yet unblock broad real-data integration.

The highest-impact readiness gaps are:

- Credential validation state is not persisted.
- Sandbox order history and fills are not persisted.
- Bot definitions, simulation state, simulation history, and simulation alerts are in memory.
- Journal entries are stored in browser `localStorage`.
- Portfolio tables exist, but active portfolio repositories and snapshot writers are missing.
- General notification or alert read/close state is missing.
- ML deployment exists, but there is no backend-mediated ML result persistence model for Kronos, FinBERT, or Isolation Forest records.

## Current Schema Support Summary

| Area | Current schema support | Active service support | Readiness |
| --- | --- | --- | --- |
| User profiles | `user_profiles` with `user_id`, email, risk level, state JSON, timestamps, RLS | Active `ProfileRepository` | Ready for profile-backed UI |
| Credentials | `exchange_credentials` stores encrypted keys and metadata with direct client access revoked | Active credential repository and encryption service | Partially ready. Missing status, validation, disabled, and checked timestamp fields |
| Portfolio current balances | `balances` has user, exchange, asset, total, available, locked, unique key, RLS | No active portfolio repository found | Schema partial, service gap blocks dashboard real data |
| Portfolio snapshots | `portfolio_snapshots` has user, exchange, payload, total value USD, timestamp, RLS | No active snapshot writer found | Schema partial, service gap blocks portfolio history |
| Orders | `orders` exists with user, exchange, symbol, side, quantity, mode, status, metadata, timestamps, RLS | Sandbox order service keeps idempotency records in memory | Schema partial, service gap blocks order log and trade history |
| Smart orders | `smart_orders` and `smart_order_events` exist | Current bot simulation uses in-memory store, not these tables | Not ready for bot persistence |
| Market assets | `assets` exists with symbol metadata and authenticated read | Market service fetches on demand and does not populate assets | Partial support |
| Market snapshots | `market_data_snapshots` exists for provider, asset, price, payload | No active market snapshot writer found | Partial support |
| News and sentiment | `news_articles` and `market_sentiment` exist | No active FinBERT persistence service found | Partial support for public sentiment |
| Signals | `signals` and `signal_explanations` exist | No active Kronos or anomaly persistence service found | Partial support for public signal explanation records |
| LLM token logs | `llm_token_logs` exists and stores token counts and cost metadata only | Active middleware and repository | Ready for LLM usage accounting |
| Journal | No durable journal table found | Frontend uses `localStorage` fallback | Not ready for multi-device persistence |
| Alerts and notifications | `smart_order_events` and `system_logs` exist, but no user notification state table | Simulation alerts live in memory | Not ready for persistent notification state |
| ML records | Public signal and sentiment tables exist, but no dedicated model run, forecast, anomaly, or per-user ML result tables | ML service deployment is documented, backend mediation not yet persisted | Not ready for Phase F |

## Prioritized Persistence Gap Table

| Feature | Current schema support | Missing table, field, index, or RLS | Backend service impact | Frontend impact | Risk | Recommended phase |
| --- | --- | --- | --- | --- | --- | --- |
| Credential validation status | `exchange_credentials` stores encrypted credentials and metadata. Direct anon and authenticated table access is revoked | Add status fields such as `connection_status`, `enabled`, `last_checked_at`, `last_error_code`, `last_error_at`, and optional validation event history. Add index on `(user_id, exchange_name, last_checked_at desc)` | Credential service must persist validation result after balance check or provider capability check | Settings can show Connected, Error, Disconnected, and checked timestamp without guessing | High. Current UI can only infer status from existence, which is unsafe | Phase G2 before Phase D |
| Credential capability validation | No explicit capability table | Add credential capability or validation result metadata for balance, market data, sandbox order, stream support | Backend can explain why a credential is valid for one action but not another | Market order panel can disable unsupported actions safely | High. Prevents accidental assumptions about usable credentials | Phase G2 before Phase D |
| Sandbox order history | `orders` exists but active sandbox execution does not write to it | Add or align fields for sandbox source, exchange order id, client order id, original quantity, executed quantity, cumulative quote quantity, credential id, submitted timestamp, and service-owned writes. Add indexes on `(user_id, created_at desc)`, `(user_id, status, created_at desc)`, and `(user_id, symbol, created_at desc)` | Binance sandbox service needs an order repository and must write results from Testnet responses | Market order log and dashboard recent activity can show durable order history | High. Current order log would disappear on restart | Phase G2 before Phase D |
| Order fills and trade logs | Sandbox response schema has fills inline, but no fills table | Add `order_fills` or `trade_fills` with `order_id`, price, quantity, commission asset, commission amount, trade id, fill timestamp, and RLS through owner relationship | Sandbox service needs to persist fills atomically with order result | Market trade log can show fills and execution detail | High. Required for credible trade history | Phase G2 before Phase D |
| Order status events | `smart_order_events` exists for smart orders, not generic sandbox orders | Add `order_status_events` or normalize an event table linked to `orders` | Backend can track submitted, accepted, filled, partially filled, rejected, cancelled, failed | UI can show progress and failure detail | Medium | Phase G2 before Phase D |
| Portfolio current holdings | `balances` has normalized current holdings, ownership, and RLS | Confirm use as canonical table. Add service-level update semantics and optional `source_checked_at`. Existing check and unique key are useful | Balance fetch and credential validation can upsert holdings | Dashboard and order panel can show real balances | High. Dashboard real data blocked without active writer | Phase G2 before Phase E |
| Portfolio value snapshots | `portfolio_snapshots` has `total_value_usd` and payload | Add `portfolio_snapshot_items` for asset-level values, quantities, quote currency, source price, and timestamp. Add indexes on `(user_id, created_at desc)` and `(user_id, exchange, created_at desc)` if absent | Backend monitor or balance service must write periodic snapshots | Dashboard portfolio value chart can use real historical points | High | Phase G2 before Phase E |
| Bot definitions | `smart_orders` exists but does not match current bot simulation definitions | Add `bot_definitions` with user ownership, name, strategy, symbol, parameters, risk controls, mode fixed to simulation or sandbox unless explicitly enabled later, status, timestamps, and RLS | Bot service must save and load bot definitions | Bots page can survive refresh and restart | High. Current bots are not durable | Phase G2 before Phase E |
| Bot simulation runs | Current simulation store is in memory | Add `bot_simulation_runs` with definition id, status, started, stopped, summary, execution intent, and result payload | Simulation service must persist run lifecycle | Dashboard bot status and Bots page can display historical runs | High | Phase G2 before Phase E |
| Bot simulation events and alerts | `smart_order_events` exists but current simulation alerts are in memory | Add `bot_simulation_events` and optional `bot_simulation_alerts`, or use a generic notification table with source references | Monitor service can read durable alerts and recent events | Alerts and bot details can survive reload | Medium | Phase G2 before Phase E |
| Journal persistence | No journal table. Frontend uses `localStorage` | Add `journal_entries` with user ownership, title, date, symbol, trade type, prices, PnL, emotion, outcome, notes, tags, timestamps, and RLS. Add tag GIN index if tags are JSON or text array | Backend needs journal CRUD routes and repository | Journal becomes multi-device and no longer depends on browser storage | Medium | Phase G2 or Phase H after Dashboard blockers |
| Journal attachments metadata | No attachment table | Add `journal_attachments` with entry id, type, label, source id, metadata, created timestamp, ownership via entry | Backend can attach bot, alert, report, or signal references | Journal modal can safely attach context without storing unsafe blobs | Medium | Phase G2 or Phase H |
| Persistent notifications | No general user notification table | Add `notifications` with user id, source type, source id, severity, title, message, status/read/closed state, dedupe key, created timestamp. Add indexes on `(user_id, status, created_at desc)` and unique dedupe where appropriate | Monitor, credential, bot, and ML services can emit durable user notifications | Toast close, close-all, and notification center can persist state | Medium | Phase G2 before Phase E |
| Alerts by source | `smart_order_events` and `system_logs` are not enough for all user-facing alerts | Add source-specific references for credential, bot, market, ML, and system alerts | Backend can avoid mixing system logs with user alerts | UI can filter alerts by type and source | Medium | Phase E |
| Market candle history cache | `market_data_snapshots` stores price payload snapshots, not OHLCV intervals | Optional `market_candles` table with provider, symbol, interval, open time, OHLCV values, source timestamp, and unique `(provider, symbol, interval, open_time)` | Market service can cache historical candles and reduce connector pressure | Chart can load consistent historical candles faster | Medium. Not required if fetched on demand | Phase D if backend load requires cache |
| Order book and recent trades | No durable cache table | Prefer fetch on demand with short server cache first. If persisted, add short TTL tables and cleanup policy | Backend can avoid storing fast-changing data unless needed | Market UI should treat book and trades as volatile data | Low to medium | Phase D design decision |
| Symbol metadata and trading rules | `assets` has basic metadata JSON | Add explicit precision, min quantity, min notional, step size, tick size, supported modes, and funding support if needed | Market service can validate order forms before submit | Order panel can prevent invalid sandbox orders | High for Phase D order form | Phase G2 before Phase D |
| Funding rate | No explicit schema. Existing spot testnet focus does not require funding | Add only if futures support is intentionally planned. Otherwise surface "not supported" for spot symbols | Backend avoids implying unsupported futures data | Asset selector should not display fake funding for spot-only data | Medium | Phase D |
| ML model runs | No dedicated model run table | Add `ml_model_runs` with model family, model name, model version, request hash, input summary, status, latency, created timestamp, and server-side metadata. Do not store API keys | Backend ML gateway can audit model calls without exposing secrets | UI can show freshness and model version | High for Phase F | Phase G2 before Phase F |
| Kronos forecast records | `signals` can represent a generic signal, but not forecast horizon or forecast series clearly | Add `ml_forecasts` or extend signals with forecast horizon, forecast points, confidence bands, source candle window, model version, and expiry. Decide public vs user-owned RLS | Backend can persist forecasts from the ML service | Market and dashboard can show forecast freshness and provenance | High | Phase G2 before Phase F |
| FinBERT sentiment records | `news_articles` and `market_sentiment` exist, but no active persistence service was found | Clarify whether sentiment is public market data or user-specific. Add ingestion/source indexes and privacy rules for raw text | Backend can mediate FinBERT calls and persist aggregate sentiment | UI can display sentiment without direct ML key exposure | High | Phase G2 before Phase F |
| Isolation Forest anomaly records | No dedicated anomaly table | Add `ml_anomaly_events` with symbol, timeframe, anomaly score, threshold, source feature window, model version, severity, and timestamps. Decide public vs user-owned RLS | Backend can persist anomaly detection output | Market, alerts, and dashboard can show anomaly events | High | Phase G2 before Phase F |
| Provider configuration secrets | LLM token logs exist, but no provider config persistence was audited here | If provider configs become server-side, store encrypted secrets only, return masked metadata, and keep keys out of browser storage | Backend owns provider test and invocation | Settings can avoid local secret persistence | Medium | Separate provider contract phase |
| Audit logs | `audit_logs` exists with RLS and service-role write expectation | Add active repository or service writes for security-sensitive events | Backend can record credential validation, order attempts, and auth-sensitive changes | UI may not need direct access, but support/debug can use it | Medium | Phase G2 |

## Phase D Market Blockers

Phase D should not move into broad real-data implementation until these persistence and contract decisions are closed:

1. Credential validation status needs durable fields or an event table. The Market order panel must not treat a saved credential as connected.
2. Sandbox orders need durable persistence, including fills or trade logs. The current sandbox service keeps idempotency state in memory.
3. Symbol trading rules need explicit support, including precision, min quantity, step size, tick size, and supported modes. This is needed for safe order form validation.
4. Order logs need pagination and ownership-safe reads.
5. Market candles can be fetched on demand, but the team should decide whether to add a candle cache before optimizing chart refresh behavior.
6. Order book and recent trades should likely remain on-demand or short-lived server cache data unless there is a clear retention requirement.
7. Funding rate should not be represented as real data unless futures support exists. For spot-only Binance Testnet scope, it should be marked unsupported or omitted.

## Phase E Dashboard Blockers

Phase E real dashboard data is blocked by the absence of active persistence services, not only by missing SQL:

1. Portfolio current holdings need an active writer and reader backed by `balances`.
2. Portfolio value history needs snapshot writers and a normalized item table if asset-level history is required.
3. Bot status needs durable bot definitions and simulation run history. Current simulation state is in memory.
4. Recent alerts need a persistent notification or alert table with read and close state.
5. Recent sandbox activity needs persisted orders, fills, and status events.
6. BTCUSDT market trend can use the existing market service on demand, but cached candles are optional depending on performance and rate limits.

## Phase F ML Blockers

Phase F should remain backend-mediated and must not expose ML service keys or provider secrets to the frontend.

Blocking gaps:

1. Main backend ML gateway routes and repositories need to mediate calls to Kronos, FinBERT, and Isolation Forest.
2. ML model run metadata needs a durable table for model family, model version, status, latency, and provenance.
3. Kronos forecast output needs a forecast-specific schema or an explicit mapping onto `signals` that preserves horizon, point series, confidence, and expiry.
4. FinBERT sentiment can partially use `news_articles` and `market_sentiment`, but ingestion ownership, source retention, and raw text handling need policy decisions.
5. Isolation Forest anomaly output needs an anomaly event table or a clearly documented signal subtype mapping.
6. Public authenticated-read RLS on signal and sentiment tables is acceptable only for public market intelligence. User-specific ML outputs need user ownership policies.

## Security And RLS Findings

Positive baseline:

- Most user-owned tables enable RLS and filter by `auth.uid()`.
- Direct `anon` and `authenticated` access to `exchange_credentials` is revoked.
- Credentials are encrypted before storage and raw secrets are not returned by the credential response schema.
- `llm_token_logs` stores token and cost metadata, not prompt or completion text.

Risks to address before migrations:

1. `smart_orders` grants authenticated insert and update and the schema allows `mode = 'live'`. Even if the active backend does not enable live trading, future database design should enforce simulation, paper, or testnet modes unless live trading is explicitly approved.
2. Public authenticated-read access on `signals`, `signal_explanations`, `news_articles`, and `market_sentiment` must be reviewed before storing user-specific ML output or sensitive source text.
3. Existing portfolio and order tables mostly rely on service-role writes, which is acceptable, but every repository must filter by `user_id` and never expose another user's records.
4. Credential status should return masked metadata and status only. It must not return raw keys, decrypted keys, provider secrets, or validation payloads that contain sensitive account details beyond intended balances.
5. ML API keys must remain server-side environment variables. They should not be stored in frontend-visible rows or browser storage.
6. Journal attachments should store metadata and stable references, not raw secrets, private payload dumps, or large unsafe blobs.
7. Future alerts should avoid storing raw API payloads. Store normalized severity, source, message, and safe metadata.

## Migration Readiness Recommendations

Do not create migrations until the backend contracts are approved. Recommended migration planning order:

1. Credential status and validation history
   - Add status fields to `exchange_credentials` or create `credential_validation_events`.
   - Persist `last_checked_at`, `enabled`, error state, and safe capability metadata.
   - Add audit log writes for create, validate, disable, and delete events.

2. Sandbox orders, fills, and status events
   - Align `orders` with active `SandboxOrder` response fields.
   - Add `order_fills`.
   - Add `order_status_events` if UI needs lifecycle history.
   - Keep live trading disabled by default and enforce safe modes at service and schema level.

3. Portfolio holdings and snapshots
   - Use `balances` as canonical current holdings if confirmed.
   - Add service writers for balance validation and periodic refresh.
   - Add `portfolio_snapshot_items` for historical asset-level values.

4. Bot persistence
   - Add durable bot definition and simulation run tables.
   - Link bot runs to sandbox orders and emitted alerts where applicable.
   - Preserve simulation-only default behavior.

5. Notifications and alerts
   - Add user-owned notifications with read and closed state.
   - Add source references for credential, bot, order, market, ML, and system events.

6. Journal persistence
   - Add `journal_entries` and `journal_attachments`.
   - Migrate frontend fallback carefully. Do not delete local fallback until backend persistence is verified.

7. ML result persistence
   - Add model run, forecast, sentiment, and anomaly tables or document an explicit mapping onto existing signal tables.
   - Keep ML secrets server-only.
   - Store model version and provenance for every generated record.

8. Optional market data cache
   - Add candle cache only if backend rate limits, latency, or chart stability require it.
   - Prefer on-demand or short-lived server cache for order book and recent trades.

## Recommended Next Phase

Recommended exact next phase: Phase G2, database migration design and backend contract specification.

Phase G2 should produce reviewed migration plans and backend API contracts for:

1. Credential validation status.
2. Sandbox order history and fills.
3. Portfolio balances and snapshots.
4. Bot persistence.
5. Persistent notifications.
6. ML result records.

Do not start Phase D Market real-data UI implementation until at least credential status, symbol trading rules, sandbox order persistence, and order log contracts are approved.

Do not start Phase E Dashboard real-data implementation until portfolio snapshots, bot persistence, and alert notification persistence are approved.

Do not start Phase F ML integration until backend-mediated ML routes and ML result persistence are approved.

## Phase G2 Market Migration Decisions

Status: specification complete, migrations not created.

The Phase G2 Market contract specification is captured in `docs/design/phase-g2-market-contract-spec.md`. It narrows the database work needed before Phase D Market to the smallest safe backend contract set.

### Proposed Backend D0.1 Migration Package

Recommended migration file if implementation is approved:

- `src/db/005_market_phase_d_contracts.sql`

The migration should be additive unless an existing constraint must be safely tightened after checking current rows. It must not delete user data, expose credential material, or enable live trading.

### Credential Persistence Decisions

Use both latest-state fields and validation history:

- Add latest status fields to `exchange_credentials`: `enabled`, `connection_status`, `last_checked_at`, `last_error_code`, `last_error_message`, `capabilities`, and `status_updated_at`.
- Add `credential_validation_events` for auditable sanitized validation outcomes.
- Keep direct access to `exchange_credentials` revoked from browser roles.
- Allow authenticated users to select only their own validation events if the UI needs history.
- Backend service role writes validation state after a real provider capability check.

`connected` must mean a real capability check succeeded. For `binance_testnet`, Backend D0.1 should use account balance retrieval as the first capability check.

### Sandbox Order Persistence Decisions

Use the existing `orders` table as the parent order history table and align it with the active sandbox response:

- Reuse `exchange_order_id` for Binance order id.
- Reuse `idempotency_key` for client order id.
- Add sandbox-specific fields such as `source`, `account_mode`, `credential_id`, quantities, `quote_order_qty`, `time_in_force`, `submitted_at`, provider update timestamp, and sanitized status reason fields.
- Keep Backend D0.1 writes sandbox/Testnet-only.
- Add order history indexes by user, creation time, symbol, and status.

Create child tables:

- `order_fills` for fill price, quantity, commission, commission asset, trade id if available, and fill timestamp.
- `order_status_events` for submitted, accepted, filled, partially filled, rejected, cancelled, and failed events.

Both child tables must be user-owned, RLS-enabled, and service-written only.

### Asset And Trading Rule Decisions

Extend `assets` with explicit trading-rule fields instead of relying only on metadata:

- display name
- status
- icon key
- base and quote precision
- min quantity
- min notional
- step size
- tick size
- supported intervals
- supported order types
- funding support state
- rules update timestamp

Funding remains explicitly unsupported for current Binance Spot Testnet scope. Numeric funding values must remain null unless a real funding source is added in a later approved phase.

### No Persistence For Order Book And Recent Trades

Do not add order book or recent trades tables for Backend D0.1. These are fast-changing read-only market data surfaces. Use on-demand backend endpoints first, with an optional short-lived service cache only if provider pressure or latency requires it.

### Migration Risk Notes

- Tightening `orders.mode` requires checking existing data first because the current schema allows `paper`, `testnet`, and `live`.
- Existing `smart_orders` still allows `mode = 'live'`. Backend D0.1 should not use `smart_orders`, but a later safety migration should tighten or isolate it before any live-related feature is considered.
- Credential event messages must be sanitized. Do not store provider raw payloads, decrypted keys, signatures, request headers, auth tokens, or account secrets.
- RLS policies must be tested with cross-user reads and direct browser-role write attempts.

### Exact Next Phase

Recommended exact next phase: Backend D0.1. Implement `src/db/005_market_phase_d_contracts.sql`, backend repositories, services, route schemas, tests, and backend API docs for the Phase G2 Market contract. Do not start Phase D frontend real-data work until Backend D0.1 passes migration, route, OpenAPI, safety, and secret-hygiene tests.

## Backend D0.1 Migration Update

Date: 2026-06-07

Backend D0.1 added `src/db/005_market_phase_d_contracts.sql` and implemented the minimum persistence set needed before Phase D Market frontend real-data wiring:

| Feature | Backend D0.1 schema support | Remaining schema blocker |
| --- | --- | --- |
| Credential validation status | Added `enabled`, `connection_status`, `last_checked_at`, sanitized error fields, safe `capabilities`, and `credential_validation_events` | Apply migration `005` in each target environment before relying on status |
| Credential disabled state | Added `enabled` and `disabled` status support | None for Phase D |
| Sandbox order history | Extended `orders` with sandbox/Testnet alignment fields and user/status/symbol time indexes | None for Phase D after migration `005` is applied |
| Order fills | Added `order_fills` with owner RLS and order relationship | None for Phase D after migration `005` is applied |
| Order status events | Added `order_status_events` with owner RLS and sanitized event fields | None for Phase D after migration `005` is applied |
| Symbol trading rules | Extended `assets` with precision, min quantity, min notional, step size, tick size, supported intervals, supported order types, and funding support state | Persisted asset refresh remains service-policy dependent; current endpoint can fetch on demand |
| Order book and recent trades | No durable tables added by design | None for Phase D because D0.1 uses read-only on-demand endpoints |
| Funding | Added explicit unsupported state on asset metadata | Futures funding remains out of scope and requires a separate approved contract |

Security/RLS update:

- `credential_validation_events`, `order_fills`, and `order_status_events` are owner-readable through RLS.
- Browser roles do not receive insert, update, or delete grants for the new event/fill tables.
- The `orders` parent table remains owner-readable. Service-role backend writes are required for sandbox order persistence.
- Backend D0.1 does not use `smart_orders` and does not alter its existing live-mode allowance. A later safety migration should still isolate or tighten `smart_orders` before any live-related feature is considered.

Updated Phase D blocker status:

- Resolved after migration `005` is applied: credential status, disabled state, sandbox order history, fills, status events, asset trading-rule metadata.
- Still not part of Phase D backend scope: portfolio history, Dashboard real data persistence, bot definitions, journal persistence, notifications, alerts persistence, and ML result records.

Recommended exact next phase: Phase D Market frontend redesign using Backend D0.1 contracts. Do not remove frontend mocks blindly, do not add futures funding, and do not enable live trading.

## Phase E0 Dashboard Contract Readiness Update

Date: 2026-06-07

Phase E0 added read-only dashboard backend contracts without adding a database
migration:

| Dashboard data area | Existing schema used | Phase E0 readiness | Remaining persistence blocker |
| --- | --- | --- | --- |
| Portfolio summary/value | `portfolio_snapshots.total_value_usd` | Read-only owner-scoped dashboard endpoint exists | No active portfolio snapshot writer or valuation pipeline |
| Portfolio history | `portfolio_snapshots` | Read-only owner-scoped history endpoint exists | No periodic writer and no normalized `portfolio_snapshot_items` table |
| BTCUSDT market trend | No durable table required | Uses existing ticker/OHLCV backend contracts on demand | Optional candle cache only if performance review requires it |
| Bot status | No durable table used | Uses current `SimulationStore` status | Durable bot definitions and simulation run history remain missing |
| Alerts | No durable table used | Uses in-memory simulation/system alerts | Persistent notification/read/close state remains missing |
| Recent sandbox activity | D0.1 `orders`, `order_fills`, `order_status_events` | Ready after migration `005` is applied | None for sandbox/Testnet activity after D0.1 migration |
| Backend status | No durable table required | Uses app-state component checks | None for component status |

Readiness decision:

- Phase E0 approves backend/data contracts for Dashboard real-data integration.
- It does not approve a portfolio writer, bot persistence, notification
  persistence, ML result persistence, or any live-trading schema path.
- Missing portfolio snapshots must remain explicit unavailable states. They must
  not be replaced by fabricated values or frontend-only calculations labeled as
  real portfolio value.

Updated Phase E blocker status:

- Resolved for contracts: portfolio summary endpoint, portfolio history endpoint,
  BTCUSDT ticker/OHLCV trend endpoint, bot simulation status endpoint,
  simulation alerts endpoint, recent sandbox activity endpoint, and backend
  component status endpoint.
- Still blocking full real Dashboard data: portfolio snapshot writer,
  portfolio valuation pipeline, durable bot inventory, persistent notifications,
  and backend-mediated ML/news/sentiment persistence.

Recommended exact next phase: Phase E1 Dashboard frontend real-data integration
against the Phase E0 contracts only. Do not add schema changes in Phase E1
unless a separate migration phase is approved.

## Phase F0 ML Gateway Persistence Update

Date: 2026-06-07

Phase F0 added backend-mediated ML gateway routes and server-side ML client
configuration without adding a database migration:

| ML data area | Existing schema used | Phase F0 readiness | Remaining persistence blocker |
| --- | --- | --- | --- |
| ML service status | No durable table required | Authenticated route returns sanitized availability state | None for transient status |
| Kronos forecast | No durable table used | Authenticated route returns sanitized forecast points from backend-mediated ML service calls | No `ml_model_runs` or forecast record table for freshness, provenance, expiry, or replay |
| FinBERT sentiment | No durable table used | Authenticated route returns sanitized label and scores without raw text echo | No approved text/news sourcing pipeline or sentiment persistence policy |
| Isolation Forest anomaly | No durable table used | Authenticated route returns sanitized anomaly flag, score, threshold, and severity | No anomaly event table, model run table, or alert persistence |

Readiness decision:

- Phase F0 approves transient backend-mediated ML contracts for future frontend
  integration.
- It does not approve ML result persistence, ML audit tables, ML alert
  persistence, provider backend, direct browser ML service calls, or live
  trading.
- Any durable ML output requires a separate migration design for model runs,
  forecast records, sentiment records, anomaly records, RLS, retention, and
  raw-input privacy.

Updated Phase F blocker status:

- Resolved for contracts: main-backend routes for ML status, Kronos forecast,
  FinBERT sentiment, and Isolation Forest anomaly detection.
- Still blocking durable ML product features: ML result persistence, model run
  auditing, news/text sourcing policy, alert linkage, and retention rules.

Recommended exact next phase: Phase F1 frontend ML integration against the
Phase F0 backend routes only. Do not add database schema changes unless a
separate migration phase is approved.

## Phase F2 ML Gateway Production-Readiness Update

Date: 2026-06-08

Phase F2 validates transient frontend consumption of the Phase F0 ML gateway
and documents the mock-removal gate. It does not add or approve database
objects.

Persistence decision:

- ML gateway status, Kronos forecast responses, FinBERT sentiment responses,
  and Isolation Forest anomaly responses remain transient API results.
- No `ml_model_runs`, forecast records, sentiment records, anomaly records,
  alert links, retention policy, or RLS policy is added in Phase F2.
- Reports may use real-time backend-mediated Kronos and Isolation Forest
  responses, but it must not represent them as durable historical ML records.
- FinBERT report sentiment remains unavailable until a sanitized backend text
  or news source and persistence policy are approved.

Remaining blockers before durable ML product features:

1. Model run table and retention policy.
2. Forecast record schema with horizon, source candle window, expiry, model
   version, and ownership or public-market RLS decision.
3. FinBERT source policy for news/text ingestion, raw text handling, and
   sentiment persistence.
4. Isolation Forest anomaly event schema, severity policy, alert linkage, and
   ownership or public-market RLS decision.
5. Security tests proving ML keys, provider keys, raw upstream payloads, and raw
   text do not appear in browser-visible storage or responses.

## Phase F3 ML Persistence Design Update

Date: 2026-06-08

Phase F3 refines the ML persistence recommendation into a concrete design
without creating a migration. The design is captured in
`docs/design/phase-f3-ml-persistence-design.md`.

Proposed future migration:

- `src/db/006_ml_result_persistence.sql`

Proposed future tables:

- `ml_model_runs`
- `ml_forecasts`
- `ml_sentiment_results`
- `ml_anomaly_events`

RLS decision:

- Public market intelligence and user-private ML history must be separated by a
  `visibility` field and a `user_id` constraint.
- Public market records may be authenticated-readable only when `user_id` is
  null and the record is not derived from user-private input.
- User-private records must require `user_id = auth.uid()` for reads.
- Browser roles should receive no direct insert, update, or delete grants.
- Service-role backend writes must still filter by the JWT-derived user id for
  user-private records.

FinBERT persistence decision:

- Do not store raw FinBERT text in the initial ML persistence migration.
- Store text hashes, source references, sanitized titles/snippets only when
  allowed, sentiment labels, scores, probabilities, model metadata, and
  generated timestamps.
- Full article bodies, prompt/completion text, provider payloads, request
  headers, and secrets remain disallowed.

Updated blocker status:

- Phase F3 resolves design ambiguity for ML history tables, source policy, RLS,
  retention, and report mock-removal prerequisites.
- Phase F3 does not resolve implementation blockers. Durable ML history still
  requires a later migration, repositories, services, route contracts, tests,
  docs, and demos.

## Phase F4 ML Persistence Migration Update

Date: 2026-06-08

Phase F4 implements the ML persistence schema only in
`src/db/006_ml_result_persistence.sql`. It does not add repositories, services,
backend history routes, gateway persistence writes, frontend ML history UI,
report mock removal, provider backend changes, Supabase Auth changes, or live
trading behavior.

Implemented tables:

- `ml_model_runs`
- `ml_forecasts`
- `ml_sentiment_results`
- `ml_anomaly_events`

Schema readiness decisions:

- The migration uses a shared `visibility` field with values `public_market`
  and `user_private`.
- A check constraint requires public-market rows to have `user_id is null` and
  user-private rows to have `user_id is not null`.
- RLS is enabled on every new ML table.
- Authenticated users can select public-market rows only when `user_id is null`.
- Authenticated users can select user-private rows only when
  `user_id = auth.uid()`.
- Browser roles do not receive direct insert, update, or delete privileges.
- Service-role writes are granted for future backend repositories.
- Retention and stale-state metadata is represented through `expires_at`,
  `retention_policy`, and `retention_expires_at` fields.

FinBERT storage decision:

- The migration does not add a raw text column.
- Sentiment rows store source type, source reference, optional source provider,
  optional source publication timestamp, URL hash, text hash, sanitized
  title/snippet fields, label, score, confidence, probabilities, and retention
  metadata.
- `raw_text_stored` exists only as a false default plus a check constraint that
  keeps raw text storage disabled in the initial schema.

Remaining blockers before durable ML product features:

1. Backend repositories and service methods that enforce owner scoping.
2. Authenticated history routes and pagination contracts.
3. Route tests proving public-market and user-private reads cannot leak across
   users.
4. No-secret response tests for the new history routes.
5. Optional persistence-write behavior for gateway calls, if explicitly
   approved later.
6. Report mock removal remains blocked until real persisted data, empty,
   unavailable, stale, error, and explicit mock-mode states are verified.

## Phase F5 ML History Repository and Route Update

Date: 2026-06-08

Phase F5 adds backend read repositories, service mapping, DTOs, and
authenticated history routes over the Phase F4 ML persistence tables. It does
not add new migrations, gateway persistence writes, frontend ML history UI,
report mock removal, provider backend changes, Supabase Auth changes, raw
FinBERT text storage, or live trading behavior.

Implemented backend read surface:

- `MLHistoryRepository` reads `ml_model_runs`, `ml_forecasts`,
  `ml_sentiment_results`, and `ml_anomaly_events`.
- `MLHistoryService` maps rows to frontend-safe DTOs and strips suspicious
  metadata keys such as headers, tokens, raw text, prompts, completions, and
  upstream payloads.
- The ML router exposes `GET /api/v1/ml/history/runs`,
  `GET /api/v1/ml/kronos/forecasts`, `GET /api/v1/ml/finbert/sentiment`, and
  `GET /api/v1/ml/isolation-forest/anomalies`.

Persistence readiness status:

- Schema: implemented in Phase F4.
- Read routes: implemented in Phase F5.
- Write repositories and gateway persistence: still not implemented.
- Retention cleanup job: still not implemented. Expired rows are hidden by
  default at read time and can be included with stale metadata using
  `include_expired=true`.
- Frontend history consumption: still not implemented.
- Report mock removal: still blocked.

Security and RLS alignment:

- The database RLS policies remain the first direct Data API guard.
- Backend history routes use the verified JWT user id and do not accept client
  supplied `user_id` filters.
- Public-market rows are returned only when `visibility="public_market"` and
  `user_id` is null.
- User-private rows are returned only when `visibility="user_private"` and
  `user_id` matches the current authenticated user.
- Responses omit `user_id` and raw FinBERT text.

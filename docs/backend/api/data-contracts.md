# Data Contracts / DTOs - TradingClaw Backend

> **Source**: Migrated from `docs/api/data-contracts.md` on 2026-05-23 and reconciled for Phase 3A.

## Current Phase 3A Contract Boundary

Phase 3A is in-memory, simulation-only, rule-based/deterministic, no real orders, no LLM providers, no LangChain/LangGraph/Groq, no credential decryption, and no DB migrations.

This document separates current Phase 3A DTOs from future/planned DTOs. Future DTOs must not be treated as active backend contracts for Phase 3A.

## Current Phase 3A DTOs

### Bot Engine Simulation

```python
class SimulationType(str, Enum):
    trailing_stop = "trailing_stop"
    oco = "oco"

class SimulationStatus(str, Enum):
    RUNNING = "RUNNING"
    TRIGGERED = "TRIGGERED"
    STOPPED = "STOPPED"

class AlertType(str, Enum):
    trailing_stop_triggered = "trailing_stop_triggered"
    take_profit_triggered = "take_profit_triggered"
    stop_loss_triggered = "stop_loss_triggered"

class TrailingStopConfig(BaseModel):
    entry_price: str
    trailing_distance: str

class OCOConfig(BaseModel):
    entry_price: str
    take_profit_price: str
    stop_loss_price: str

class TickInput(BaseModel):
    symbol: str
    price: str
    timestamp: datetime

class Alert(BaseModel):
    alert_id: UUID
    simulation_id: UUID
    alert_type: AlertType
    trigger_price: str
    tick: TickInput
    metadata: dict
    mode: str = "simulation"
    created_at: datetime
```

Phase 3A alert DTOs are simulation alerts only. They are not exchange orders and are not persisted to smart-order tables.

### Monitor Agent API

Phase 3A Monitor Agent DTOs are deterministic/status-oriented only:

```python
class MonitorStatusResponse(BaseModel):
    total_simulations: int
    by_status: dict[str, int]
    components: dict[str, str]
    timestamp: datetime

class AlertListResponse(BaseModel):
    alerts: list[Alert]
    total: int
    limit: int
```

The required component keys are 'bot_engine', 'bot_tick_evaluator', 'websocket_manager', 'market_data_service', and 'backend'.

### Tutor Agent API

Phase 3A Tutor Agent DTOs are rule-based only:

```python
class TutorRequest(BaseModel):
    topic: str
    alert_id: UUID | None = None

class TutorExplanation(BaseModel):
    topic: str
    explanation: str
    parameters: dict | None = None
```

Supported topics are `trailing_stop`, `oco`, `alert`, and `limitations`. Alert explanations must use owner-scoped alert lookup and must return 404/not found for another user's alert ID.

### Gemini Tutor Feedback

```python
class TutorFeedbackRequest(BaseModel): ...
class TutorFeedbackResponse(BaseModel): ...
```

`POST /api/v1/tutor/feedback` supports `journal_feedback` and
`market_analysis`. Responses include sanitized feedback, recommendations,
optional `signal`, `generated_via`, optional `model_name`, and
`advisory="not_trading_advice"`. Requests never include LLM API keys, and
responses never expose Gemini keys, raw prompts, completions, or upstream
payloads.

## Existing Phase 1-2 DTO Families

These contracts belong to the existing backend foundation and are not expanded by Phase 3A:

- user profile DTOs
- exchange credential metadata DTOs with masked secrets
- market data DTOs such as ticker, asset, and OHLCV responses
- WebSocket market payload DTOs
- legacy `agent_results` ingestion/retrieval DTOs

## Binance Sandbox DTOs

Active for the Binance Testnet sandbox feature:

- `CandleResponse`: `symbol`, `interval`, `source`, `retrieved_at`, `limit`, and `candles`.
- `Candle`: `open_time`, `close_time`, OHLC values, `volume`, `trade_count`, and `source=binance_testnet`.
- `BalanceResponse`: `source=binance_testnet`, `account_mode=sandbox`, `updated_at`, and `balances`.
- `BalanceItem`: `asset`, `free`, `locked`, `total`, `source`, and `updated_at`.
- `SandboxOrderRequest`: Spot `MARKET` or `LIMIT` orders only. Extra live, margin, futures, leverage, stop, OCO, trailing-stop, and withdrawal fields are rejected.
- `SandboxOrder`: normalized Testnet order response with `order_id`, `client_order_id`, status, quantities, fills, virtual balance impact, and `source=binance_testnet`.
- `OrderHistoryResponse`: paginated current-user sandbox order records plus `next_cursor`.
- `SandboxOrderRecord`: persisted sandbox order summary with order id, client order id, symbol, side, order type, status, source, account mode, quantities, fill count, and timestamps.
- `SandboxOrderDetail`: one owner-scoped order with fills and sanitized status events.
- `OrderFillRecord`: price, quantity, commission, commission asset, provider trade id if available, and fill timestamp.
- `OrderStatusEventRecord`: submitted, accepted, filled, partially filled, rejected, cancelled, or failed event with sanitized error fields.
- `ApiError`: stable `code`, `message`, and optional `details`.

Phase 3A must keep Phase 1-2 APIs compatible but does not add new persistence or LLM contracts to them.

## Future / Out of Scope For Phase 3A DTOs

The DTO groups below are future/planned only. They must not be used to implement Phase 3A Bot Engine, Monitor Agent, or Tutor Agent behavior.

### Future Orders and Smart Orders

```python
class OrderRequest(BaseModel): ...
class OrderResult(BaseModel): ...
class OrderCreate(BaseModel): ...
class SmartOrderConfig(BaseModel): ...
```

Future order DTOs may support paper/testnet/live order flows in a later phase. Phase 3A does not place orders, submit orders, create order records, or persist smart orders.

### Future Risk, Psychology, Tutor Reports, and Backtest

```python
class RiskSettings(BaseModel): ...
class PsychologyFlag(BaseModel): ...
class BehaviorPattern(BaseModel): ...
class TutorReport(BaseModel): ...
class BacktestRequest(BaseModel): ...
class BacktestMetrics(BaseModel): ...
class TradeRecord(BaseModel): ...
```

These DTOs are planned for later RiskGuard, behavioral tutor, reporting, and backtest phases. Phase 3A Tutor is rule-based and does not produce tutor reports or psychology logs.

### Gemini LLM Usage and Cost Metadata

```python
class UsageReport(BaseModel): ...
```

LLM usage metadata is recorded through `llm_token_logs` for backend Gemini
calls. It stores model name, token counts, calculated cost, timestamp, and
optional authenticated user id. It does not store prompt text, completion text,
Gemini API keys, provider payloads, auth tokens, or exchange credentials.

OpenAI, OpenRouter, Groq, LangChain, LangGraph, semantic-cache, and
user-managed provider DTOs are not active contracts.

## Validation Notes

Phase 3A validation must include:

- OpenAPI coverage for the 7 new Phase 3A endpoints.
- No raw API secrets in response DTOs.
- No user-managed LLM provider DTOs in endpoint responses.
- No order execution DTOs in Phase 3A endpoint responses.
- No database migration or semantic-cache DTO dependency for Phase 3A.

## Backend D0.1 Market DTOs

Status: implemented and covered by backend tests. Apply `src/db/005_market_phase_d_contracts.sql` before relying on persisted order and credential status data in an environment.

Credential DTOs:

- `CredentialConnectionStatus`: `unknown`, `connected`, `invalid`, `timeout`, `insufficient_permission`, `disabled`, `error`.
- `CredentialValidationRequest`: requested capability, initially `account_balance`.
- `CredentialValidationResponse`: exchange name, status, capability, checked timestamp, sanitized error code, sanitized message, and safe capability metadata.
- Extended `CredentialResponse`: existing masked metadata plus `enabled`, `connection_status`, `last_checked_at`, sanitized error fields, and safe capabilities. It must never include raw keys, encrypted keys, signatures, provider payloads, tokens, or account secrets.

Order DTOs:

- `OrderHistoryResponse`: paginated list of current-user sandbox order records plus `next_cursor`.
- `SandboxOrderRecord`: persisted sandbox order summary with order id, client order id, symbol, side, order type, status, source, account mode, quantities, fill count, and timestamps.
- `SandboxOrderDetail`: one owner-scoped order with fills and status events.
- `OrderFillRecord`: price, quantity, commission, commission asset, provider trade id if available, and fill timestamp.
- `OrderStatusEventRecord`: submitted, accepted, filled, partially filled, rejected, cancelled, or failed event with sanitized error fields.

Market DTOs:

- `MarketAssetSummaryResponse`: provider, source, retrieved timestamp, assets, and unavailable entries.
- `MarketAssetSummary`: symbol, base asset, quote asset, display name, icon key, status, ticker fields, trading rules, and funding support object.
- `TradingRules`: min quantity, min notional, step size, tick size, quote precision, base precision, supported intervals, and supported order types.
- `FundingSupport`: `supported`, `state`, nullable rate, nullable next funding time, and nullable source. For Binance Spot Testnet, `supported=false`, `state=unsupported`, and rate fields are null.
- `OrderBookResponse`: symbol, provider, source, retrieved timestamp, last update id, bid levels, and ask levels.
- `RecentTradesResponse`: symbol, provider, source, retrieved timestamp, and recent trade rows. Trade side may be `buy`, `sell`, or `unknown`.

DTO safety requirements:

- Numeric exchange values remain decimal strings in HTTP responses unless an existing contract already uses another safe representation.
- Response models must be explicit Pydantic models so OpenAPI documents request and response shapes.
- Error models must use stable sanitized codes and messages.
- No live, margin, futures, leverage, withdrawal, raw provider payload, or secret-bearing fields are accepted or returned by Backend D0.1 sandbox contracts.

## Phase E0 Dashboard DTOs

Status: implemented and covered by `src/apps/tests/api/test_dashboard_routes.py`.

Dashboard DTOs live in `src/apps/schemas/dashboard.py` and are contract-preparation models for Phase E frontend work. They do not introduce a Dashboard frontend redesign, ML gateway, live trading, provider backend, or database migration.

Portfolio DTOs:

- `DashboardPortfolioResponse`: `state`, `source`, `base_currency`, nullable `total_value`, nullable `absolute_change`, nullable `percent_change`, nullable `last_updated_at`, nullable `unavailable_reason`, and nullable `message`.
- `DashboardPortfolioHistoryResponse`: `state`, `source`, `base_currency`, `points`, nullable `last_updated_at`, nullable `unavailable_reason`, and nullable `message`.
- `DashboardPortfolioPoint`: snapshot id, timestamp, decimal-string `total_value`, base currency, and `source=portfolio_snapshots`.

Portfolio state rules:

- `available` requires an owner-scoped `portfolio_snapshots` row with `total_value_usd`.
- Missing snapshots return `state=unavailable` and `unavailable_reason=portfolio_snapshot_writer_missing`.
- Phase E0 does not calculate portfolio value from raw balances because no approved valuation writer exists yet.

Market trend DTO:

- `DashboardMarketTrendResponse`: `state`, `symbol`, `provider=binance`, `source`, `interval`, nullable `ticker`, `candles`, `unsupported`, nullable unavailable fields, and nullable `last_updated_at`.
- The ticker and candles reuse existing `Ticker` and `OHLCV` DTOs.
- `unsupported.ai_prediction`, `unsupported.news`, `unsupported.sentiment`, and `unsupported.ml` are explicit `DashboardUnavailableFeature` values.

Bot, alert, activity, and status DTOs:

- `DashboardBotStatusResponse`: current-user simulation counts, `source=simulation_store`, `mode=in_memory_simulation`, and `durable=false`.
- `DashboardAlertsResponse`: current-user simulation/system alerts only, `scope=simulation_system_alerts`, and `durable=false`.
- `DashboardRecentActivityResponse`: current-user `SandboxOrderRecord` rows from Binance Spot Testnet sandbox history only.
- `DashboardBackendStatusResponse`: component states and unsupported AI/news/ML fields.
- `DashboardComponentStatus`: component name, connected/degraded/unavailable state, source, and sanitized message.

DTO safety requirements:

- Dashboard DTOs must not expose raw exchange credentials, encrypted keys, request signatures, provider payloads, JWTs, Supabase service role keys, ML keys, cookies, account secrets, or raw auth sessions.
- Recent activity must remain sandbox/Testnet only and must not include live, futures, margin, leverage, or withdrawal fields.
- Dashboard AI, news, sentiment, Kronos, FinBERT, Isolation Forest, and generic ML outputs must stay unavailable until a later approved frontend phase consumes the Phase F0 backend ML gateway.

## Phase F0 ML Gateway DTOs

Status: implemented and covered by `src/apps/tests/test_ml_client.py` and `src/apps/tests/test_ml_routes.py`.

ML gateway DTOs live in `src/apps/schemas/ml.py`. They are backend-mediated,
frontend-safe contracts for Kronos, FinBERT, and Isolation Forest. Phase F0 does
not add frontend ML integration, Dashboard ML widgets, Market ML signals,
Reports redesign, persistence, migrations, provider backend changes, Supabase
Auth changes, or live trading.

Status DTOs:

- `MLStatusResponse`: `state`, `gateway_status`, model availability objects for `kronos`, `finbert`, and `isolation_forest`, `checked_at`, nullable `unavailable_reason`, and nullable sanitized `message`.
- `MLModelAvailability`: model `state`, nullable safe model name/version, nullable reason, and sanitized message.

Kronos DTOs:

- `KronosForecastRequest`: validated Binance Spot symbol, supported interval, bounded horizon, and bounded candle window.
- `KronosCandle`: timestamp plus decimal-string open, high, low, close, and volume values.
- `KronosForecastResponse`: state, symbol, interval, horizon, forecast `points`, nullable confidence, safe model metadata, generated timestamp, unavailable fields, and `advisory="not_trading_advice"`.
- `KronosForecastPoint`: timestamp plus nullable decimal-string open, high, low, close, and volume forecast values.

FinBERT DTOs:

- `FinBertSentimentRequest`: bounded text input and optional source reference.
- `FinBertSentimentResponse`: state, label, score/confidence, probabilities, safe model metadata, generated timestamp, and unavailable fields. It never echoes raw text.

Isolation Forest DTOs:

- `IsolationForestAnomalyRequest`: finite numeric feature vector with optional validated symbol and interval.
- `IsolationForestAnomalyResponse`: state, optional symbol/interval context, anomaly flag, anomaly score, threshold, severity, safe model metadata, generated timestamp, and unavailable fields.

Error and availability states:

- Availability state values are `available`, `degraded`, `unavailable`, and `timeout`.
- Error reasons are sanitized values such as `ml_service_not_configured`, `timeout`, `invalid_request`, `model_error`, `upstream_error`, and `unavailable`.
- Missing backend ML config returns explicit unavailable states instead of fake ML output.

DTO safety requirements:

- ML DTOs must not expose the external ML service base URL, service key, protected request header, provider credentials, raw upstream payloads, raw FinBERT text, Supabase tokens, service role keys, cookies, or exchange credentials.
- Kronos responses must not be represented as trading advice and must not place, stage, or enable orders.
- The gateway does not persist ML results in Phase F0. Any ML result persistence requires a separate reviewed migration and RLS design.

## Phase F4 ML Persistence Schema Contracts

Status: schema implemented in `src/db/006_ml_result_persistence.sql`. Phase F5
adds backend history DTOs and read routes over these tables. Gateway
persistence writes, frontend history UI, and report mock removal are not
implemented yet.

ML persistence tables:

- `ml_model_runs`: sanitized model execution metadata for Kronos, FinBERT, and
  Isolation Forest. Stores model family, safe model name/version, status,
  latency, request hash, input/output summaries, generated timestamp, and
  retention metadata.
- `ml_forecasts`: Kronos forecast records linked to `ml_model_runs`. Stores
  symbol, timeframe, horizon, forecast point payload, optional confidence
  payload, source candle window metadata, stale/retention timestamps, and
  `advisory="not_trading_advice"`.
- `ml_sentiment_results`: FinBERT sentiment records linked to `ml_model_runs`.
  Stores source type, source reference, URL/text hashes, optional sanitized
  title/snippet metadata, label, score, confidence, probabilities, and retention
  metadata. It does not store raw text.
- `ml_anomaly_events`: Isolation Forest anomaly records linked to
  `ml_model_runs`. Stores symbol, timeframe, anomaly score, threshold,
  `is_anomaly`, severity, source feature window metadata, and retention
  metadata.

Ownership and visibility:

- `visibility="public_market"` requires `user_id is null` and is readable by
  authenticated users when the record contains no user-specific sensitive data.
- `visibility="user_private"` requires `user_id` and is owner-readable only.
- Browser roles can select allowed rows but cannot directly insert, update, or
  delete ML persistence rows.
- Service-role backend writes are reserved for future repository and service
  implementation.

Schema safety requirements:

- No ML service key, ML service URL, provider key, exchange credential, auth
  token, Supabase token, service-role secret, request header, prompt text,
  completion text, raw FinBERT body, or full upstream payload may be stored in
  these tables.
- ML output remains informational only and not trading advice.
- Report mock removal remains blocked until future history routes expose real,
  empty, unavailable, stale, and error states through authenticated backend
  contracts.

## Phase F5 ML History DTOs

Status: implemented and covered by `src/apps/tests/test_ml_history_routes.py`
and `src/apps/tests/services/test_ml_history_service.py`.

ML history DTOs live in `src/apps/schemas/ml.py`. They expose persisted ML
history only through authenticated main-backend routes and do not expose raw
FinBERT text, request headers, upstream payloads, ML secrets, provider secrets,
exchange credentials, Supabase tokens, service-role secrets, or user ids.

Shared history response metadata:

- `state`: `available`, `empty`, or `unavailable`.
- `source`: always `ml_result_persistence`.
- `count`: number of records returned in the current page.
- `limit`: requested page size.
- `next_cursor`: nullable opaque cursor.
- `unavailable_reason`: `persistence_unavailable` when the repository cannot
  read the persistence layer.
- `message`: nullable sanitized status message.

Model run history:

- Route: `GET /api/v1/ml/history/runs`.
- Response: `MLModelRunHistoryResponse`.
- Record fields include id, visibility, model family, safe model name/version,
  status, latency, request hash, sanitized input/output summaries, nullable
  error code/message, generated timestamp, expiry/retention timestamps,
  `is_stale`, and sanitized metadata.
- The response omits `user_id`.

Kronos forecast history:

- Route: `GET /api/v1/ml/kronos/forecasts`.
- Response: `MLForecastHistoryResponse`.
- Record fields include id, model run id, visibility, symbol, timeframe,
  horizon, forecast points, optional confidence bands, source candle-window
  metadata, generated timestamp, expiry/retention timestamps, `is_stale`,
  sanitized metadata, and `advisory="not_trading_advice"`.

FinBERT sentiment history:

- Route: `GET /api/v1/ml/finbert/sentiment`.
- Response: `MLSentimentHistoryResponse`.
- Record fields include id, model run id, visibility, optional symbol, source
  type/reference/provider metadata, source URL hash, sanitized title/snippet,
  text hash, label, score, confidence, probabilities, generated timestamp,
  expiry/retention timestamps, `is_stale`, and sanitized metadata.
- Raw text storage remains disabled. The response does not include
  `raw_text_stored` or any raw source body.

Isolation Forest anomaly history:

- Route: `GET /api/v1/ml/isolation-forest/anomalies`.
- Response: `MLAnomalyHistoryResponse`.
- Record fields include id, model run id, visibility, symbol, timeframe,
  anomaly score, threshold, anomaly flag, severity, source feature-window
  metadata, generated timestamp, expiry/retention timestamps, `is_stale`, and
  sanitized metadata.

Filtering and state rules:

- Routes support bounded `limit` plus opaque cursor pagination.
- Model run filters: `model_family`, `status`, `visibility`.
- Forecast filters: `symbol`, `timeframe`, `visibility`.
- Sentiment filters: `symbol`, `source_type`, `visibility`.
- Anomaly filters: `symbol`, `timeframe`, `severity`, `visibility`.
- Expired records are hidden by default. `include_expired=true` includes them
  and marks stale rows with `is_stale=true`.
- `public_market` rows are visible to authenticated users only when
  `user_id` is null. `user_private` rows are visible only to their owner.

F5 non-goals:

- Gateway calls remain transient by default and do not write history rows.
- No frontend ML history UI or Reports mock removal is included.
- No provider backend, Supabase Auth, news ingestion, raw text storage, or live
  trading change is included.

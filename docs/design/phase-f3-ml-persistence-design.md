# Phase F3 ML Result Persistence And FinBERT Source Design

Date: 2026-06-08

## Scope

Phase F3 is design and specification only. It defines the persistence model,
RLS/security policy, retention policy, backend contract plan, and report
mock-removal prerequisites for durable ML history.

Phase F3 does not create migrations, backend repositories, backend routes,
frontend UI, report mock removal, provider backend, Supabase Auth changes, ML
gateway route changes, or live-trading behavior.

## A. Current State Summary

- Phase F0 implemented backend-mediated ML gateway routes for ML status, Kronos
  forecasts, FinBERT sentiment, and Isolation Forest anomaly detection.
- Phase F1 connected Dashboard, Market, and Reports frontend surfaces to the
  main-backend ML gateway through the shared API client only.
- Phase F2 validated production-readiness for transient frontend ML consumption
  and documented controlled report mock-removal gates.
- No ML result persistence exists yet. Gateway responses are transient and are
  not durable model history.
- Report mock removal remains blocked. `T091` must stay incomplete until a
  later phase implements durable replacements and explicitly approves mock
  removal.
- Spec Kit analyze tooling still fails on the bracketed workspace path even
  though `.specify/feature.json` points at `specs/016-tradingclaw-ui-program`.
  Phase F3 therefore uses manual cross-artifact analysis.

## B. Proposed Persistence Model

Recommended future migration file:

- `src/db/006_ml_result_persistence.sql`

Use dedicated ML tables rather than overloading existing `signals`,
`signal_explanations`, `news_articles`, or `market_sentiment` for user-specific
ML outputs. Existing public market-intelligence tables currently allow broad
authenticated reads and must not receive user-private model results.

### Shared Scope Fields

Each persisted ML result table should include:

- `id uuid primary key default gen_random_uuid()`
- `visibility text not null check (visibility in ('public_market', 'user_private'))`
- `user_id uuid null references auth.users(id) on delete cascade`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()` where updates are allowed
- `generated_at timestamptz not null`
- `expires_at timestamptz null`

Constraint:

```sql
check (
  (visibility = 'public_market' and user_id is null) or
  (visibility = 'user_private' and user_id is not null)
)
```

This keeps public market intelligence and user-owned ML records physically
distinguishable by policy.

### 1. `ml_model_runs`

Purpose: store sanitized model execution metadata for gateway calls and future
durable ML history.

Proposed columns:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key. |
| `visibility` | `text` | `public_market` or `user_private`. |
| `user_id` | `uuid null` | Required for user-private runs, null for public-market runs. |
| `model_family` | `text` | `kronos`, `finbert`, or `isolation_forest`. |
| `model_name` | `text null` | Safe model name only. |
| `model_version` | `text null` | Safe version or deployment label. |
| `status` | `text` | `success`, `unavailable`, `timeout`, `invalid_request`, `model_error`, `upstream_error`, or `degraded`. |
| `latency_ms` | `integer null` | Backend-measured gateway latency. |
| `request_hash` | `text not null` | SHA-256 or equivalent over canonical sanitized input. |
| `input_summary` | `jsonb not null default '{}'` | Symbol, timeframe, horizon, feature counts, source reference metadata. No raw secrets or raw FinBERT body. |
| `output_summary` | `jsonb not null default '{}'` | Counts, labels, score ranges, anomaly flag, or forecast point count. No full upstream payload. |
| `error_code` | `text null` | Sanitized stable error code. |
| `error_message` | `text null` | Sanitized operator-safe message, length bounded. |
| `created_at` | `timestamptz` | Insert time. |
| `expires_at` | `timestamptz null` | Retention cleanup boundary. |

Indexes:

- `(user_id, created_at desc)` for user-private history.
- `(model_family, created_at desc)` for audit and cleanup.
- `(visibility, model_family, created_at desc)` for public-market browsing.
- Unique optional dedupe index on `(model_family, request_hash, visibility, coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid))` if cache reuse is approved.

Do not store:

- ML service base URL, service key, request headers, provider keys, exchange
  credentials, auth tokens, service-role secrets, raw upstream payloads, raw
  prompt text, or LLM completion text.

### 2. `ml_forecasts`

Purpose: store Kronos forecast records linked to a model run.

Proposed columns:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key. |
| `model_run_id` | `uuid not null references ml_model_runs(id) on delete cascade` | Provenance link. |
| `visibility` | `text` | Same scope rule as `ml_model_runs`. |
| `user_id` | `uuid null` | Same scope rule as `ml_model_runs`. |
| `symbol` | `text not null` | Validated spot symbol such as `BTCUSDT`. |
| `timeframe` | `text not null` | Existing supported interval vocabulary. |
| `horizon` | `integer not null` | Forecast step count. |
| `forecast_points` | `jsonb not null` | Array of safe timestamp and decimal-string OHLCV forecast values. |
| `confidence_bands` | `jsonb null` | Optional upper/lower bands if model provides them. |
| `source_candle_window` | `jsonb not null` | Start/end timestamps, candle count, source, request hash. No raw provider payload. |
| `advisory` | `text not null default 'not_trading_advice'` | Must remain informational only. |
| `generated_at` | `timestamptz not null` | Gateway generation time. |
| `expires_at` | `timestamptz not null` | Point after which UI must treat forecast as stale. |
| `created_at` | `timestamptz not null default now()` | Insert time. |

Indexes:

- `(symbol, timeframe, generated_at desc)` for public-market forecast lookup.
- `(user_id, symbol, timeframe, generated_at desc)` for user-owned lookup.
- `(model_run_id)`.
- `(expires_at)` for cleanup.

Constraints:

- `horizon > 0`.
- `forecast_points` must be an array.
- `advisory = 'not_trading_advice'`.

### 3. `ml_sentiment_results`

Purpose: store FinBERT sentiment output without retaining raw text by default.

Proposed columns:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key. |
| `model_run_id` | `uuid not null references ml_model_runs(id) on delete cascade` | Provenance link. |
| `visibility` | `text` | Same scope rule as `ml_model_runs`. |
| `user_id` | `uuid null` | Same scope rule as `ml_model_runs`. |
| `symbol` | `text null` | Optional related asset symbol. |
| `source_type` | `text not null` | `news_article`, `market_update`, `operator_seed`, `user_private_note`, or `external_reference`. |
| `source_reference` | `text not null` | Stable internal id, canonical URL hash, or source slug. |
| `source_url_hash` | `text null` | Hash only. Do not store full tracking URLs unless policy approves. |
| `sanitized_title` | `text null` | Optional title after redaction and length bound. |
| `sanitized_snippet` | `text null` | Optional short excerpt after redaction and length bound. |
| `text_hash` | `text not null` | Hash over canonical analyzed text. |
| `label` | `text not null` | `positive`, `negative`, `neutral`, or `unknown`. |
| `score` | `numeric null` | Primary score if provided. |
| `confidence` | `numeric null` | Confidence value if distinct from score. |
| `probabilities` | `jsonb not null default '{}'` | Numeric class probabilities only. |
| `generated_at` | `timestamptz not null` | Gateway generation time. |
| `expires_at` | `timestamptz null` | UI stale boundary. |
| `retention_expires_at` | `timestamptz not null` | Cleanup boundary for source metadata. |
| `created_at` | `timestamptz not null default now()` | Insert time. |

Indexes:

- `(symbol, generated_at desc)` for market sentiment lookup.
- `(source_type, source_reference, generated_at desc)` for dedupe.
- `(user_id, generated_at desc)` for user-private history.
- `(text_hash, model_run_id)`.
- `(retention_expires_at)` for cleanup.

Constraints:

- `label in ('positive', 'negative', 'neutral', 'unknown')`.
- `source_type` must be from the approved allowlist.
- `sanitized_snippet` must be short. Proposed maximum: 280 characters.
- Raw text storage must be omitted in the initial migration.

### 4. `ml_anomaly_events`

Purpose: store Isolation Forest anomaly outputs linked to a model run.

Proposed columns:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key. |
| `model_run_id` | `uuid not null references ml_model_runs(id) on delete cascade` | Provenance link. |
| `visibility` | `text` | Same scope rule as `ml_model_runs`. |
| `user_id` | `uuid null` | Same scope rule as `ml_model_runs`. |
| `symbol` | `text not null` | Validated spot symbol. |
| `timeframe` | `text not null` | Existing supported interval vocabulary. |
| `anomaly_score` | `numeric null` | Sanitized score. |
| `threshold` | `numeric null` | Model threshold if available. |
| `is_anomaly` | `boolean not null` | Flag from model result. |
| `severity` | `text not null` | `low`, `medium`, `high`, or `unknown`. |
| `source_feature_window` | `jsonb not null` | Feature names, window start/end, count, source hash. No raw upstream payload. |
| `generated_at` | `timestamptz not null` | Gateway generation time. |
| `expires_at` | `timestamptz null` | UI stale boundary. |
| `created_at` | `timestamptz not null default now()` | Insert time. |

Indexes:

- `(symbol, timeframe, generated_at desc)`.
- `(user_id, symbol, generated_at desc)`.
- `(severity, generated_at desc)` for alert candidates.
- `(model_run_id)`.
- `(expires_at)` for cleanup.

Constraints:

- `severity in ('low', 'medium', 'high', 'unknown')`.
- `source_feature_window` must be an object.

## C. FinBERT Source Policy

### Text That May Be Sent To FinBERT

Allowed sources:

- Backend-approved market news metadata from a future ingestion contract.
- Backend-generated market summaries that contain no user secrets, no auth
  data, no provider keys, no exchange credentials, and no private portfolio
  values.
- Operator-seeded public market updates after moderation and redaction.
- User-private notes only if a later phase explicitly approves private
  sentiment analysis, stores user ownership, and keeps results user-private.

Disallowed sources:

- Raw browser-supplied arbitrary text for public market sentiment.
- Prompt or completion text from LLM providers.
- Full upstream provider payloads.
- Exchange account payloads, balances, order details, credentials, headers,
  cookies, JWTs, reset links, or Supabase session data.
- News bodies copied wholesale from third-party providers unless rights,
  retention, and redaction policy are approved.

### Raw Text Storage

Initial migration decision:

- Do not store raw FinBERT input text.
- Store `text_hash`, `source_type`, `source_reference`, safe source metadata,
  label, scores, model version, and timestamps.
- Store `sanitized_title` and `sanitized_snippet` only when the source contract
  allows it and redaction has run.

Any future raw text storage requires a separate approval with:

- Data classification.
- Retention window.
- User consent or source licensing basis.
- Redaction tests.
- RLS tests.
- Deletion workflow.

### Source Attribution

For news-like sources, persist:

- Source provider name or slug.
- Source reference id or canonical URL hash.
- Published timestamp when available.
- Sanitized title or snippet only if permitted.
- Symbol tags and category.

Do not persist:

- Tracking URLs with query strings.
- Full article bodies.
- Provider response payloads.
- API keys or request headers.

### Retention Window

Recommended initial retention:

- `ml_sentiment_results`: 90 days for scores and source references.
- `sanitized_snippet`: 30 days unless the source is internally authored or
  retention is explicitly licensed.
- `text_hash`: 180 days for dedupe and audit.
- Failed FinBERT runs: 30 days in `ml_model_runs`.

### Logging Restrictions

Backend logs may include:

- Model family.
- Request hash.
- Source type.
- Symbol.
- Status.
- Latency.
- Sanitized error code.

Backend logs must not include:

- Raw FinBERT text.
- ML service key, request headers, or upstream payloads.
- Provider keys.
- Exchange credentials.
- Supabase tokens.
- Prompt or completion text.

## D. RLS And Security Model

### Scope Types

`public_market`:

- Represents market-wide intelligence not derived from user-private data.
- `user_id` must be null.
- Authenticated users may read records.
- Browser roles must not insert, update, or delete records.
- Service-role backend writes records.

`user_private`:

- Represents records derived from a user request, private note, private feature
  context, or any user-specific data.
- `user_id` must equal the authenticated user's id for reads.
- Cross-user reads must return no rows.
- Browser roles must not insert, update, or delete records.
- Service-role backend writes records while filtering by the JWT-derived user id.

### Proposed RLS Policies

Enable RLS on all new tables:

- `ml_model_runs`
- `ml_forecasts`
- `ml_sentiment_results`
- `ml_anomaly_events`

Read policies:

- Authenticated users can select `visibility='public_market'`.
- Authenticated users can select `visibility='user_private' and user_id=auth.uid()`.

Write policies:

- No direct insert, update, or delete grants to `anon` or `authenticated`.
- Backend service role performs writes through repositories.

Admin/audit access:

- Prefer backend admin routes with explicit role checks instead of broad direct
  table grants.
- Admin responses must remain sanitized and must not expose raw text, request
  headers, service keys, upstream payloads, or private user context beyond the
  audited purpose.

### Secret Exposure Controls

The new tables must never store:

- ML service keys or origins.
- Provider keys.
- Exchange credentials.
- Supabase access or refresh tokens.
- Service-role secrets.
- Request headers.
- Cookies.
- Full upstream provider payloads.
- Raw LLM prompts or completions.

ML output remains informational only and not trading advice. No persisted ML
record may stage, place, enable, or authorize orders.

## E. Backend API Contract Plan

All endpoints in this section are future-only and not active in Phase F3.

### Read History Endpoints

`GET /api/v1/ml/history/runs`

- Auth: Supabase JWT.
- Query: `model_family`, `visibility`, `symbol`, `limit`, `cursor`.
- Returns: sanitized model run summaries only.
- User-private rows scoped to the current user. Public-market rows readable by
  authenticated users.

`GET /api/v1/ml/kronos/forecasts`

- Auth: Supabase JWT.
- Query: `symbol`, `timeframe`, `visibility`, `include_expired=false`, `limit`,
  `cursor`.
- Returns: forecast records with `generated_at`, `expires_at`, model metadata,
  forecast points, confidence bands, source candle metadata, and advisory.

`GET /api/v1/ml/finbert/sentiment`

- Auth: Supabase JWT.
- Query: `symbol`, `source_type`, `visibility`, `limit`, `cursor`.
- Returns: sentiment labels, scores, probabilities, source metadata, hashes,
  generated timestamp, and stale state.
- Must not return raw text.

`GET /api/v1/ml/isolation-forest/anomalies`

- Auth: Supabase JWT.
- Query: `symbol`, `timeframe`, `severity`, `visibility`,
  `include_expired=false`, `limit`, `cursor`.
- Returns: anomaly flag, score, threshold, severity, source feature metadata,
  model metadata, generated timestamp, and stale state.

### Persisting Gateway Calls

Future POST behavior options:

1. Add `persist=true` to existing gateway POST routes.
2. Add explicit persistence routes such as
   `POST /api/v1/ml/kronos/forecast-records`.
3. Backend scheduled jobs generate public-market ML records from approved
   market windows and source feeds.

Recommended initial choice:

- Use explicit backend service methods for persistence and keep current gateway
  response routes compatible.
- Add `persist` only after route tests prove default behavior stays transient.
- Public-market records should be generated by backend jobs or trusted operator
  actions, not arbitrary browser input.

Error model:

- Reuse sanitized states: `unavailable`, `timeout`, `invalid_request`,
  `model_error`, `upstream_error`, and `degraded`.
- Add persistence-specific sanitized errors: `persistence_unavailable`,
  `retention_policy_violation`, and `source_not_approved`.

## F. Migration Plan

Proposed migration:

- `src/db/006_ml_result_persistence.sql`

Tables:

- `ml_model_runs`
- `ml_forecasts`
- `ml_sentiment_results`
- `ml_anomaly_events`

Indexes:

- User history indexes on `(user_id, created_at desc)` or
  `(user_id, generated_at desc)`.
- Public market lookup indexes on `(symbol, timeframe, generated_at desc)`.
- Model audit indexes on `(model_family, created_at desc)`.
- Cleanup indexes on `expires_at` and `retention_expires_at`.
- Dedupe indexes on request or text hashes where approved.

Constraints:

- Scope check tying `visibility` to nullable `user_id`.
- Model family, status, severity, label, source type, and advisory allowlists.
- Positive horizon for forecasts.
- JSON shape checks where PostgreSQL can enforce array/object type.

RLS:

- Enable RLS on every new table.
- Authenticated read policy for `public_market`.
- Owner read policy for `user_private`.
- No browser direct writes.
- Service-role writes through backend repositories.

Rollback:

- Migration must be additive.
- Rollback can drop new policies, indexes, and tables in reverse dependency
  order.
- No existing table should be altered in Phase F4 unless a later review proves
  a foreign key or view is needed.
- Dropping tables deletes ML history only. It must not affect profiles,
  credentials, orders, portfolio snapshots, dashboard data, or existing
  gateway routes.

Data retention:

- Add cleanup query templates in the migration comments or demo docs, but do
  not require `pg_cron` unless an approved deployment supports it.
- Backend scheduled cleanup is preferred for portability.
- Expired records should be hidden by default from read endpoints before
  physical deletion.

Recommended retention:

| Record type | Stale boundary | Physical retention |
| --- | --- | --- |
| `ml_model_runs` success | Model-specific | 90 days |
| `ml_model_runs` failures | Immediate for display | 30 days |
| `ml_forecasts` | `expires_at` based on timeframe and horizon | 90 days |
| `ml_sentiment_results` scores and references | 7 days for UI freshness | 90 days |
| `ml_sentiment_results` sanitized snippets | 7 days for UI freshness | 30 days |
| `ml_anomaly_events` | 24 hours unless linked to alerting | 180 days public, 90 days user-private |

## G. Report Mock-Removal Prerequisites

`T091` remains blocked until a later implementation phase completes the durable
replacement path.

Mocks that can be removed after persistence exists and is verified:

- Reports Kronos mock forecast fixture, after `GET /api/v1/ml/kronos/forecasts`
  returns real success, stale, empty, unavailable, and error states.
- Reports Isolation Forest mock anomaly fixture, after
  `GET /api/v1/ml/isolation-forest/anomalies` returns real success, empty,
  unavailable, and error states.
- Reports FinBERT mock sentiment fixture, only after the sanitized FinBERT
  source policy is implemented and real sentiment history is available.

Fallbacks that must remain:

- Explicit mock mode for visual/test isolation.
- Empty states when no persisted records exist.
- Unavailable states when persistence is not deployed or migrations are not
  applied.
- Stale states when records are expired.
- Error states for route, auth, timeout, and backend failures.

Reports must distinguish:

- Real persisted backend data.
- Real transient gateway data.
- Explicit mock-mode demo data.
- Empty persisted history.
- Unavailable persistence.
- Stale model output.

Do not replace mocks with blank panels that look broken. Every panel must state
whether data is real, unavailable, stale, or mock-mode.

## H. Testing Plan

Migration tests:

- Apply `001` through `006` in order.
- Assert new tables, indexes, constraints, and RLS policies exist.
- Assert `visibility` and `user_id` constraints reject invalid combinations.
- Assert forecast horizon, label, severity, status, and source-type constraints.

RLS tests:

- Authenticated user can read `public_market` records.
- User A can read only User A `user_private` records.
- User A cannot read User B `user_private` records.
- Authenticated role cannot insert, update, or delete ML records directly.
- Anonymous role cannot read ML history.

Backend route tests:

- History routes require auth.
- Owner-scoped history returns only current-user records.
- Public-market history returns only approved public records.
- Cursor pagination is stable and URL-safe.
- Expired records are hidden unless `include_expired=true` is approved.
- FinBERT responses never return raw text.

No-secret tests:

- Responses do not include ML service keys or origins, provider keys, exchange
  credentials, request headers, Supabase tokens, service-role secrets, raw
  upstream payloads, raw prompt text, or raw completion text.
- Logs use request hashes and sanitized source metadata only.

Retention tests:

- Cleanup deletes records past retention boundaries.
- Cleanup does not delete non-expired records.
- Stale-but-retained records are hidden by default from user-facing endpoints.

Frontend tests in later mock-removal phase:

- Reports render real persisted data through the shared API client.
- Reports render empty, unavailable, stale, and error states.
- Mock mode stays explicit and does not silently activate on backend failure.
- Not-trading-advice copy remains visible.

## I. Risk Register

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Raw text retention | Legal/privacy exposure and source-rights ambiguity. | Do not store raw FinBERT text in the initial migration. Store hashes and sanitized metadata only. |
| Public vs user-owned confusion | Cross-user data leakage. | Use `visibility` plus `user_id` constraints and separate RLS policies. |
| ML output interpreted as trading advice | Unsafe user behavior. | Persist `advisory='not_trading_advice'`; UI must label output as informational. |
| Stale model output | Users may trust old predictions. | Use `expires_at`, stale states, and default filters hiding expired records. |
| Storage growth | Expensive tables and slow queries. | Retention windows, cleanup job, indexes, summary payloads instead of raw upstream payloads. |
| Provider or ML secret leakage | Credential compromise. | Store no keys, headers, service origins, or raw provider payloads. Run secret hygiene tests. |
| Cross-user leakage through public tables | Private results could become globally readable. | Do not reuse existing public signal/sentiment tables for user-private ML records. |
| FinBERT source fabrication | Sentiment could be shown without approved source provenance. | Require source type, source reference, text hash, attribution metadata, and source allowlist. |
| Backward compatibility break | Existing gateway clients could break if persistence changes route behavior. | Keep F0 gateway routes transient by default. Add persistence explicitly and with tests. |

## Phase F4 Implementation Note

Phase F4 implements the schema portion of this design in
`src/db/006_ml_result_persistence.sql`.

Implemented in Phase F4:

- Dedicated `ml_model_runs`, `ml_forecasts`, `ml_sentiment_results`, and
  `ml_anomaly_events` tables.
- Shared `visibility` and nullable `user_id` ownership constraint separating
  `public_market` records from `user_private` records.
- RLS policies that allow authenticated reads of public-market records and
  owner-scoped reads of private records.
- Browser-role write revocation and service-role write grants.
- Retention metadata through `expires_at`, `retention_policy`, and
  `retention_expires_at` fields where appropriate.
- FinBERT hash/source-reference storage with optional sanitized title/snippet
  metadata only.
- `raw_text_stored boolean not null default false` with a check constraint that
  keeps it false in the initial migration.

Not implemented in Phase F4:

- Backend repositories.
- Backend history routes.
- Gateway persistence writes.
- Frontend ML history UI.
- Report mock removal.
- News ingestion.
- Live trading.

## Exact Next Phase

Recommended next phase: Phase F5 only, backend ML persistence repositories and
history routes.

Scope for F5 should be limited to:

- Add repositories and service methods that read from the Phase F4 ML tables.
- Add authenticated owner-scoped and public-market history routes for ML runs,
  Kronos forecasts, FinBERT sentiment, and Isolation Forest anomalies.
- Add route, repository, RLS, no-secret, and pagination tests.
- Keep existing F0 gateway response routes transient by default unless explicit
  persistence writes are approved inside F5.
- Do not add frontend ML history UI.
- Do not remove report mocks.
- Do not enable live trading.

## Phase F5 Implementation Note

Date: 2026-06-08

Phase F5 implements the read portion of this design:

- `MLHistoryRepository` reads `ml_model_runs`, `ml_forecasts`,
  `ml_sentiment_results`, and `ml_anomaly_events`.
- `MLHistoryService` maps persisted rows to frontend-safe DTOs and strips
  suspicious metadata keys before serialization.
- `GET /api/v1/ml/history/runs`, `GET /api/v1/ml/kronos/forecasts`,
  `GET /api/v1/ml/finbert/sentiment`, and
  `GET /api/v1/ml/isolation-forest/anomalies` are active authenticated
  history routes.

Still not implemented in Phase F5:

- Gateway persistence writes.
- Frontend ML history UI.
- Report mock removal.
- News ingestion or sanitized FinBERT source ingestion.
- Raw FinBERT text storage.
- Provider backend, Supabase Auth, or live-trading changes.

Recommended next phase: Phase F6 only, frontend ML history integration using
the Phase F5 history routes through the shared frontend API client. Do not
remove report mocks or add gateway persistence writes in F6 unless a later
approval explicitly changes that scope.

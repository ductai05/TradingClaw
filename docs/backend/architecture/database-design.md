# TradingClaw v1 Database Design

> **Source**: Migrated from `docs/architecture/database-design.md` on 2026-05-23.
> **Migrations location**: `src/db/` (not `backend/migrations/`)
> **Pydantic schemas**: `src/apps/schemas/` (not `backend/app/schemas/`)

This is the **authoritative DB reference** for coding agents. It explains:

1. Which physical tables exist today (after applying `001` and `002`).
2. Which tables are still pending (deferred to v2).
3. Why each column / index / RLS policy looks the way it does.
4. The migration policy and how to extend the schema.

The scope is the v1 MVP: **SC‑01 XAI, SC‑02 News & Sentiment, SC‑05 Smart Orders, SC‑06 Exchange Onboarding, SC‑08 Portfolio Sync, SC‑10 Cost Governance**. SC‑03 (Backtest), SC‑04 (RiskGuard), SC‑07 (Tutor), SC‑09 (Fallback) tables are deferred; new migrations (`003_…`, `004_…`) will introduce them.

## 1. Physical schema (v1)

| Table | Created in | Purpose | Owning scenario |
| --- | --- | --- | --- |
| `auth.users` | Supabase | Identity (managed) | global |
| `public.user_profiles` | `src/db/001_backend_tables.sql` | Display name, role, JSON state | global |
| `public.exchange_credentials` | `src/db/001_backend_tables.sql` | Encrypted API keys per exchange | SC‑06 |
| `public.agent_results` | `src/db/001_backend_tables.sql` | Generic agent output bucket (**legacy**; new code uses typed tables) | legacy |
| `public.market_data_snapshots` | `src/db/001_backend_tables.sql` | Latest polled ticker cache | SC‑02/05/08 |
| `public.smart_orders` | `src/db/001_backend_tables.sql` + `src/db/002_v1_schema.sql` | Alert / trailing / OCO definitions + `linked_order_id` | SC‑05 |
| `public.smart_order_events` | `src/db/001_backend_tables.sql` | Trigger event log per smart order | SC‑05 |
| `public.portfolio_balances` | `src/db/001_backend_tables.sql` | Per‑exchange free/locked snapshot rows | SC‑08 |
| `public.portfolio_snapshots` | `src/db/001_backend_tables.sql` + `src/db/002_v1_schema.sql` | Whole‑portfolio JSON snapshot + `total_value_usd` | SC‑08 |
| `public.orders` | `src/db/001_backend_tables.sql` + `src/db/002_v1_schema.sql` | Paper/testnet/live orders + `signal_id` FK | SC‑05 / SC‑01 link |
| `public.api_usage_logs` | `src/db/001_backend_tables.sql` | LLM call cost / token ledger | SC‑10 |
| `public.audit_logs` | `src/db/002_v1_schema.sql` | Sensitive action audit trail | SC‑06 |
| `public.assets` | `src/db/002_v1_schema.sql` | Master symbol registry | SC‑02/05/08 |
| `public.news_articles` | `src/db/002_v1_schema.sql` | Crawled news with sentiment + fact score | SC‑02 |
| `public.market_sentiment` | `src/db/002_v1_schema.sql` | Per‑asset sentiment timeseries | SC‑02 |
| `public.signals` | `src/db/002_v1_schema.sql` | AI BUY/SELL/HOLD signals | SC‑01 |
| `public.signal_explanations` | `src/db/002_v1_schema.sql` | XAI explanations (1‑1 with signals) | SC‑01 |
| `public.balances` | `src/db/002_v1_schema.sql` | Normalized per‑asset `total/available/locked` | SC‑08 |
| `public.quota_config` | `src/db/002_v1_schema.sql` | Per‑agent monthly budget + cache TTL | SC‑10 |
| `public.semantic_cache` | `src/db/002_v1_schema.sql` | LLM call cache keyed by `query_hash` | SC‑10 |
| `public.system_logs` | `src/db/002_v1_schema.sql` | Fallback chain audit | SC‑09 (early seed) |

### Deferred to v2

- `risk_settings`, `user_state` dedicated table — SC‑04.
- `trade_journals`, `user_psychology_logs`, `tutor_reports` — SC‑07.
- `backtest_strategies`, `backtest_results`, `market_data_ohlcv` — SC‑03.

The v1 schema does not block these: they're additive and will land in `003_riskguard.sql`, `004_tutor.sql`, `005_backtest.sql`.

## 2. Design decisions (v1)

### 2.1 Why a separate `audit_logs` table now

`src/db/001_backend_tables.sql` stores audit information inside `exchange_credentials.metadata`. This makes auditing key rotations or admin reads expensive and entangles audit data with credential lifecycle (delete a key → lose its audit). `src/db/002_v1_schema.sql` introduces `audit_logs` with `user_id`, `action`, `resource_*`, `ip_address`, `user_agent`, `details`. Existing audit data in `metadata` is left untouched; new code (`AuditLogService.log(...)`) writes exclusively to the new table, satisfying SC‑06 checklist.

### 2.2 `assets` as the symbol authority

Every market‑facing table (`news_articles.symbols[]`, `market_sentiment.asset_symbol`, `signals.asset_symbol`, `balances.asset_symbol`) references `assets.symbol`. This gives us a single place to define `name`, `exchange`, `asset_class`. `assets.symbol` is the natural key (text PK) since exchanges already provide canonical symbols.

`news_articles.symbols` is `text[]` rather than a join table: news typically tags multiple symbols, and we read more than we write. The GIN index supports `WHERE 'BTC' = ANY (symbols)` cheaply.

### 2.3 `signals` and `signal_explanations` (1‑1)

`signal_explanations.signal_id` is `unique` to enforce the 1‑1 relationship. Both `model_version` and `prompt_version` are persisted because XAI auditability requires reproducing the exact text we showed a user — even after we upgrade prompts.

`signals.features` (jsonb) stores the feature vector used by the predictor for downstream backtest and explainability. We chose JSONB over a wide column set because feature columns change with the model.

The new `orders.signal_id` nullable FK fulfils the SC‑01 checklist linking an executed trade to the signal that drove it.

### 2.4 `smart_orders` reconciliation

`src/db/001_backend_tables.sql` already has `order_type IN ('price_alert','trailing_stop','oco')` which matches the ERD's `smart_type` semantics, so we kept the existing column and just added:

- `linked_order_id` (self‑FK, `null` for non‑OCO).
- `actual_fill_price`, `expected_price` for slippage tracking (SC‑05 edge case).

We did **not** rename `order_type → smart_type`; renames break dependents and the column is already in use. The class diagram's `SmartOrder.smart_type` maps to `smart_orders.order_type` in code via the schema in `src/apps/schemas/smart_orders.py`.

### 2.5 Normalized `balances` — naming convention warning

`portfolio_balances` from `src/db/001_backend_tables.sql` records `(free, locked)` per asset per exchange but lacks `total` and an FK to `assets`. We left it as a historical write‑append table and added `balances` as the *current* state with the `(user_id, exchange, asset_symbol)` unique key and a check `total >= available + locked`. The reconciliation cron writes to both: an append‑only row in `portfolio_balances` for history, and an upsert in `balances` for "what is the user's portfolio right now".

**Naming divergence:** `portfolio_balances` uses `free / locked`; `balances` uses `total / available / locked`. These are two different tables with different purposes — never confuse the column names. When writing application code, always use `balances` for current state (SC-08). `portfolio_balances` is legacy history only.

### 2.6 `semantic_cache.expires_at` via trigger

A `BEFORE INSERT` trigger (`set_semantic_cache_expires_at`) sets `expires_at = created_at + ttl_seconds * interval '1 second'` automatically, so the application never needs to pass it explicitly. A stored generated column was tried first but PostgreSQL rejects it because `timestamptz + interval` is not strictly immutable (it depends on the session timezone). The index on `expires_at` remains, so the cleanup job `DELETE FROM semantic_cache WHERE expires_at < now()` is efficient.

### 2.7 `quota_config` defaults

Pre‑seeded for the four v1 agents (`insight`, `news`, `tutor`, `monitor`) with conservative budgets totalling **$200 / month**, matching NFR‑S‑05. Admins can change values via the AdminController in SC‑10; updates run through `set_updated_at` to keep an audit trail.

### 2.8 `system_logs` first cut for SC‑09

Even though full RiskGuard / Fallback Orchestration is v2, we already need `system_logs` to record every LLM fallback in v1 (so the Admin Cost Dashboard's "Provider Health" panel works on day 1). The table is therefore introduced now with the minimum columns: `service`, `agent_name`, `error_type`, `fallback_chain[]`, `resolved_by`, `latency_ms`.

## 3. Row Level Security & grants

| Table | Read access | Write access | Notes |
| --- | --- | --- | --- |
| `assets`, `news_articles`, `market_sentiment`, `signals`, `signal_explanations` | All authenticated users | Server only (service role) | These are global market data; no PII. |
| `balances`, `audit_logs` | Only owning user | Server only | RLS predicate `auth.uid() = user_id`. |
| `quota_config`, `semantic_cache`, `system_logs` | None to `anon/authenticated` | Server only | Admin endpoints read via service role. |
| Existing v1 tables (`exchange_credentials`, `orders`, etc.) | unchanged | unchanged | See `src/db/001_backend_tables.sql`. |

The backend never exposes the Supabase service role to the frontend; the frontend uses anon/authenticated keys with the RLS policies above. Admin reads of admin tables go through the FastAPI controller using the service role, gated by `user_profiles.role = 'admin'`.

## 4. Migration policy

1. **Forward only.** Never edit `src/db/001_backend_tables.sql` or `src/db/002_v1_schema.sql` after they have been applied to any environment. Add a new file `src/db/00N_*.sql` for every change.
2. **Idempotent.** All `create table` and `create index` use `if not exists`; all `create policy` are preceded by `drop policy if exists`. This is required because Supabase apply may re‑run a migration.
3. **One concern per file.** Future migrations should target one scenario, e.g.:
   - `src/db/003_riskguard.sql` → `risk_settings`, `user_state` table, lock checks on `orders`.
   - `src/db/004_tutor.sql` → `trade_journals`, `user_psychology_logs`, `tutor_reports`.
   - `src/db/005_backtest.sql` → `market_data_ohlcv`, `backtest_strategies`, `backtest_results`.
4. **Verification.** A new pytest fixture `src/apps/tests/test_migrations.py` should drop‑then‑re‑apply both files against an ephemeral Postgres in CI, then assert constraints by attempting illegal inserts.

## 5. ERD → code naming map

The class diagram and ERD use UpperCamel + singular nouns (e.g. `SmartOrder`, `SignalExplanation`); SQL tables use snake_case plural. The pydantic schemas in `src/apps/schemas/` should match the SQL column names verbatim (no rename layer). When a class diagram attribute and an SQL column name diverge, the SQL name wins:

| Class diagram | SQL |
| --- | --- |
| `SmartOrder.smart_type` | `smart_orders.order_type` |
| `SignalExplanation.timestamp` | `signal_explanations.created_at` |
| `Balance.total/available/locked` | `balances.total / available / locked` |
| `User.id` | `auth.users.id` |

## 6. Performance considerations

- The hottest read paths in v1 are:
  1. `GET /signals/{symbol}/latest` → `signals(asset_symbol, created_at desc) LIMIT 1` — covered by `signals_asset_created_idx`.
  2. `GET /news?symbol=X` → `news_articles ... WHERE 'X' = ANY(symbols)` ordered by `published_at desc` — covered by `news_articles_symbols_gin_idx` + `news_articles_published_at_idx`.
  3. `GET /portfolio` (per user) → `balances WHERE user_id=?` — covered by `balances_user_idx`.
  4. `GET /api/v1/admin/llm-usage/summary` aggregating `api_usage_logs` — covered by `api_usage_logs_user_date_idx`.
- Write hotspots:
  1. `semantic_cache` insert on every miss + bumping `hit_count` on hit. Use `INSERT … ON CONFLICT (query_hash) DO UPDATE SET hit_count = hit_count + 1, created_at = excluded.created_at` to atomically extend TTL on a hit.
  2. `news_articles` insert ≈ 200 / hour (NFR‑S‑03) — comfortably within Supabase Postgres limits.

## 7. Testing & verification

The PR introducing `src/db/002_v1_schema.sql` should add:

- `src/apps/tests/test_migrations.py` — apply both files; assert tables exist, RLS enabled, `signals_asset_created_idx` present.
- `src/apps/tests/test_signal_explanations.py` — write a signal and an explanation; assert 1‑1 uniqueness; deleting a signal cascades to its explanation.
- `src/apps/tests/test_balances_invariant.py` — attempt to insert a row with `total < available + locked` and expect `IntegrityError`.
- `src/apps/tests/test_semantic_cache.py` — insert; query within TTL returns the row; update sets `hit_count = hit_count + 1`.

These join the existing `src/apps/tests/test_*.py` suite and run on every PR.

## Unit Test References

- `src/apps/tests/test_migrations.py`
- `src/apps/tests/test_signal_explanations.py`
- `src/apps/tests/test_balances_invariant.py`
- `src/apps/tests/test_semantic_cache.py`

## Demo Procedure

1. Apply migrations: `psql -f src/db/001_backend_tables.sql && psql -f src/db/002_v1_schema.sql`
2. Verify tables exist: `\dt public.*` in psql
3. Test RLS: authenticate as user A, attempt to read user B's balances → expect empty result
4. Test constraint: insert a balance with `total < available + locked` → expect error

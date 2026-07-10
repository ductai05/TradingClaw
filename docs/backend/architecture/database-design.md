# TradingClaw Backend Database Design

> **Source**: Migrated from `docs/architecture/database-design.md` on 2026-05-23 and reconciled for Phase 3A.
> **Migrations location**: `src/db/` (not `backend/migrations/`).
> **Pydantic schemas**: `src/apps/schemas/` (not `backend/app/schemas/`).

## Current Phase 3A Database Contract

Phase 3A is in-memory, simulation-only, rule-based/deterministic, no real orders, no LLM providers, no LangChain/LangGraph/Groq, no credential decryption, and no DB migrations.

Phase 3A Bot Engine runtime state is stored in process memory through `SimulationStore`. Simulations and alerts are lost on backend restart by design.

Phase 3A does not add, modify, or require any `src/db` migration. The following are not Phase 3A persistence targets:

- `smart_orders`
- `smart_order_events`
- `orders`
- `api_usage_logs`
- `semantic_cache`
- LLM fallback rows in `system_logs`

If those names appear in older migrations or planned architecture notes, treat them as existing legacy/planned database artifacts only. They are not the Phase 3A implementation contract for bot simulations, monitor status, or tutor explanations.

## Current Implemented Schema Used By Phase 1-2

The active Phase 1-2 backend foundation uses existing migrations for profile, credential, agent-result, and market-data behavior.

| Table | Migration source | Current role |
| --- | --- | --- |
| `auth.users` | Supabase | Identity provider managed by Supabase. |
| `public.user_profiles` | `src/db/001_backend_tables.sql` | User profile and role metadata. |
| `public.exchange_credentials` | `src/db/001_backend_tables.sql` | Encrypted exchange credential records; raw secrets are never returned. |
| `public.agent_results` | `src/db/001_backend_tables.sql` | Legacy agent-result ingestion/retrieval from Phase 1. Not used by Phase 3A Monitor/Tutor APIs. |
| `public.market_data_snapshots` | `src/db/001_backend_tables.sql` | Existing market-data polling cache. |
| `public.audit_logs` | `src/db/002_v1_schema.sql` | Sensitive-action audit trail for existing backend services. |
| `public.assets`, `public.news_articles`, `public.market_sentiment` | `src/db/002_v1_schema.sql` | Existing/planned market-data support tables; not used by Phase 3A bot runtime. |
| `public.signals`, `public.signal_explanations` | `src/db/002_v1_schema.sql` | Existing/planned signal/XAI support tables; not used by Phase 3A bot runtime. |
| `public.portfolio_balances`, `public.portfolio_snapshots`, `public.balances` | `src/db/001_backend_tables.sql`, `src/db/002_v1_schema.sql` | Existing/planned portfolio support tables; not used by Phase 3A bot runtime. |

## Future / Planned Schema - Out of Scope for Phase 3A

The following artifacts may exist in historical migration files or future design work, but they are not active Phase 3A schema requirements:

| Table or concern | Status for Phase 3A |
| --- | --- |
| `smart_orders` | Future/planned smart-order persistence. Phase 3A uses in-memory simulations instead. |
| `smart_order_events` | Future/planned persisted smart-order event log. Phase 3A alert events are in-memory only. |
| `orders` | Future/planned paper/testnet/live order records. Phase 3A does not create order records or execute orders. |
| `llm_token_logs` | Active sanitized token/cost ledger for backend Gemini calls, added by the provider purge and token log migration. |
| `api_usage_logs` | Legacy/planned usage table from early migrations; removed by cleanup migration and not used for active Gemini logging. |
| `quota_config` | Future/planned LLM cost-governance configuration. Phase 3A does not use it. |
| `semantic_cache` | Future/planned LLM cache. Phase 3A does not use semantic caching. |
| `system_logs` fallback rows | Future/planned provider fallback audit. Phase 3A does not run LLM fallback chains. |
| `risk_settings`, dedicated `user_state` | Future RiskGuard scope. |
| `trade_journals`, `user_psychology_logs`, `tutor_reports` | Future tutor/coaching scope. Phase 3A Tutor is rule-based only. |
| `backtest_strategies`, `backtest_results`, `market_data_ohlcv` | Future backtest scope. |

Any future migration for these concerns must be introduced through a later Spec Kit phase, with explicit tests, docs, and demo coverage. Do not implement them as part of Phase 3A.

## Design Notes For Existing Tables

### `audit_logs`

`audit_logs` separates sensitive-action logging from credential metadata. It is used for existing backend security concerns and is not a Phase 3A bot runtime table.

### `assets`, `news_articles`, `market_sentiment`

These tables support market-data and sentiment workflows outside the Phase 3A bot simulation runtime. Phase 3A can report `market_data_service` health in monitor status, but it does not write market sentiment or news records.

### `signals` and `signal_explanations`

These tables are signal/XAI support artifacts. They are not used by Phase 3A Bot Engine, Monitor Agent, or Tutor Agent. Phase 3A Tutor explanations are local rule-based templates, not signal explanation records.

### Existing `smart_orders` / `orders` Migration Artifacts

Older migration files may define `smart_orders`, `smart_order_events`, and `orders`. Their presence in migration history does not make them part of the Phase 3A implementation contract. Phase 3A must not persist bot simulations into these tables, must not place orders, and must not wire simulation alerts to exchange execution.

### Existing LLM / Cache Migration Artifacts

Older migration files may define `api_usage_logs`, `quota_config`,
`semantic_cache`, or `system_logs`. Phase 3A does not call LLM providers, does
not write LLM usage, does not use semantic cache, and does not record LLM
fallback logs. Active post-Phase-3A Gemini usage writes sanitized rows to
`llm_token_logs` only.

## Migration Policy

1. Do not modify already-applied migration files.
2. Add new migration files only for explicitly scoped future phases.
3. Phase 3A must produce no `src/db` changes.
4. Migration tests apply to existing Phase 1-2 database setup only; Phase 3A validation must include an audit that `git diff --name-only -- src\db` returns no files.

## Phase 3A Verification

Required Phase 3A database checks:

- Confirm no new SQL files or migration edits under `src/db`.
- Confirm Bot Engine simulations and alerts use in-memory `SimulationStore`.
- Confirm Monitor status/alerts read in-memory simulation state only.
- Confirm Tutor alert explanations use owner-scoped in-memory alert lookup only.
- Confirm no credential decryption, exchange order API calls, LLM provider calls, or raw secret exposure are introduced.

## Demo Procedure

No database demo applies to Phase 3A. Use [demo-guide.md](../testing/demo-guide.md) Demo 6-9 for in-memory bot simulation, monitor, and tutor flows.

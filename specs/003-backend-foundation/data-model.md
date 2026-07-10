# Data Model: Backend Foundation (Phase 1)

**Feature**: `specs/003-backend-foundation`
**Source of truth**: `src/db/001_backend_tables.sql`

## Entities (Phase 1 scope only)

### 1. UserProfile

**Table**: `public.user_profiles`

| Field | Type | Constraints | Pydantic |
| --- | --- | --- | --- |
| `id` | UUID | PK, auto-generated | Read-only in response |
| `user_id` | UUID | NOT NULL, UNIQUE, FK → auth.users | Derived from JWT `sub`, never from request body |
| `full_name` | TEXT | nullable | `str \| None` |
| `email` | TEXT | nullable | `str \| None` |
| `risk_level` | TEXT | CHECK ('low', 'medium', 'high') | `Literal['low', 'medium', 'high'] \| None` |
| `investment_goal` | TEXT | nullable | `str \| None` |
| `onboarding_completed` | BOOLEAN | default false | `bool`, default `False` |
| `user_state` | JSONB | default '{}' | `dict`, default `{}` |
| `created_at` | TIMESTAMPTZ | auto | Read-only in response |
| `updated_at` | TIMESTAMPTZ | auto (trigger) | Read-only in response |

**RLS Policy**: `auth.uid() = user_id` — authenticated users can manage their own profile only.

**State transitions**: None for Phase 1. `user_state` JSONB is reserved for future use (e.g., `trading_locked`).

**Validation rules**:
- `risk_level` must be one of `low`, `medium`, `high` if provided.
- `user_id` is derived from JWT — any value in request body is ignored.
- One profile per `user_id` enforced by UNIQUE constraint. Duplicate creation → 409.

---

### 2. ExchangeCredential

**Table**: `public.exchange_credentials`

| Field | Type | Constraints | Pydantic |
| --- | --- | --- | --- |
| `id` | UUID | PK, auto-generated | Read-only in response |
| `user_id` | UUID | NOT NULL, FK → auth.users | Derived from JWT, never from request |
| `exchange_name` | TEXT | NOT NULL, CHECK ('binance', 'vndirect') | `Literal['binance', 'vndirect']` — path parameter |
| `encrypted_api_key` | TEXT | NOT NULL | **NEVER in response** — encrypted by backend |
| `encrypted_secret_key` | TEXT | NOT NULL | **NEVER in response** — encrypted by backend |
| `key_label` | TEXT | nullable | `str \| None` |
| `metadata` | JSONB | default '{}' | `dict`, default `{}` |
| `created_at` | TIMESTAMPTZ | auto | Read-only in response |
| `updated_at` | TIMESTAMPTZ | auto (trigger) | Read-only in response |

**RLS Policy**: `REVOKE ALL FROM anon, authenticated`. Backend uses service role key and filters by `user_id`.

**UNIQUE constraint**: `(user_id, exchange_name)` — one credential set per user per exchange.

**Validation rules**:
- `api_key` and `secret_key` in the request body must be non-empty strings.
- Input fields are `SecretStr` — Pydantic masks them in logs/repr.
- `exchange_name` from path param must be 'binance' or 'vndirect'.
- Response schema excludes `encrypted_api_key` and `encrypted_secret_key`.

**Encryption flow**:
```
Request: { api_key: "abc", secret_key: "xyz" }
    ↓ Fernet.encrypt()
Database: { encrypted_api_key: "gAAA...", encrypted_secret_key: "gAAA..." }
    ↓ Response transformation
Response: { exchange_name: "binance", key_label: "my keys", created_at: "..." }
    ← api_key and secret_key are ABSENT from response
```

---

### 3. AgentResult

**Table**: `public.agent_results`

| Field | Type | Constraints | Pydantic |
| --- | --- | --- | --- |
| `id` | UUID | PK, auto-generated | Read-only in response |
| `user_id` | UUID | NOT NULL, FK → auth.users | From request body (agent specifies target user) |
| `agent_name` | TEXT | NOT NULL | `str` |
| `asset_symbol` | TEXT | NOT NULL | `str` |
| `insight_type` | TEXT | NOT NULL | `str` |
| `summary` | TEXT | NOT NULL | `str` |
| `recommendation` | TEXT | CHECK ('buy', 'sell', 'hold', 'watch', 'none'), default 'none' | `Literal[...]`, default 'none' |
| `confidence_score` | NUMERIC | nullable, CHECK 0..1 | `float \| None` |
| `payload` | JSONB | default '{}' | `dict`, default `{}` |
| `created_at` | TIMESTAMPTZ | auto | Read-only in response |

**RLS Policy**: Authenticated users can SELECT only their own results. INSERT is via service role (backend + agent API key).

**Note**: `user_id` in agent result ingestion comes from the request body (the agent specifies which user's result it is). This is the only table where `user_id` is taken from the body, not the JWT — because the agent auth is via `X-Agent-Api-Key`, not user JWT.

---

## Relationships

```
auth.users (Supabase managed)
    ├── 1:1 → user_profiles (user_id UNIQUE)
    ├── 1:N → exchange_credentials (user_id, exchange_name UNIQUE compound)
    └── 1:N → agent_results (user_id)
```

## Tables NOT in Phase 1 scope

The following tables exist in `src/db/001_backend_tables.sql` but are NOT implemented in Phase 1:

- `smart_orders` / `smart_order_events` — Phase 2 (Bot Engine)
- `orders` — Phase 2 (Order Execution)
- `portfolio_balances` / `portfolio_snapshots` — Phase 2 (Portfolio Sync)
- `api_usage_logs` — Phase 2 (Cost Governance)
- `market_data_snapshots` — Phase 2 (Market Data)

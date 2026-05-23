-- =============================================================================
-- TradingClaw v1 schema extension
-- Covers scenarios: SC-01 XAI, SC-02 News & Sentiment, SC-05 Smart Orders,
-- SC-06 Exchange Onboarding, SC-08 Portfolio Sync, SC-10 Cost Governance.
--
-- Forward-only migration. Apply on top of 001_backend_tables.sql.
-- Never modify this file after it has been merged; create 003_*.sql instead.
-- =============================================================================

-- Shared admin role guard (read-only access for the AdminController endpoints
-- in SC-09 / SC-10). Created idempotently as a row in user_profiles.
do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('user', 'admin');
  end if;
end $$;

alter table public.user_profiles
  add column if not exists role public.app_role not null default 'user';

create index if not exists user_profiles_role_idx on public.user_profiles (role);

-- =============================================================================
-- SC-06   audit_logs   (separate the audit trail out of credential metadata)
-- =============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text,
  resource_id text,
  ip_address inet,
  user_agent text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_user_idx on public.audit_logs (user_id);
create index if not exists audit_logs_action_idx on public.audit_logs (action);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- =============================================================================
-- SC-02   assets   (master list of tradable symbols, referenced by news,
-- sentiment, OHLCV, balances, signals)
-- =============================================================================
create table if not exists public.assets (
  symbol text primary key,
  name text not null,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  asset_class text not null default 'crypto'
    check (asset_class in ('crypto', 'equity', 'fx', 'commodity')),
  base_currency text,
  quote_currency text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists assets_exchange_idx on public.assets (exchange);

-- =============================================================================
-- SC-02   news_articles + market_sentiment
-- =============================================================================
create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  external_id text,
  url text,
  raw_text text not null,
  summary text,
  sentiment_score numeric check (sentiment_score is null
                                  or sentiment_score between -1 and 1),
  fact_score numeric check (fact_score is null
                              or fact_score between 0 and 1),
  category text check (category is null
                         or category in ('macro', 'sector', 'company', 'on_chain', 'social')),
  symbols text[] not null default '{}',
  published_at timestamptz not null,
  ingested_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique (source, external_id)
);

create index if not exists news_articles_published_at_idx
  on public.news_articles (published_at desc);
create index if not exists news_articles_symbols_gin_idx
  on public.news_articles using gin (symbols);
create index if not exists news_articles_category_idx
  on public.news_articles (category);

create table if not exists public.market_sentiment (
  id uuid primary key default gen_random_uuid(),
  asset_symbol text not null references public.assets(symbol) on update cascade,
  score numeric not null check (score between -1 and 1),
  window_seconds integer not null default 3600 check (window_seconds > 0),
  source_article_ids uuid[] not null default '{}',
  calculated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists market_sentiment_asset_calc_idx
  on public.market_sentiment (asset_symbol, calculated_at desc);

-- =============================================================================
-- SC-01   signals + signal_explanations
-- =============================================================================
do $$ begin
  if not exists (select 1 from pg_type where typname = 'signal_type') then
    create type public.signal_type as enum ('BUY', 'SELL', 'HOLD');
  end if;
end $$;

create table if not exists public.signals (
  id uuid primary key default gen_random_uuid(),
  asset_symbol text not null references public.assets(symbol) on update cascade,
  signal_type public.signal_type not null,
  confidence numeric not null check (confidence between 0 and 1),
  predictor_version text not null,
  prompt_version text,
  features jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists signals_asset_created_idx
  on public.signals (asset_symbol, created_at desc);
create index if not exists signals_created_idx
  on public.signals (created_at desc);

create table if not exists public.signal_explanations (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null unique references public.signals(id) on delete cascade,
  explanation_text text not null,
  shap_values jsonb not null default '{}'::jsonb,
  drivers jsonb not null default '[]'::jsonb,
  risk_warnings jsonb not null default '[]'::jsonb,
  model_version text not null,
  prompt_version text,
  confidence_score numeric check (confidence_score is null
                                    or confidence_score between 0 and 1),
  llm_provider text,
  llm_model text,
  cache_hit boolean not null default false,
  degraded boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists signal_explanations_created_idx
  on public.signal_explanations (created_at desc);

-- Link orders to signals (SC-01 checklist). Column is nullable to keep
-- backward compatibility with orders placed before signals existed.
alter table public.orders
  add column if not exists signal_id uuid
    references public.signals(id) on delete set null;
create index if not exists orders_signal_id_idx on public.orders (signal_id);

-- =============================================================================
-- SC-05   smart_orders reconciliation
-- The 001 migration already created smart_orders with order_type in
-- ('price_alert','trailing_stop','oco'). Add the columns the ERD requires
-- without rewriting the existing constraint.
-- =============================================================================
alter table public.smart_orders
  add column if not exists linked_order_id uuid
    references public.smart_orders(id) on delete set null,
  add column if not exists actual_fill_price numeric
    check (actual_fill_price is null or actual_fill_price > 0),
  add column if not exists expected_price numeric
    check (expected_price is null or expected_price > 0);

create index if not exists smart_orders_linked_order_idx
  on public.smart_orders (linked_order_id);

-- =============================================================================
-- SC-08   balances (normalized, per-asset) + per-asset FK on portfolio_balances
-- =============================================================================
create table if not exists public.balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  asset_symbol text not null references public.assets(symbol) on update cascade,
  total numeric not null default 0 check (total >= 0),
  available numeric not null default 0 check (available >= 0),
  locked numeric not null default 0 check (locked >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, exchange, asset_symbol),
  check (total >= available + locked - 1e-9)
);

create index if not exists balances_user_idx on public.balances (user_id);
create index if not exists balances_exchange_asset_idx
  on public.balances (exchange, asset_symbol);

drop trigger if exists balances_set_updated_at on public.balances;
create trigger balances_set_updated_at
before update on public.balances
for each row execute function public.set_updated_at();

-- portfolio_snapshots already exists; ensure we capture the total USD value.
alter table public.portfolio_snapshots
  add column if not exists total_value_usd numeric
    check (total_value_usd is null or total_value_usd >= 0);

-- =============================================================================
-- SC-10   quota_config + semantic_cache + system_logs
-- =============================================================================
create table if not exists public.quota_config (
  id uuid primary key default gen_random_uuid(),
  agent_name text not null unique
    check (agent_name in ('insight', 'monitor', 'tutor', 'news', 'backtest', 'riskguard')),
  monthly_budget_usd numeric not null default 50 check (monthly_budget_usd >= 0),
  soft_limit_pct numeric not null default 0.8 check (soft_limit_pct between 0 and 1),
  hard_limit_pct numeric not null default 1.0 check (hard_limit_pct between 0 and 1),
  cache_ttl_seconds integer not null default 3600 check (cache_ttl_seconds > 0),
  default_model text not null default 'llama-3.1-70b-versatile',
  fallback_models text[] not null default
    '{meta-llama/llama-3.1-70b-instruct,gemini-1.5-flash,gpt-4o-mini}'::text[],
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists quota_config_set_updated_at on public.quota_config;
create trigger quota_config_set_updated_at
before update on public.quota_config
for each row execute function public.set_updated_at();

insert into public.quota_config (agent_name, monthly_budget_usd, cache_ttl_seconds)
values
  ('insight',  80, 3600),
  ('news',     40, 21600),
  ('tutor',    40, 86400),
  ('monitor',  40, 3600)
on conflict (agent_name) do nothing;

create table if not exists public.semantic_cache (
  query_hash text primary key,
  agent_name text not null,
  prompt_version text,
  response_text text not null,
  response_payload jsonb not null default '{}'::jsonb,
  model_name text not null,
  provider text not null,
  ttl_seconds integer not null check (ttl_seconds > 0),
  hit_count integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()
);

-- Compute expires_at automatically on INSERT so the application never has to
-- pass it explicitly. A trigger is used because generated columns cannot
-- reference other columns of timestamptz type (non-immutable).
create or replace function public.set_semantic_cache_expires_at()
returns trigger
language plpgsql
as $$
begin
  new.expires_at := new.created_at + (new.ttl_seconds * interval '1 second');
  return new;
end;
$$;

drop trigger if exists semantic_cache_set_expires_at on public.semantic_cache;
create trigger semantic_cache_set_expires_at
before insert on public.semantic_cache
for each row execute function public.set_semantic_cache_expires_at();

create index if not exists semantic_cache_agent_idx on public.semantic_cache (agent_name);
create index if not exists semantic_cache_expires_idx on public.semantic_cache (expires_at);

create table if not exists public.system_logs (
  id uuid primary key default gen_random_uuid(),
  service text not null,
  agent_name text,
  request_id text,
  error_type text not null,
  fallback_chain text[] not null default '{}',
  resolved_by text,
  latency_ms integer,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists system_logs_service_idx on public.system_logs (service);
create index if not exists system_logs_created_idx on public.system_logs (created_at desc);
create index if not exists system_logs_resolved_idx on public.system_logs (resolved_by);

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.audit_logs        enable row level security;
alter table public.assets            enable row level security;
alter table public.news_articles     enable row level security;
alter table public.market_sentiment  enable row level security;
alter table public.signals           enable row level security;
alter table public.signal_explanations enable row level security;
alter table public.balances          enable row level security;
alter table public.quota_config      enable row level security;
alter table public.semantic_cache    enable row level security;
alter table public.system_logs       enable row level security;

-- Public read for shared market data (no PII).
drop policy if exists "Authenticated read assets" on public.assets;
create policy "Authenticated read assets"
on public.assets for select to authenticated using (true);

drop policy if exists "Authenticated read news" on public.news_articles;
create policy "Authenticated read news"
on public.news_articles for select to authenticated using (true);

drop policy if exists "Authenticated read sentiment" on public.market_sentiment;
create policy "Authenticated read sentiment"
on public.market_sentiment for select to authenticated using (true);

drop policy if exists "Authenticated read signals" on public.signals;
create policy "Authenticated read signals"
on public.signals for select to authenticated using (true);

drop policy if exists "Authenticated read explanations" on public.signal_explanations;
create policy "Authenticated read explanations"
on public.signal_explanations for select to authenticated using (true);

-- User-owned data.
drop policy if exists "Users read their own audit" on public.audit_logs;
create policy "Users read their own audit"
on public.audit_logs for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users read their own balances" on public.balances;
create policy "Users read their own balances"
on public.balances for select to authenticated
using ((select auth.uid()) = user_id);

-- Admin-only tables (no direct authenticated access; backend uses service role).
revoke all on public.quota_config   from anon, authenticated;
revoke all on public.semantic_cache from anon, authenticated;
revoke all on public.system_logs    from anon, authenticated;

-- Reads for authenticated tables.
grant select on public.assets, public.news_articles, public.market_sentiment,
              public.signals, public.signal_explanations, public.balances,
              public.audit_logs
  to authenticated;

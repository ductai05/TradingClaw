create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  email text,
  risk_level text check (risk_level in ('low', 'medium', 'high')),
  investment_goal text,
  onboarding_completed boolean not null default false,
  user_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exchange_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange_name text not null check (exchange_name in ('binance', 'vndirect')),
  encrypted_api_key text not null,
  encrypted_secret_key text not null,
  key_label text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, exchange_name)
);

create table if not exists public.agent_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent_name text not null,
  asset_symbol text not null,
  insight_type text not null,
  summary text not null,
  recommendation text not null default 'none'
    check (recommendation in ('buy', 'sell', 'hold', 'watch', 'none')),
  confidence_score numeric check (confidence_score is null or confidence_score between 0 and 1),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.market_data_snapshots (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('binance', 'vndirect')),
  asset_symbol text not null,
  price numeric,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.smart_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  symbol text not null,
  order_type text not null check (order_type in ('price_alert', 'trailing_stop', 'oco')),
  mode text not null default 'alert_only' check (mode in ('alert_only', 'paper', 'testnet', 'live')),
  side text not null default 'sell' check (side in ('buy', 'sell')),
  quantity numeric check (quantity is null or quantity > 0),
  trigger_price numeric check (trigger_price is null or trigger_price > 0),
  stop_price numeric check (stop_price is null or stop_price > 0),
  limit_price numeric check (limit_price is null or limit_price > 0),
  trail_percent numeric check (trail_percent is null or (trail_percent > 0 and trail_percent <= 100)),
  peak_price numeric,
  status text not null default 'active' check (status in ('active', 'triggered', 'cancelled')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.smart_order_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  smart_order_id uuid not null references public.smart_orders(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  asset text not null,
  free numeric not null default 0,
  locked numeric not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange text not null check (exchange in ('binance', 'vndirect')),
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  quantity numeric not null check (quantity > 0),
  mode text not null default 'paper' check (mode in ('paper', 'testnet', 'live')),
  order_type text not null default 'market' check (order_type in ('market', 'limit')),
  price numeric check (price is null or price > 0),
  trigger_price numeric check (trigger_price is null or trigger_price > 0),
  current_price numeric check (current_price is null or current_price > 0),
  status text not null,
  exchange_order_id text,
  failure_reason text,
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table if not exists public.api_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  model text not null,
  prompt_tokens integer not null check (prompt_tokens >= 0),
  completion_tokens integer not null check (completion_tokens >= 0),
  total_tokens integer not null check (total_tokens >= 0),
  estimated_cost numeric not null check (estimated_cost >= 0),
  request_id text not null,
  agent_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

drop trigger if exists exchange_credentials_set_updated_at on public.exchange_credentials;
create trigger exchange_credentials_set_updated_at
before update on public.exchange_credentials
for each row execute function public.set_updated_at();

drop trigger if exists smart_orders_set_updated_at on public.smart_orders;
create trigger smart_orders_set_updated_at
before update on public.smart_orders
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create index if not exists user_profiles_user_id_idx
  on public.user_profiles (user_id);
create index if not exists exchange_credentials_user_id_idx
  on public.exchange_credentials (user_id);
create index if not exists exchange_credentials_exchange_name_idx
  on public.exchange_credentials (exchange_name);
create index if not exists exchange_credentials_user_exchange_idx
  on public.exchange_credentials (user_id, exchange_name);
create index if not exists agent_results_user_id_idx
  on public.agent_results (user_id);
create index if not exists agent_results_asset_symbol_idx
  on public.agent_results (asset_symbol);
create index if not exists agent_results_created_at_idx
  on public.agent_results (created_at desc);
create index if not exists agent_results_user_created_at_idx
  on public.agent_results (user_id, created_at desc);
create index if not exists market_data_snapshots_asset_symbol_idx
  on public.market_data_snapshots (asset_symbol);
create index if not exists market_data_snapshots_created_at_idx
  on public.market_data_snapshots (created_at desc);
create index if not exists market_data_snapshots_provider_asset_created_at_idx
  on public.market_data_snapshots (provider, asset_symbol, created_at desc);
create index if not exists smart_orders_user_id_idx
  on public.smart_orders (user_id);
create index if not exists smart_orders_symbol_idx
  on public.smart_orders (symbol);
create index if not exists smart_orders_status_idx
  on public.smart_orders (status);
create index if not exists smart_orders_active_symbol_idx
  on public.smart_orders (symbol, status) where status = 'active';
create index if not exists smart_order_events_user_created_at_idx
  on public.smart_order_events (user_id, created_at desc);
create index if not exists portfolio_balances_user_created_at_idx
  on public.portfolio_balances (user_id, created_at desc);
create index if not exists portfolio_balances_exchange_asset_idx
  on public.portfolio_balances (exchange, asset);
create index if not exists portfolio_snapshots_user_created_at_idx
  on public.portfolio_snapshots (user_id, created_at desc);
create index if not exists orders_user_id_idx
  on public.orders (user_id);
create index if not exists orders_symbol_idx
  on public.orders (symbol);
create index if not exists orders_status_idx
  on public.orders (status);
create index if not exists orders_exchange_idx
  on public.orders (exchange);
create index if not exists api_usage_logs_user_date_idx
  on public.api_usage_logs (user_id, created_at desc);
create index if not exists api_usage_logs_agent_type_idx
  on public.api_usage_logs (agent_type);

alter table public.user_profiles enable row level security;
alter table public.exchange_credentials enable row level security;
alter table public.agent_results enable row level security;
alter table public.market_data_snapshots enable row level security;
alter table public.smart_orders enable row level security;
alter table public.smart_order_events enable row level security;
alter table public.portfolio_balances enable row level security;
alter table public.portfolio_snapshots enable row level security;
alter table public.orders enable row level security;
alter table public.api_usage_logs enable row level security;

drop policy if exists "Users can manage their own profile" on public.user_profiles;
create policy "Users can manage their own profile"
on public.user_profiles
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own agent results" on public.agent_results;
create policy "Users can read their own agent results"
on public.agent_results
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Authenticated users can read market snapshots" on public.market_data_snapshots;
create policy "Authenticated users can read market snapshots"
on public.market_data_snapshots
for select
to authenticated
using (true);

drop policy if exists "Users can manage their own smart orders" on public.smart_orders;
create policy "Users can manage their own smart orders"
on public.smart_orders
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own smart order events" on public.smart_order_events;
create policy "Users can read their own smart order events"
on public.smart_order_events
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own portfolio balances" on public.portfolio_balances;
create policy "Users can read their own portfolio balances"
on public.portfolio_balances
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own portfolio snapshots" on public.portfolio_snapshots;
create policy "Users can read their own portfolio snapshots"
on public.portfolio_snapshots
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own orders" on public.orders;
create policy "Users can read their own orders"
on public.orders
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own api usage" on public.api_usage_logs;
create policy "Users can read their own api usage"
on public.api_usage_logs
for select
to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_profiles to authenticated;
grant select on public.agent_results to authenticated;
grant select on public.market_data_snapshots to authenticated;
grant select, insert, update on public.smart_orders to authenticated;
grant select on public.smart_order_events to authenticated;
grant select on public.portfolio_balances to authenticated;
grant select on public.portfolio_snapshots to authenticated;
grant select on public.orders to authenticated;
grant select on public.api_usage_logs to authenticated;

revoke all on public.exchange_credentials from anon, authenticated;

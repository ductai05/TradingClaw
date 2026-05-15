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

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

drop trigger if exists exchange_credentials_set_updated_at on public.exchange_credentials;
create trigger exchange_credentials_set_updated_at
before update on public.exchange_credentials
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

alter table public.user_profiles enable row level security;
alter table public.exchange_credentials enable row level security;
alter table public.agent_results enable row level security;
alter table public.market_data_snapshots enable row level security;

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

grant select, insert, update, delete on public.user_profiles to authenticated;
grant select on public.agent_results to authenticated;
grant select on public.market_data_snapshots to authenticated;

revoke all on public.exchange_credentials from anon, authenticated;

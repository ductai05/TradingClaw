-- Phase D market backend contracts.
-- This migration is additive and keeps order execution sandbox/Testnet-only.
-- Rollback notes:
-- - Drop the new child tables before dropping order extension columns.
-- - Drop credential status columns only before released code depends on them.
-- - Do not drop or rewrite encrypted credential material during rollback.

alter table public.exchange_credentials
  add column if not exists enabled boolean not null default true,
  add column if not exists connection_status text not null default 'unknown',
  add column if not exists last_checked_at timestamptz,
  add column if not exists last_error_code text,
  add column if not exists last_error_message text,
  add column if not exists capabilities jsonb not null default '{}'::jsonb,
  add column if not exists status_updated_at timestamptz;

alter table public.exchange_credentials
  drop constraint if exists credential_connection_status_check;

alter table public.exchange_credentials
  add constraint credential_connection_status_check
  check (
    connection_status in (
      'unknown',
      'connected',
      'invalid',
      'timeout',
      'insufficient_permission',
      'disabled',
      'error'
    )
  );

create index if not exists exchange_credentials_user_exchange_status_idx
  on public.exchange_credentials (user_id, exchange_name, connection_status);

create index if not exists exchange_credentials_last_checked_idx
  on public.exchange_credentials (user_id, last_checked_at desc);

create table if not exists public.credential_validation_events (
  id uuid primary key default gen_random_uuid(),
  credential_id uuid references public.exchange_credentials(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange_name text not null,
  status text not null,
  capability text not null,
  error_code text,
  message text,
  capabilities jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now(),
  constraint credential_validation_events_status_check
    check (
      status in (
        'unknown',
        'connected',
        'invalid',
        'timeout',
        'insufficient_permission',
        'disabled',
        'error'
      )
    ),
  constraint credential_validation_events_exchange_check
    check (exchange_name in ('binance', 'binance_testnet'))
);

create index if not exists credential_validation_events_user_checked_idx
  on public.credential_validation_events (user_id, checked_at desc);

create index if not exists credential_validation_events_credential_checked_idx
  on public.credential_validation_events (credential_id, checked_at desc);

alter table public.credential_validation_events enable row level security;

drop policy if exists "Users read their own credential validation events"
  on public.credential_validation_events;

create policy "Users read their own credential validation events"
on public.credential_validation_events
for select to authenticated
using (auth.uid() = user_id);

grant select on public.credential_validation_events to authenticated;
revoke insert, update, delete on public.credential_validation_events from anon, authenticated;

alter table public.orders
  add column if not exists source text not null default 'binance_testnet',
  add column if not exists account_mode text not null default 'sandbox',
  add column if not exists credential_id uuid references public.exchange_credentials(id) on delete set null,
  add column if not exists orig_qty numeric(38, 18),
  add column if not exists executed_qty numeric(38, 18),
  add column if not exists cumulative_quote_qty numeric(38, 18),
  add column if not exists quote_order_qty numeric(38, 18),
  add column if not exists time_in_force text,
  add column if not exists submitted_at timestamptz,
  add column if not exists provider_updated_at timestamptz,
  add column if not exists status_reason_code text,
  add column if not exists status_reason_message text;

alter table public.orders
  drop constraint if exists orders_source_check;

alter table public.orders
  add constraint orders_source_check
  check (source in ('binance_testnet'));

alter table public.orders
  drop constraint if exists orders_account_mode_check;

alter table public.orders
  add constraint orders_account_mode_check
  check (account_mode = 'sandbox');

alter table public.orders
  drop constraint if exists orders_no_live_mode_check;

alter table public.orders
  add constraint orders_no_live_mode_check
  check (mode in ('paper', 'testnet'))
  not valid;

create index if not exists orders_user_created_at_idx
  on public.orders (user_id, created_at desc);

create index if not exists orders_user_symbol_created_at_idx
  on public.orders (user_id, symbol, created_at desc);

create index if not exists orders_user_status_created_at_idx
  on public.orders (user_id, status, created_at desc);

create table if not exists public.order_fills (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  exchange_trade_id text,
  price numeric(38, 18) not null,
  quantity numeric(38, 18) not null,
  commission numeric(38, 18) not null default 0,
  commission_asset text,
  filled_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists order_fills_order_idx
  on public.order_fills (order_id);

create index if not exists order_fills_user_filled_idx
  on public.order_fills (user_id, filled_at desc);

create unique index if not exists order_fills_order_trade_idx
  on public.order_fills (order_id, exchange_trade_id)
  where exchange_trade_id is not null;

alter table public.order_fills enable row level security;

drop policy if exists "Users read their own order fills" on public.order_fills;

create policy "Users read their own order fills"
on public.order_fills
for select to authenticated
using (auth.uid() = user_id);

grant select on public.order_fills to authenticated;
revoke insert, update, delete on public.order_fills from anon, authenticated;

create table if not exists public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  status text,
  error_code text,
  message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint order_status_events_event_type_check
    check (
      event_type in (
        'submitted',
        'accepted',
        'filled',
        'partially_filled',
        'rejected',
        'cancelled',
        'failed'
      )
    )
);

create index if not exists order_status_events_order_created_idx
  on public.order_status_events (order_id, created_at asc);

create index if not exists order_status_events_user_created_idx
  on public.order_status_events (user_id, created_at desc);

alter table public.order_status_events enable row level security;

drop policy if exists "Users read their own order status events"
  on public.order_status_events;

create policy "Users read their own order status events"
on public.order_status_events
for select to authenticated
using (auth.uid() = user_id);

grant select on public.order_status_events to authenticated;
revoke insert, update, delete on public.order_status_events from anon, authenticated;

alter table public.assets
  add column if not exists display_name text,
  add column if not exists status text not null default 'TRADING',
  add column if not exists icon_key text,
  add column if not exists base_precision integer,
  add column if not exists quote_precision integer,
  add column if not exists min_quantity numeric(38, 18),
  add column if not exists min_notional numeric(38, 18),
  add column if not exists step_size numeric(38, 18),
  add column if not exists tick_size numeric(38, 18),
  add column if not exists supported_intervals text[] not null default '{}'::text[],
  add column if not exists supported_order_types text[] not null default '{}'::text[],
  add column if not exists funding_supported boolean not null default false,
  add column if not exists funding_support_state text not null default 'unsupported',
  add column if not exists rules_updated_at timestamptz;

alter table public.assets
  drop constraint if exists assets_funding_support_state_check;

alter table public.assets
  add constraint assets_funding_support_state_check
  check (funding_support_state in ('unsupported', 'available', 'unavailable'));

create index if not exists assets_exchange_status_idx
  on public.assets (exchange, status);

create index if not exists assets_quote_asset_idx
  on public.assets (quote_currency);

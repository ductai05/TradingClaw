-- Retire the legacy equity provider from active database constraints and add
-- the LLM token usage ledger.
--
-- Forward-only migration. This project uses a clean-state policy for the
-- retired provider: historical rows using that provider are removed before the
-- tightened check constraints are installed.

delete from public.exchange_credentials
where exchange_name = 'vndirect';

delete from public.market_data_snapshots
where provider = 'vndirect';

delete from public.smart_orders
where exchange = 'vndirect';

delete from public.portfolio_balances
where exchange = 'vndirect';

delete from public.portfolio_snapshots
where exchange = 'vndirect';

delete from public.orders
where exchange = 'vndirect';

delete from public.balances
where exchange = 'vndirect';

delete from public.assets
where exchange = 'vndirect';

do $$
begin
  if exists (select 1 from public.exchange_credentials where exchange_name = 'vndirect') then
    raise exception 'Retired provider rows remain in exchange_credentials';
  end if;
  if exists (select 1 from public.market_data_snapshots where provider = 'vndirect') then
    raise exception 'Retired provider rows remain in market_data_snapshots';
  end if;
  if exists (select 1 from public.smart_orders where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in smart_orders';
  end if;
  if exists (select 1 from public.portfolio_balances where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in portfolio_balances';
  end if;
  if exists (select 1 from public.portfolio_snapshots where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in portfolio_snapshots';
  end if;
  if exists (select 1 from public.orders where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in orders';
  end if;
  if exists (select 1 from public.balances where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in balances';
  end if;
  if exists (select 1 from public.assets where exchange = 'vndirect') then
    raise exception 'Retired provider rows remain in assets';
  end if;
end $$;

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'exchange_credentials'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) like '%exchange_name%'
  loop
    execute format('alter table public.exchange_credentials drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.exchange_credentials
  add constraint exchange_credentials_exchange_name_check
  check (exchange_name in ('binance', 'binance_testnet'));

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'market_data_snapshots'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) like '%provider%'
  loop
    execute format('alter table public.market_data_snapshots drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.market_data_snapshots
  add constraint market_data_snapshots_provider_check
  check (provider in ('binance', 'binance_testnet'));

do $$
declare
  table_name text;
  constraint_name text;
begin
  foreach table_name in array array[
    'smart_orders',
    'portfolio_balances',
    'portfolio_snapshots',
    'orders',
    'assets',
    'balances'
  ]
  loop
    for constraint_name in
      select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace nsp on nsp.oid = rel.relnamespace
      where nsp.nspname = 'public'
        and rel.relname = table_name
        and con.contype = 'c'
        and pg_get_constraintdef(con.oid) like '%exchange%'
    loop
      execute format('alter table public.%I drop constraint %I', table_name, constraint_name);
    end loop;
  end loop;
end $$;

alter table public.smart_orders
  add constraint smart_orders_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

alter table public.portfolio_balances
  add constraint portfolio_balances_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

alter table public.portfolio_snapshots
  add constraint portfolio_snapshots_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

alter table public.orders
  add constraint orders_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

alter table public.assets
  add constraint assets_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

alter table public.balances
  add constraint balances_exchange_check
  check (exchange in ('binance', 'binance_testnet'));

create table if not exists public.llm_token_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  model_name text not null,
  prompt_tokens integer not null check (prompt_tokens >= 0),
  completion_tokens integer not null check (completion_tokens >= 0),
  total_tokens integer not null check (total_tokens = prompt_tokens + completion_tokens),
  cost numeric(18, 10) not null check (cost >= 0),
  timestamp timestamptz not null default now()
);

create index if not exists llm_token_logs_user_timestamp_idx
  on public.llm_token_logs (user_id, timestamp desc);

create index if not exists llm_token_logs_model_timestamp_idx
  on public.llm_token_logs (model_name, timestamp desc);

alter table public.llm_token_logs enable row level security;

drop policy if exists "Users can read their own llm token logs"
  on public.llm_token_logs;
create policy "Users can read their own llm token logs"
on public.llm_token_logs
for select
to authenticated
using (auth.uid() = user_id);

grant select on public.llm_token_logs to authenticated;

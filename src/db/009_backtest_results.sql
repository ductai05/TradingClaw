-- TradingClaw-Backtest result storage (arch doc §3.2, §5.4, §5.6).
-- Persists each backtest run fully isolated from live/simulation trading (§5.1):
-- request config + aggregate metrics + full trade log + equity curve as JSON.
-- Fully additive.
-- Rollback notes:
-- - Drop public.backtest_results; no other table is altered.
-- - Rows are always user-private (user_id not null).

create extension if not exists pgcrypto;

create table if not exists public.backtest_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  interval text not null,
  strategy_type text not null,
  config jsonb not null default '{}'::jsonb,
  metrics jsonb not null default '{}'::jsonb,
  trades jsonb not null default '[]'::jsonb,
  equity_curve jsonb not null default '[]'::jsonb,
  candles_evaluated integer not null default 0,
  created_at timestamptz not null default now(),
  constraint backtest_results_strategy_check
    check (strategy_type in ('sma_crossover', 'trailing_stop', 'oco')),
  constraint backtest_results_candles_check
    check (candles_evaluated >= 0)
);

create index if not exists backtest_results_user_idx
  on public.backtest_results (user_id, created_at desc);

create index if not exists backtest_results_user_symbol_idx
  on public.backtest_results (user_id, symbol, created_at desc);

alter table public.backtest_results enable row level security;

drop policy if exists "Users read their own backtest results"
  on public.backtest_results;
create policy "Users read their own backtest results"
on public.backtest_results
for select
to authenticated
using ((select auth.uid()) = user_id);

grant select on public.backtest_results to authenticated;
grant select, insert, update, delete on public.backtest_results to service_role;
revoke all on public.backtest_results from anon;
revoke insert, update, delete on public.backtest_results from authenticated;

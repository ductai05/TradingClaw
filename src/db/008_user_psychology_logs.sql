-- Behavioral risk / psychology event log (RiskGuard).
-- Persists journal-emotion syncs and RiskGuard flag events so the Tutor agent
-- and the Psychology Score can read server-side emotion. Fully additive.
-- Rollback notes:
-- - Drop public.user_psychology_logs; no other table is altered.
-- - Rows are always user-private (user_id not null).

create extension if not exists pgcrypto;

create table if not exists public.user_psychology_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  emotion text not null,
  flag text,
  order_ids uuid[] not null default '{}',
  emotion_score numeric,
  overridden boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  constraint user_psychology_logs_emotion_check
    check (emotion in ('greedy', 'frustrated', 'fearful', 'confident', 'neutral')),
  constraint user_psychology_logs_flag_check
    check (flag is null or flag in ('fomo', 'revenge', 'behavioral')),
  constraint user_psychology_logs_emotion_score_check
    check (emotion_score is null or (emotion_score >= 0 and emotion_score <= 1))
);

create index if not exists user_psychology_logs_user_idx
  on public.user_psychology_logs (user_id, created_at desc);

create index if not exists user_psychology_logs_user_flag_idx
  on public.user_psychology_logs (user_id, flag, created_at desc);

alter table public.user_psychology_logs enable row level security;

drop policy if exists "Users read their own psychology logs"
  on public.user_psychology_logs;
create policy "Users read their own psychology logs"
on public.user_psychology_logs
for select
to authenticated
using ((select auth.uid()) = user_id);

grant select on public.user_psychology_logs to authenticated;
grant select, insert, update, delete on public.user_psychology_logs to service_role;
revoke all on public.user_psychology_logs from anon;
revoke insert, update, delete on public.user_psychology_logs from authenticated;

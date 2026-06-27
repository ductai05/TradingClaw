-- Phase F4 ML result persistence schema.
-- This migration is additive and stores sanitized ML result metadata only.
-- Rollback notes:
-- - Drop child tables before dropping ml_model_runs.
-- - Dropping these tables removes durable ML history only.
-- - No existing profile, credential, order, portfolio, gateway, or trading
--   tables are altered by this migration.

create extension if not exists pgcrypto;

create table if not exists public.ml_model_runs (
  id uuid primary key default gen_random_uuid(),
  visibility text not null,
  user_id uuid references auth.users(id) on delete cascade,
  model_family text not null,
  model_name text,
  model_version text,
  status text not null,
  latency_ms integer,
  request_hash text not null,
  input_summary jsonb not null default '{}'::jsonb,
  output_summary jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  safe_metadata jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  expires_at timestamptz,
  retention_policy text not null default 'ml_result_default',
  retention_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ml_model_runs_visibility_check
    check (visibility in ('public_market', 'user_private')),
  constraint ml_model_runs_visibility_user_check
    check (
      (visibility = 'public_market' and user_id is null)
      or (visibility = 'user_private' and user_id is not null)
    ),
  constraint ml_model_runs_model_family_check
    check (model_family in ('kronos', 'finbert', 'isolation_forest')),
  constraint ml_model_runs_status_check
    check (
      status in (
        'success',
        'unavailable',
        'timeout',
        'invalid_request',
        'model_error',
        'upstream_error',
        'degraded'
      )
    ),
  constraint ml_model_runs_latency_check
    check (latency_ms is null or latency_ms >= 0),
  constraint ml_model_runs_request_hash_check
    check (length(request_hash) between 32 and 128),
  constraint ml_model_runs_input_summary_check
    check (jsonb_typeof(input_summary) = 'object'),
  constraint ml_model_runs_output_summary_check
    check (jsonb_typeof(output_summary) = 'object'),
  constraint ml_model_runs_safe_metadata_check
    check (jsonb_typeof(safe_metadata) = 'object'),
  constraint ml_model_runs_error_message_length_check
    check (error_message is null or length(error_message) <= 500),
  constraint ml_model_runs_expires_after_generated_check
    check (expires_at is null or expires_at >= generated_at),
  constraint ml_model_runs_retention_after_generated_check
    check (retention_expires_at is null or retention_expires_at >= generated_at)
);

drop trigger if exists ml_model_runs_set_updated_at on public.ml_model_runs;
create trigger ml_model_runs_set_updated_at
before update on public.ml_model_runs
for each row execute function public.set_updated_at();

create index if not exists ml_model_runs_user_generated_idx
  on public.ml_model_runs (user_id, generated_at desc);

create index if not exists ml_model_runs_model_generated_idx
  on public.ml_model_runs (model_family, model_name, generated_at desc);

create index if not exists ml_model_runs_visibility_model_generated_idx
  on public.ml_model_runs (visibility, model_family, generated_at desc);

create index if not exists ml_model_runs_request_hash_idx
  on public.ml_model_runs (model_family, request_hash);

create index if not exists ml_model_runs_expires_idx
  on public.ml_model_runs (expires_at);

create index if not exists ml_model_runs_retention_expires_idx
  on public.ml_model_runs (retention_expires_at);

create table if not exists public.ml_forecasts (
  id uuid primary key default gen_random_uuid(),
  model_run_id uuid not null references public.ml_model_runs(id) on delete cascade,
  visibility text not null,
  user_id uuid references auth.users(id) on delete cascade,
  symbol text not null,
  timeframe text not null,
  horizon integer not null,
  forecast_points jsonb not null default '[]'::jsonb,
  confidence_bands jsonb,
  source_candle_window jsonb not null default '{}'::jsonb,
  advisory text not null default 'not_trading_advice',
  generated_at timestamptz not null default now(),
  expires_at timestamptz not null,
  retention_policy text not null default 'kronos_forecast_90d',
  retention_expires_at timestamptz,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ml_forecasts_visibility_check
    check (visibility in ('public_market', 'user_private')),
  constraint ml_forecasts_visibility_user_check
    check (
      (visibility = 'public_market' and user_id is null)
      or (visibility = 'user_private' and user_id is not null)
    ),
  constraint ml_forecasts_symbol_check
    check (symbol = upper(symbol) and length(symbol) between 3 and 20),
  constraint ml_forecasts_timeframe_check
    check (
      timeframe in (
        '1m',
        '3m',
        '5m',
        '15m',
        '30m',
        '1h',
        '2h',
        '4h',
        '6h',
        '8h',
        '12h',
        '1d',
        '3d',
        '1w',
        '1M'
      )
    ),
  constraint ml_forecasts_horizon_check
    check (horizon > 0 and horizon <= 1000),
  constraint ml_forecasts_points_check
    check (jsonb_typeof(forecast_points) = 'array'),
  constraint ml_forecasts_confidence_bands_check
    check (
      confidence_bands is null
      or jsonb_typeof(confidence_bands) in ('object', 'array')
    ),
  constraint ml_forecasts_source_window_check
    check (jsonb_typeof(source_candle_window) = 'object'),
  constraint ml_forecasts_safe_metadata_check
    check (jsonb_typeof(safe_metadata) = 'object'),
  constraint ml_forecasts_advisory_check
    check (advisory = 'not_trading_advice'),
  constraint ml_forecasts_expires_after_generated_check
    check (expires_at >= generated_at),
  constraint ml_forecasts_retention_after_generated_check
    check (retention_expires_at is null or retention_expires_at >= generated_at)
);

create index if not exists ml_forecasts_model_run_idx
  on public.ml_forecasts (model_run_id);

create index if not exists ml_forecasts_symbol_timeframe_generated_idx
  on public.ml_forecasts (symbol, timeframe, generated_at desc);

create index if not exists ml_forecasts_user_symbol_timeframe_generated_idx
  on public.ml_forecasts (user_id, symbol, timeframe, generated_at desc);

create index if not exists ml_forecasts_expires_idx
  on public.ml_forecasts (expires_at);

create index if not exists ml_forecasts_retention_expires_idx
  on public.ml_forecasts (retention_expires_at);

create table if not exists public.ml_sentiment_results (
  id uuid primary key default gen_random_uuid(),
  model_run_id uuid not null references public.ml_model_runs(id) on delete cascade,
  visibility text not null,
  user_id uuid references auth.users(id) on delete cascade,
  symbol text,
  source_type text not null,
  source_reference text not null,
  source_provider text,
  source_published_at timestamptz,
  source_url_hash text,
  sanitized_title text,
  sanitized_snippet text,
  text_hash text not null,
  label text not null,
  score numeric,
  confidence numeric,
  probabilities jsonb not null default '{}'::jsonb,
  raw_text_stored boolean not null default false,
  generated_at timestamptz not null default now(),
  expires_at timestamptz,
  retention_policy text not null default 'finbert_sentiment_90d',
  retention_expires_at timestamptz not null,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ml_sentiment_results_visibility_check
    check (visibility in ('public_market', 'user_private')),
  constraint ml_sentiment_results_visibility_user_check
    check (
      (visibility = 'public_market' and user_id is null)
      or (visibility = 'user_private' and user_id is not null)
    ),
  constraint ml_sentiment_results_symbol_check
    check (
      symbol is null
      or (symbol = upper(symbol) and length(symbol) between 3 and 20)
    ),
  constraint ml_sentiment_results_source_type_check
    check (
      source_type in (
        'news_article',
        'market_update',
        'operator_seed',
        'user_private_note',
        'external_reference'
      )
    ),
  constraint ml_sentiment_results_source_reference_check
    check (length(source_reference) between 1 and 512),
  constraint ml_sentiment_results_source_url_hash_check
    check (source_url_hash is null or length(source_url_hash) between 32 and 128),
  constraint ml_sentiment_results_title_length_check
    check (sanitized_title is null or length(sanitized_title) <= 200),
  constraint ml_sentiment_results_snippet_length_check
    check (sanitized_snippet is null or length(sanitized_snippet) <= 280),
  constraint ml_sentiment_results_text_hash_check
    check (length(text_hash) between 32 and 128),
  constraint ml_sentiment_results_label_check
    check (label in ('positive', 'negative', 'neutral', 'unknown')),
  constraint ml_sentiment_results_score_check
    check (score is null or (score >= 0 and score <= 1)),
  constraint ml_sentiment_results_confidence_check
    check (confidence is null or (confidence >= 0 and confidence <= 1)),
  constraint ml_sentiment_results_probabilities_check
    check (jsonb_typeof(probabilities) = 'object'),
  constraint ml_sentiment_results_safe_metadata_check
    check (jsonb_typeof(safe_metadata) = 'object'),
  constraint ml_sentiment_results_raw_text_stored_check
    check (raw_text_stored = false),
  constraint ml_sentiment_results_expires_after_generated_check
    check (expires_at is null or expires_at >= generated_at),
  constraint ml_sentiment_results_retention_after_generated_check
    check (retention_expires_at >= generated_at)
);

create index if not exists ml_sentiment_results_model_run_idx
  on public.ml_sentiment_results (model_run_id);

create index if not exists ml_sentiment_results_symbol_generated_idx
  on public.ml_sentiment_results (symbol, generated_at desc);

create index if not exists ml_sentiment_results_source_generated_idx
  on public.ml_sentiment_results (source_type, source_reference, generated_at desc);

create index if not exists ml_sentiment_results_user_generated_idx
  on public.ml_sentiment_results (user_id, generated_at desc);

create index if not exists ml_sentiment_results_text_hash_model_run_idx
  on public.ml_sentiment_results (text_hash, model_run_id);

create index if not exists ml_sentiment_results_expires_idx
  on public.ml_sentiment_results (expires_at);

create index if not exists ml_sentiment_results_retention_expires_idx
  on public.ml_sentiment_results (retention_expires_at);

create table if not exists public.ml_anomaly_events (
  id uuid primary key default gen_random_uuid(),
  model_run_id uuid not null references public.ml_model_runs(id) on delete cascade,
  visibility text not null,
  user_id uuid references auth.users(id) on delete cascade,
  symbol text not null,
  timeframe text not null,
  anomaly_score numeric,
  threshold numeric,
  is_anomaly boolean not null,
  severity text not null default 'unknown',
  source_feature_window jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  expires_at timestamptz,
  retention_policy text not null default 'isolation_forest_anomaly_90d',
  retention_expires_at timestamptz,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ml_anomaly_events_visibility_check
    check (visibility in ('public_market', 'user_private')),
  constraint ml_anomaly_events_visibility_user_check
    check (
      (visibility = 'public_market' and user_id is null)
      or (visibility = 'user_private' and user_id is not null)
    ),
  constraint ml_anomaly_events_symbol_check
    check (symbol = upper(symbol) and length(symbol) between 3 and 20),
  constraint ml_anomaly_events_timeframe_check
    check (
      timeframe in (
        '1m',
        '3m',
        '5m',
        '15m',
        '30m',
        '1h',
        '2h',
        '4h',
        '6h',
        '8h',
        '12h',
        '1d',
        '3d',
        '1w',
        '1M'
      )
    ),
  constraint ml_anomaly_events_severity_check
    check (severity in ('low', 'medium', 'high', 'unknown')),
  constraint ml_anomaly_events_source_window_check
    check (jsonb_typeof(source_feature_window) = 'object'),
  constraint ml_anomaly_events_safe_metadata_check
    check (jsonb_typeof(safe_metadata) = 'object'),
  constraint ml_anomaly_events_expires_after_generated_check
    check (expires_at is null or expires_at >= generated_at),
  constraint ml_anomaly_events_retention_after_generated_check
    check (retention_expires_at is null or retention_expires_at >= generated_at)
);

create index if not exists ml_anomaly_events_model_run_idx
  on public.ml_anomaly_events (model_run_id);

create index if not exists ml_anomaly_events_symbol_timeframe_generated_idx
  on public.ml_anomaly_events (symbol, timeframe, generated_at desc);

create index if not exists ml_anomaly_events_user_symbol_generated_idx
  on public.ml_anomaly_events (user_id, symbol, generated_at desc);

create index if not exists ml_anomaly_events_severity_generated_idx
  on public.ml_anomaly_events (severity, generated_at desc);

create index if not exists ml_anomaly_events_expires_idx
  on public.ml_anomaly_events (expires_at);

create index if not exists ml_anomaly_events_retention_expires_idx
  on public.ml_anomaly_events (retention_expires_at);

alter table public.ml_model_runs enable row level security;
alter table public.ml_forecasts enable row level security;
alter table public.ml_sentiment_results enable row level security;
alter table public.ml_anomaly_events enable row level security;

drop policy if exists "Authenticated read public ml model runs"
  on public.ml_model_runs;
create policy "Authenticated read public ml model runs"
on public.ml_model_runs
for select
to authenticated
using (visibility = 'public_market' and user_id is null);

drop policy if exists "Users read their own private ml model runs"
  on public.ml_model_runs;
create policy "Users read their own private ml model runs"
on public.ml_model_runs
for select
to authenticated
using (visibility = 'user_private' and (select auth.uid()) = user_id);

drop policy if exists "Authenticated read public ml forecasts"
  on public.ml_forecasts;
create policy "Authenticated read public ml forecasts"
on public.ml_forecasts
for select
to authenticated
using (visibility = 'public_market' and user_id is null);

drop policy if exists "Users read their own private ml forecasts"
  on public.ml_forecasts;
create policy "Users read their own private ml forecasts"
on public.ml_forecasts
for select
to authenticated
using (visibility = 'user_private' and (select auth.uid()) = user_id);

drop policy if exists "Authenticated read public ml sentiment"
  on public.ml_sentiment_results;
create policy "Authenticated read public ml sentiment"
on public.ml_sentiment_results
for select
to authenticated
using (visibility = 'public_market' and user_id is null);

drop policy if exists "Users read their own private ml sentiment"
  on public.ml_sentiment_results;
create policy "Users read their own private ml sentiment"
on public.ml_sentiment_results
for select
to authenticated
using (visibility = 'user_private' and (select auth.uid()) = user_id);

drop policy if exists "Authenticated read public ml anomalies"
  on public.ml_anomaly_events;
create policy "Authenticated read public ml anomalies"
on public.ml_anomaly_events
for select
to authenticated
using (visibility = 'public_market' and user_id is null);

drop policy if exists "Users read their own private ml anomalies"
  on public.ml_anomaly_events;
create policy "Users read their own private ml anomalies"
on public.ml_anomaly_events
for select
to authenticated
using (visibility = 'user_private' and (select auth.uid()) = user_id);

grant select on public.ml_model_runs to authenticated;
grant select on public.ml_forecasts to authenticated;
grant select on public.ml_sentiment_results to authenticated;
grant select on public.ml_anomaly_events to authenticated;

grant select, insert, update, delete on public.ml_model_runs to service_role;
grant select, insert, update, delete on public.ml_forecasts to service_role;
grant select, insert, update, delete on public.ml_sentiment_results to service_role;
grant select, insert, update, delete on public.ml_anomaly_events to service_role;

revoke all on public.ml_model_runs from anon;
revoke all on public.ml_forecasts from anon;
revoke all on public.ml_sentiment_results from anon;
revoke all on public.ml_anomaly_events from anon;

revoke insert, update, delete on public.ml_model_runs from authenticated;
revoke insert, update, delete on public.ml_forecasts from authenticated;
revoke insert, update, delete on public.ml_sentiment_results from authenticated;
revoke insert, update, delete on public.ml_anomaly_events from authenticated;

-- Cleanup is intentionally left to a later backend job or deployment-specific
-- scheduler. Future readers should hide expired rows by default before any
-- physical deletion job is approved.

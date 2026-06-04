-- Spec 014: AI trading signals and market news filtering persistence.

create extension if not exists pgcrypto;

create table if not exists public.trading_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null,
  asset_symbol text not null,
  timeframe text not null default '1h',
  direction text not null check (direction in ('BUY', 'SELL')),
  confidence_score numeric not null check (confidence_score >= 0 and confidence_score <= 1),
  kronos_variant text not null default 'Kronos-Tokenizer-base',
  forecasted_at timestamptz not null,
  expires_at timestamptz null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'STALE', 'RETRACTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_trading_signals_asset_forecasted
  on public.trading_signals (asset_symbol, forecasted_at desc);
create index if not exists idx_trading_signals_user_asset
  on public.trading_signals (user_id, asset_symbol);

create table if not exists public.signal_shap_features (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null references public.trading_signals(id) on delete cascade,
  feature_name text not null,
  feature_value text null,
  shap_value numeric not null,
  importance_rank int not null check (importance_rank >= 1),
  created_at timestamptz not null default now(),
  unique (signal_id, importance_rank)
);

create index if not exists idx_signal_shap_features_signal
  on public.signal_shap_features (signal_id);

create table if not exists public.signal_explanations (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null unique references public.trading_signals(id) on delete cascade,
  language text not null default 'vi',
  summary_text text not null,
  llm_model text null,
  generation_latency_ms int null,
  fallback_used boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news_items (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('vietstock', 'reuters', 'twitter_x', 'reddit')),
  source_item_id text null,
  canonical_url text null,
  headline text not null,
  body_text text not null,
  published_at timestamptz null,
  crawled_at timestamptz not null default now(),
  fact_score numeric not null check (fact_score >= 0 and fact_score <= 1),
  sentiment_score numeric not null check (sentiment_score >= -1 and sentiment_score <= 1),
  importance_score numeric not null,
  cluster_id uuid null,
  language text not null default 'vi',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_news_items_source_crawled
  on public.news_items (source, crawled_at desc);
create index if not exists idx_news_items_cluster
  on public.news_items (cluster_id);

create table if not exists public.news_clusters (
  id uuid primary key default gen_random_uuid(),
  cluster_key text not null unique,
  representative_news_item_id uuid null references public.news_items(id),
  member_count int not null check (member_count >= 1),
  cluster_importance_score numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.news_items
  drop constraint if exists news_items_cluster_id_fkey;
alter table public.news_items
  add constraint news_items_cluster_id_fkey foreign key (cluster_id)
  references public.news_clusters(id);

create table if not exists public.news_summaries (
  id uuid primary key default gen_random_uuid(),
  summary_type text not null check (summary_type in ('DAILY', 'SPIKE')),
  summary_date date null,
  spike_event_id text null,
  generated_at timestamptz not null default now(),
  item_count int not null check (item_count >= 1 and item_count <= 5),
  status text not null check (status in ('READY', 'PARTIAL', 'FAILED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_news_summaries_type_generated
  on public.news_summaries (summary_type, generated_at desc);

create table if not exists public.news_summary_items (
  id uuid primary key default gen_random_uuid(),
  summary_id uuid not null references public.news_summaries(id) on delete cascade,
  news_item_id uuid not null references public.news_items(id),
  display_rank int not null check (display_rank >= 1 and display_rank <= 5),
  vietnamese_summary text not null,
  created_at timestamptz not null default now(),
  unique (summary_id, display_rank)
);

create index if not exists idx_news_summary_items_summary
  on public.news_summary_items (summary_id);

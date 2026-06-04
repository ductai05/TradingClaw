# Data Model: AI Trading Signals & Market Noise Filtering

## Shared Enum: SourceMode
- `LIVE_PROVIDER`: Record was produced from a configured real external provider and can be published in normal runtime mode.
- `TEST_FIXTURE`: Record was produced by unit/integration test fixtures and cannot be published as live output.
- `DEMO_SEED`: Record was manually seeded for local/demo-only use and cannot be published as live output.

## Entity: ProviderRun
- **Purpose**: Audit one scheduled or ad-hoc provider-backed pipeline execution.
- **Fields**:
  - `id` (UUID, PK)
  - `run_type` (enum: `SIGNAL` | `NEWS_DAILY` | `NEWS_SPIKE`)
  - `provider_name` (text, required)
  - `asset_symbol` (text, nullable for news-only runs)
  - `status` (enum: `STARTED` | `READY` | `PARTIAL` | `FAILED` | `SKIPPED`)
  - `started_at` (timestamptz, required)
  - `completed_at` (timestamptz, nullable)
  - `items_ingested` (int, default 0)
  - `masked_error_type` (text, nullable)
  - `metadata` (JSON, nullable; no secrets)
- **Validation rules**:
  - `metadata` must not contain provider tokens, API keys, signed URLs, prompt text, or completion text.
  - Failed provider runs can feed unavailable/partial states but cannot create live records with fabricated content.

## Entity: TradingSignal
- **Purpose**: Persist a BUY/SELL recommendation for a specific asset and timestamp.
- **Fields**:
  - `id` (UUID, PK)
  - `user_id` (UUID, nullable for global signal feeds, indexed)
  - `asset_symbol` (text, required, indexed)
  - `timeframe` (text, required)
  - `direction` (enum: `BUY` | `SELL`, required)
  - `confidence_score` (decimal, required, range 0..1)
  - `kronos_variant` (text, default `Kronos-Tokenizer-base`)
  - `source_provider` (text, required for live recommendations)
  - `source_timestamp` (timestamptz, required for live recommendations)
  - `ingested_at` (timestamptz, required for live recommendations)
  - `source_mode` (SourceMode, required)
  - `provider_run_id` (UUID, FK -> ProviderRun, nullable for tests)
  - `forecasted_at` (timestamptz, required)
  - `expires_at` (timestamptz, nullable)
  - `status` (enum: `ACTIVE` | `STALE` | `RETRACTED`, required)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Confidence must be finite and between 0 and 1.
  - Signals with `source_mode` other than `LIVE_PROVIDER` cannot be published as live Dashboard recommendations in normal runtime mode.
  - `source_timestamp` must not be stale beyond the configured market-data freshness window.
  - Retracted signals cannot transition back to active.

## Entity: SHAPFeatureSet
- **Purpose**: Store top-N model/explainer contributors for one signal.
- **Fields**:
  - `id` (UUID, PK)
  - `signal_id` (UUID, FK -> TradingSignal, indexed)
  - `feature_name` (text, required)
  - `feature_value` (text, nullable)
  - `shap_value` (decimal, required)
  - `importance_rank` (int, required, 1..N)
  - `created_at` (timestamptz)
- **Validation rules**:
  - Unique constraint: (`signal_id`, `importance_rank`).
  - Rank starts at 1 and has no gaps per signal.

## Entity: SignalExplanation
- **Purpose**: Persist final Vietnamese explanation rendered from SHAP data.
- **Fields**:
  - `id` (UUID, PK)
  - `signal_id` (UUID, FK -> TradingSignal, unique)
  - `language` (text, default `vi`)
  - `summary_text` (text, required)
  - `llm_provider` (text, nullable)
  - `llm_model` (text, nullable)
  - `generation_latency_ms` (int, nullable)
  - `fallback_used` (boolean, default false)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Exactly one active explanation per signal in this phase.
  - Prompt text, completion text beyond the user-facing summary, and provider credentials are never persisted.

## Entity: NewsItem
- **Purpose**: Normalized raw crawled item across supported real sources.
- **Fields**:
  - `id` (UUID, PK)
  - `source` (enum: `vietstock` | `reuters` | `twitter_x` | `reddit`)
  - `source_provider` (text, required)
  - `source_mode` (SourceMode, required)
  - `source_item_id` (text, nullable)
  - `canonical_url` (text, nullable)
  - `headline` (text, required)
  - `body_text` (text, required)
  - `published_at` (timestamptz, nullable)
  - `crawled_at` (timestamptz, required)
  - `provider_run_id` (UUID, FK -> ProviderRun, nullable for tests)
  - `fact_score` (decimal, required, range 0..1)
  - `sentiment_score` (decimal, required, range -1..1)
  - `importance_score` (decimal, required)
  - `cluster_id` (UUID, nullable, indexed)
  - `language` (text, default `vi`)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Score bounds enforced by check constraints.
  - Items with `source_mode` other than `LIVE_PROVIDER` cannot be included in normal runtime Dashboard summaries.
  - Live items require either `canonical_url` or `source_item_id`.

## Entity: NewsCluster
- **Purpose**: Deduplicated semantic cluster representing one event.
- **Fields**:
  - `id` (UUID, PK)
  - `cluster_key` (text, unique)
  - `representative_news_item_id` (UUID, FK -> NewsItem)
  - `member_count` (int, required)
  - `cluster_importance_score` (decimal, required)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Normal runtime clusters must contain only `LIVE_PROVIDER` items.

## Entity: NewsSummary
- **Purpose**: Dashboard-facing summary batch (daily or ad-hoc spike event).
- **Fields**:
  - `id` (UUID, PK)
  - `summary_type` (enum: `DAILY` | `SPIKE`)
  - `summary_date` (date, nullable for spike)
  - `spike_event_id` (text, nullable)
  - `provider_run_id` (UUID, FK -> ProviderRun, nullable)
  - `generated_at` (timestamptz, required)
  - `item_count` (int, required, 1..5)
  - `status` (enum: `READY` | `PARTIAL` | `FAILED`)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - `READY` requires 3-5 live items.
  - `PARTIAL` may publish 1-2 live items with a limited-data state.
  - `FAILED` is not displayed as a summary; the API returns an unavailable state.

## Entity: NewsSummaryItem
- **Purpose**: Ordered items shown in one summary snapshot.
- **Fields**:
  - `id` (UUID, PK)
  - `summary_id` (UUID, FK -> NewsSummary, indexed)
  - `news_item_id` (UUID, FK -> NewsItem)
  - `display_rank` (int, required, 1..5)
  - `vietnamese_summary` (text, required)
  - `created_at` (timestamptz)
- **Validation rules**:
  - Unique constraint: (`summary_id`, `display_rank`).
  - Referenced `NewsItem` must be `LIVE_PROVIDER` for normal runtime summaries.

## Relationships
- ProviderRun 1 -> N TradingSignal
- ProviderRun 1 -> N NewsItem
- ProviderRun 1 -> N NewsSummary
- TradingSignal 1 -> N SHAPFeatureSet
- TradingSignal 1 -> 1 SignalExplanation
- NewsCluster 1 -> N NewsItem
- NewsSummary 1 -> N NewsSummaryItem
- NewsSummaryItem N -> 1 NewsItem

## State Transitions

### TradingSignal.status
- `ACTIVE` -> `STALE` when expiration or provider freshness threshold passes.
- `ACTIVE` -> `RETRACTED` when model invalidation or manual suppression occurs.
- `STALE` -> `RETRACTED` allowed.
- `RETRACTED` is terminal.

### ProviderRun.status
- `STARTED` -> `READY` when provider data is fetched and published.
- `STARTED` -> `PARTIAL` when at least one provider succeeds but some fail.
- `STARTED` -> `FAILED` when no usable provider data is available.
- `STARTED` -> `SKIPPED` when required credentials are absent in an opt-in integration test.

### NewsSummary.status
- `READY` when 3-5 valid live items are emitted.
- `PARTIAL` when fewer than 3 valid live items are available after filtering.
- `FAILED` when crawl/LLM processing fails before summary generation.

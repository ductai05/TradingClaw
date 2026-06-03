# Data Model: AI Trading Signals & Market Noise Filtering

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
  - `forecasted_at` (timestamptz, required)
  - `expires_at` (timestamptz, nullable)
  - `status` (enum: `ACTIVE` | `STALE` | `RETRACTED`, required)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Confidence must be finite and between 0 and 1.
  - Retracted signals cannot transition back to active.

## Entity: SHAPFeatureSet
- **Purpose**: Store top-N SHAP contributors for one signal.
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
  - `llm_model` (text, nullable)
  - `generation_latency_ms` (int, nullable)
  - `fallback_used` (boolean, default false)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Exactly one active explanation per signal in this phase.

## Entity: NewsItem
- **Purpose**: Normalized raw crawled item across supported sources.
- **Fields**:
  - `id` (UUID, PK)
  - `source` (enum: `vietstock` | `reuters` | `twitter_x` | `reddit`)
  - `source_item_id` (text, nullable)
  - `canonical_url` (text, nullable)
  - `headline` (text, required)
  - `body_text` (text, required)
  - `published_at` (timestamptz, nullable)
  - `crawled_at` (timestamptz, required)
  - `fact_score` (decimal, required, range 0..1)
  - `sentiment_score` (decimal, required, range -1..1)
  - `importance_score` (decimal, required)
  - `cluster_id` (UUID, nullable, indexed)
  - `language` (text, default `vi`)
  - `created_at`, `updated_at` (timestamptz)
- **Validation rules**:
  - Score bounds enforced by check constraints.

## Entity: NewsCluster
- **Purpose**: Deduplicated semantic cluster representing one event.
- **Fields**:
  - `id` (UUID, PK)
  - `cluster_key` (text, unique)
  - `representative_news_item_id` (UUID, FK -> NewsItem)
  - `member_count` (int, required)
  - `cluster_importance_score` (decimal, required)
  - `created_at`, `updated_at` (timestamptz)

## Entity: NewsSummary
- **Purpose**: Dashboard-facing summary batch (daily or ad-hoc spike event).
- **Fields**:
  - `id` (UUID, PK)
  - `summary_type` (enum: `DAILY` | `SPIKE`)
  - `summary_date` (date, nullable for spike)
  - `spike_event_id` (text, nullable)
  - `generated_at` (timestamptz, required)
  - `item_count` (int, required, 1..5)
  - `status` (enum: `READY` | `PARTIAL` | `FAILED`)
  - `created_at`, `updated_at` (timestamptz)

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

## Relationships
- TradingSignal 1 -> N SHAPFeatureSet
- TradingSignal 1 -> 1 SignalExplanation
- NewsCluster 1 -> N NewsItem
- NewsSummary 1 -> N NewsSummaryItem
- NewsSummaryItem N -> 1 NewsItem

## State Transitions

### TradingSignal.status
- `ACTIVE` -> `STALE` when expiration threshold passes
- `ACTIVE` -> `RETRACTED` when model invalidation or manual suppression occurs
- `STALE` -> `RETRACTED` allowed
- `RETRACTED` is terminal

### NewsSummary.status
- `READY` when 3-5 valid items emitted
- `PARTIAL` when fewer than 3 items available after filtering
- `FAILED` when crawl/LLM processing fails before summary generation

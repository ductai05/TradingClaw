# Research: AI Trading Signals & Market Noise Filtering

## Decision 1: Forecasting model integration strategy
- **Decision**: Integrate Kronos through a backend adapter (`kronos_client.py`) and pin inference to `Kronos-Tokenizer-base`.
- **Rationale**: Keeps model loading/runtime details isolated from API/service layers and supports future model upgrades without changing route contracts.
- **Alternatives considered**:
  - Embed Kronos inference directly in route handlers (rejected: poor testability and lifecycle control).
  - Keep LSTM/Kronos dual-path fallback (rejected: spec explicitly removes LSTM from scope).

## Decision 2: SHAP + LLM explanation contract
- **Decision**: Persist top-N SHAP factors and final Vietnamese explanation text per signal snapshot.
- **Rationale**: Deterministic replay, UI consistency, and faster explanation rendering for repeated reads.
- **Alternatives considered**:
  - Compute explanation on every button click (rejected: latency and cost volatility).
  - Persist only raw SHAP values and compute language on-demand (rejected: less stable user experience).

## Decision 3: Signal serving API shape
- **Decision**: Expose read-focused endpoints for latest signal list and per-signal explanation; keep signal generation on backend scheduler/service pipeline.
- **Rationale**: Prevents user-triggered expensive model runs and keeps runtime predictable.
- **Alternatives considered**:
  - Public endpoint to trigger forecasting manually (rejected: abuse risk and unstable latency).
  - Push model outputs only via WebSocket (rejected: dashboard needs reliable REST hydration path).

## Decision 4: News ingestion and dedup pipeline
- **Decision**: Run a two-path pipeline: daily cron at 06:00 and event-driven ad-hoc spike trigger, both writing to a shared normalized news store then summary tables.
- **Rationale**: Matches spec requirements for deterministic daily briefing plus urgent updates.
- **Alternatives considered**:
  - Daily-only crawl (rejected: does not satisfy spike-trigger requirement).
  - Spike-only event ingestion (rejected: misses baseline daily digest requirement).

## Decision 5: Deduplication method
- **Decision**: Use semantic clustering on normalized headline + body embeddings with deterministic cluster representative selection.
- **Rationale**: Better duplicate collapse across multilingual/multi-source variants than exact hash matching.
- **Alternatives considered**:
  - URL-based dedup only (rejected: same story appears on distinct URLs).
  - Exact text similarity thresholds only (rejected: fragile for paraphrased wire copies).

## Decision 6: News scoring composition
- **Decision**: Compute separate `fact_score` and `sentiment_score`, then derive `importance_score` for top 3-5 selection.
- **Rationale**: Preserves explainability and aligns with spec language and dashboard needs.
- **Alternatives considered**:
  - Single monolithic relevance score (rejected: less transparent and harder to tune).

## Decision 7: Frontend integration pattern
- **Decision**: Implement dashboard data access through feature APIs that call the shared `api-client`.
- **Rationale**: Satisfies constitution rules and existing frontend architecture.
- **Alternatives considered**:
  - Direct `fetch` calls inside components (rejected: violates shared client rule).

## Decision 8: Order placement safety boundary
- **Decision**: Signal panel order action reuses existing sandbox-only flow and must assert `LIVE_TRADING_ENABLED=false` behavior in service tests.
- **Rationale**: Keeps feature safe and compliant with constitutional trading rules.
- **Alternatives considered**:
  - Add new direct order execution service for signals (rejected: unnecessary risk and duplicate logic).

## Decision 9: Observability and failure policy
- **Decision**: Add structured logs/metrics for forecast latency, explanation latency, crawl success rate, dedup ratio, and summary publication timestamps without logging sensitive tokens.
- **Rationale**: Required to verify SC metrics and debug pipeline quality.
- **Alternatives considered**:
  - Minimal log-only approach (rejected: insufficient for SC validation and ops monitoring).

## Decision 10: Database migration strategy
- **Decision**: Add one dedicated migration under `src/db` for signal/news persistence tables and indexes.
- **Rationale**: Keeps schema evolution coherent and auditable.
- **Alternatives considered**:
  - Store all pipeline artifacts in memory (rejected: not durable enough for dashboard and historical analysis).

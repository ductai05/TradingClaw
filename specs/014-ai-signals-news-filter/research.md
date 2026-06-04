# Research: AI Trading Signals & Market Noise Filtering

## Decision 1: Required Implementation Competencies
- **Decision**: Treat implementation as a cross-functional feature requiring ML runtime, market-data ingestion, provider API integration, XAI/SHAP, LLM summarization, Supabase persistence, FastAPI contracts, frontend Dashboard UX, security, and provider-contract testing competencies.
- **Rationale**: The feature no longer accepts mock/demo runtime data. Real provider data introduces dependency, freshness, source attribution, rate-limit, licensing, and observability requirements that must be handled before coding.
- **Alternatives considered**:
  - Implement only backend service changes first (rejected: would miss frontend stale/unavailable states and validation).
  - Keep existing in-memory/demo pipeline while adding provider adapters later (rejected: violates the updated spec).

## Decision 2: Local Kronos Runtime
- **Decision**: Run Kronos locally through `src/apps/external/kronos_client.py`, loading `NeoQuasar/Kronos-Tokenizer-base` with `NeoQuasar/Kronos-small` first. Keep `Kronos-base` as a later performance/accuracy option after the small model path is stable.
- **Rationale**: Upstream Kronos documents `KronosPredictor`, `KronosTokenizer.from_pretrained("NeoQuasar/Kronos-Tokenizer-base")`, `Kronos.from_pretrained("NeoQuasar/Kronos-small")`, and a 512-token context for `Kronos-small`/`Kronos-base`. The small model reduces local CPU/GPU burden while preserving the required tokenizer family.
- **Alternatives considered**:
  - Call an external hosted Kronos service (rejected for v1: no existing trusted service contract and harder local demo validation).
  - Use `Kronos-base` immediately (rejected for v1: higher local resource requirement).
  - Keep the current placeholder adapter (rejected: it cannot produce real signals).

## Decision 3: Kronos Local Machine Setup
- **Decision**: Add quickstart instructions for a local optional ML environment: clone or install the Kronos repository, install its requirements, download Hugging Face model/tokenizer assets, run an adapter smoke test with real OHLCV, and expose env vars for repo/model/device.
- **Rationale**: TradingClaw backend targets Python 3.12+, while upstream Kronos requires Python 3.10+ and its own dependency set. An isolated environment or container avoids dependency conflicts while implementation verifies compatibility.
- **Alternatives considered**:
  - Vendor all Kronos source directly into `src/apps` (rejected: increases maintenance and blurs adapter boundary).
  - Assume the main backend venv can always install Kronos dependencies (rejected: unresolved dependency compatibility risk).

## Decision 4: Real Market-Data API for AI Input
- **Decision**: Use read-only Binance Spot public REST kline/candlestick data for Kronos input, separate from Binance Testnet/sandbox order execution. The adapter must map klines to `open`, `high`, `low`, `close`, `volume`, optional `amount`, and source metadata.
- **Rationale**: The official Binance Spot API documents `GET /api/v3/klines` with symbol, interval, start/end time, timezone, and limit parameters. This is a real read-only market-data source and does not require live trading credentials.
- **Alternatives considered**:
  - Use Binance Testnet candles for AI input (rejected: safe for sandbox demos but not reliable as real market input).
  - Use WebSocket only for Kronos input (rejected: REST hydration is simpler and deterministic for scheduled inference).
  - Use exchange account credentials for market data (rejected: unnecessary secret exposure).

## Decision 5: News Provider APIs
- **Decision**: Implement source adapters for Vietstock RSS, licensed Reuters/LSEG or Reuters Connect access, X API v2 recent search, and Reddit OAuth/listing/search. Missing credentials or license entitlements mark that provider unavailable; they do not trigger mock fallback.
- **Rationale**: Vietstock publishes RSS feeds; Reuters content should be accessed through official/licensed API products; X documents recent search at `/2/tweets/search/recent`; Reddit official API uses listing-style pagination and OAuth-compatible access. These sources satisfy the spec while preserving attribution and provider-state visibility.
- **Alternatives considered**:
  - Scrape Reuters web pages (rejected: licensing and reliability risk).
  - Use unofficial social/news scraping packages (rejected: weak compliance and source guarantees).
  - Replace unavailable providers with generated summaries (rejected: violates no fabricated content rule).

## Decision 6: Source Metadata and Source Mode Guards
- **Decision**: Add source metadata and `source_mode` to signal and news entities. Normal runtime publication accepts only `LIVE_PROVIDER`; unit fixtures use `TEST_FIXTURE`; manually seeded or demo data uses `DEMO_SEED` and is excluded from live Dashboard responses.
- **Rationale**: The updated spec requires proof that live records came from real provider data and prohibits mock/demo content masquerading as live output.
- **Alternatives considered**:
  - Infer live/demo state from environment only (rejected: persisted records need their own provenance).
  - Use provider name alone (rejected: fixture data can also claim a provider name unless source mode is explicit).

## Decision 7: Persistence and Repository Boundary
- **Decision**: Move signal/news publication out of in-memory-only stores into Supabase-backed repositories while preserving in-memory fakes for offline tests.
- **Rationale**: Real provider data, source metadata, and Dashboard publication need durable state, latest-record queries, and auditability.
- **Alternatives considered**:
  - Keep process memory for v1 (rejected: restart loses live provider validation and Dashboard history).
  - Store only final summaries (rejected: cannot audit source items, deduplication, or source-mode guards).

## Decision 8: SHAP/XAI Strategy
- **Decision**: Use a stable feature vector derived from OHLCV, technical indicators, and news sentiment inputs, then compute top contributing factors with model-agnostic perturbation/SHAP where direct Kronos internals are not practical. Persist only top factors and beginner-safe explanations.
- **Rationale**: Kronos is a transformer over K-line sequences; direct SHAP over full token sequences may be expensive and difficult to explain. A curated feature vector provides understandable factors and deterministic tests.
- **Alternatives considered**:
  - Display raw model/token attribution (rejected: not beginner-friendly).
  - Omit SHAP when local Kronos runs (rejected: violates explanation requirement).

## Decision 9: LLM Explanation and Summary Provider
- **Decision**: Use backend-only configured LLM adapters controlled by `LLM_DEFAULT_PROVIDER` and provider API keys. The frontend must not call LLM providers directly for this feature.
- **Rationale**: Backend adapters can enforce prompt sanitization, token/cost logging, timeouts, fallback copy, and secret hygiene. Browser-exposed LLM keys would violate frontend secret rules.
- **Alternatives considered**:
  - Use `VITE_GEMINI_API_KEY` in the browser (rejected: browser-exposed secret risk).
  - Generate explanations only with templates (rejected as primary path: spec calls for LLM summaries, though deterministic fallback remains required).

## Decision 10: Scheduler and Provider Run Observability
- **Decision**: Track each scheduled/ad-hoc provider run with run type, provider statuses, item counts, started/completed timestamps, and masked error classes.
- **Rationale**: Success criteria require daily availability by 6:30 AM, spike summaries within 5 minutes, and no fabricated fallback when providers fail.
- **Alternatives considered**:
  - Log-only provider status (rejected: not queryable for demo/acceptance validation).
  - Route-level provider checks only (rejected: scheduled jobs need persistent run history).

## Decision 11: Testing and Acceptance Validation
- **Decision**: Keep default unit tests offline with fakes, add opt-in provider-contract tests, and require the quickstart real-provider demo for acceptance. Skipped provider tests do not count as acceptance validation.
- **Rationale**: The constitution requires isolated unit tests, while the updated spec requires proof that real providers can populate live flows.
- **Alternatives considered**:
  - Make provider tests part of default CI (rejected: credentials/rate limits would make routine CI brittle).
  - Validate only with mocks (rejected: violates SC-011).

## Decision 12: Legal and Licensing Boundary
- **Decision**: Treat Reuters/LSEG and X/Reddit access as credentialed/licensed provider integrations. Implementation must respect provider terms, rate limits, and content usage restrictions, and must preserve canonical attribution.
- **Rationale**: News and social providers have access controls and usage policies. The app should fail closed when entitlements are absent.
- **Alternatives considered**:
  - Unauthenticated scraping to bypass credentials (rejected: reliability, legal, and security risk).

## Primary Sources Used

- Kronos GitHub README: https://github.com/shiyu-coder/Kronos
- Binance Spot API docs: https://github.com/binance/binance-spot-api-docs/blob/master/rest-api.md
- X API recent search docs: https://docs.x.com/x-api/posts/search-recent-posts
- Reddit API docs: https://www.reddit.com/dev/api/
- Vietstock RSS: https://en.vietstock.vn/rss
- LSEG News API for Wealth: https://developers.lseg.com/en/api-catalog/refinitiv-data-platform/news-API

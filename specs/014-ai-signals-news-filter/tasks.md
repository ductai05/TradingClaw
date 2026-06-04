---
description: "Task list for AI Trading Signals & Market Noise Filtering real-provider implementation"
---

# Tasks: AI Trading Signals & Market Noise Filtering

**Input**: Design documents from `/specs/014-ai-signals-news-filter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/signals-news.openapi.yaml, quickstart.md

**Tests**: Tests are REQUIRED for this backend-heavy, full-stack feature. Include offline unit tests, route/OpenAPI tests, security tests, frontend loading/error-state tests, and opt-in provider-contract tests. Skipped provider-contract tests do not satisfy real-provider acceptance validation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish configuration, dependency, and file scaffolding for real-provider implementation.

- [ ] T001 Update AI signals/news environment settings and defaults in `src/apps/core/config.py`
- [ ] T002 [P] Add real-provider and local Kronos placeholders with no real secrets in `.env.example`
- [ ] T003 [P] Update backend environment documentation for real-provider keys in `docs/backend/deployment/environment-variables.md`
- [ ] T004 [P] Add optional Kronos runtime dependency guidance to `requirements.txt`
- [ ] T005 [P] Create market-data adapter package scaffold in `src/apps/external/market_data_sources/__init__.py`
- [ ] T006 [P] Create repository package exports for signal/news persistence in `src/apps/repositories/__init__.py`
- [ ] T007 [P] Add source-mode and provider-state API constants in `src/web/src/lib/api-contracts.ts`
- [ ] T008 Confirm `AI_DEMO_DATA_ENABLED` defaults to disabled for normal runtime in `src/apps/core/config.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core persistence, schemas, provider-state handling, and source-mode guards required before any user story can safely publish real data.

**CRITICAL**: No user story work can begin until this phase is complete.

### Tests for Foundational Behavior

- [ ] T009 [P] Add migration tests for provider runs and source-mode columns in `src/apps/tests/db/test_signals_news_migration.py`
- [ ] T010 [P] Add schema validation tests for `SourceMode`, source metadata, and provider-state errors in `src/apps/tests/schemas/test_signals_news_source_metadata.py`
- [ ] T011 [P] Add repository fake tests for signal/news source-mode filtering in `src/apps/tests/repositories/test_signal_news_repositories.py`
- [ ] T012 [P] Add security regression tests for provider secret masking and no demo publication in `src/apps/tests/security/test_signal_news_secret_hygiene.py`

### Foundational Implementation

- [ ] T013 Extend `src/db/005_signals_news_pipeline.sql` with `provider_runs`, source metadata columns, `source_mode` constraints, and provider-run foreign keys
- [ ] T014 Add `SourceMode`, provider metadata, and provider error models to `src/apps/schemas/signals.py`
- [ ] T015 Add `SourceMode`, provider metadata, and source attribution fields to `src/apps/schemas/news.py`
- [ ] T016 Add provider run schemas in `src/apps/schemas/provider_runs.py`
- [ ] T017 Implement provider run persistence in `src/apps/repositories/provider_run_repository.py`
- [ ] T018 Implement durable signal persistence and live-source filtering in `src/apps/repositories/signal_repository.py`
- [ ] T019 Implement durable news persistence and live-source filtering in `src/apps/repositories/news_repository.py`
- [ ] T020 Add source-mode guard helpers in `src/apps/services/source_mode_guard.py`
- [ ] T021 Remove development AI demo seeding from normal startup in `src/apps/main.py`
- [ ] T022 Wire repositories, provider-run service, and source-mode guards into application state in `src/apps/main.py`
- [ ] T023 Update OpenAPI contract models to match runtime schemas in `specs/014-ai-signals-news-filter/contracts/signals-news.openapi.yaml`

**Checkpoint**: Source-mode guards, provider run tracking, persistence, and schema validation exist. Unit tests can prove demo/fixture records cannot be published as live data.

---

## Phase 3: User Story 1 - View AI-Generated BUY/SELL Signals (Priority: P1) MVP

**Goal**: Generate and display BUY/SELL signals from real provider-sourced market data using local Kronos inference.

**Independent Test**: Run offline unit tests with controlled fixtures, then run the real-provider signal pipeline for `BTCUSDT` and verify `GET /api/v1/signals` returns live source metadata without mock/demo records.

### Tests for User Story 1

- [ ] T024 [P] [US1] Add Binance Spot public OHLCV adapter tests in `src/apps/tests/external/test_binance_spot_public_adapter.py`
- [ ] T025 [P] [US1] Add Kronos local runtime smoke tests with injectable fake model in `src/apps/tests/external/test_kronos_client.py`
- [ ] T026 [P] [US1] Add forecast-to-signal source metadata tests in `src/apps/tests/services/test_kronos_signal_service.py`
- [ ] T027 [P] [US1] Add stale/unavailable provider route tests for `GET /signals` in `src/apps/tests/api/test_signal_routes.py`
- [ ] T028 [P] [US1] Add opt-in real-provider signal contract test in `src/apps/tests/integration/test_signal_provider_contract.py`
- [ ] T029 [P] [US1] Add Dashboard signal marker source-state tests in `src/web/src/features/dashboard/components/dashboard-chart-card.test.tsx`

### Implementation for User Story 1

- [ ] T030 [P] [US1] Implement read-only Binance Spot public OHLCV adapter in `src/apps/external/market_data_sources/binance_spot_public.py`
- [ ] T031 [US1] Implement local Kronos tokenizer/model loading and OHLCV prediction in `src/apps/external/kronos_client.py`
- [ ] T032 [US1] Add Kronos CLI arguments for `--asset`, `--timeframe`, and `--once` in `src/apps/services/kronos_signal_service.py`
- [ ] T033 [US1] Implement real-provider signal generation, confidence thresholds, freshness checks, and source-mode guards in `src/apps/services/kronos_signal_service.py`
- [ ] T034 [US1] Persist live signal snapshots and SHAP factor placeholders through `src/apps/repositories/signal_repository.py`
- [ ] T035 [US1] Update `GET /api/v1/signals` response/error behavior in `src/apps/api/routes/signals.py`
- [ ] T036 [US1] Update frontend signal API types and shared-client wrapper in `src/web/src/features/dashboard/signals-api.ts`
- [ ] T037 [US1] Render live source attribution, stale-data, unavailable-provider, loading, empty, and retry states in `src/web/src/features/dashboard/components/dashboard-chart-card.tsx`
- [ ] T038 [US1] Remove any normal-runtime dependence on AI demo signal data in `src/apps/main.py`

**Checkpoint**: User Story 1 is fully functional, independently testable, and can show only live-provider BUY/SELL signals on the Dashboard.

---

## Phase 4: User Story 2 - Understand Signal Reasoning ("Why?" Button) (Priority: P1)

**Goal**: Provide Vietnamese explanations for live-provider signals using persisted top factors and backend-only LLM summarization.

**Independent Test**: From a live or fixture-backed signal, verify top factors are persisted, the explanation endpoint returns plain Vietnamese text within the target behavior, and fallback copy appears when SHAP or LLM generation fails.

### Tests for User Story 2

- [ ] T039 [P] [US2] Add top-factor extraction and fallback tests in `src/apps/tests/services/test_signal_explainer_service.py`
- [ ] T040 [P] [US2] Add backend LLM adapter timeout and no-prompt-persistence tests in `src/apps/tests/services/test_llm_explanation_adapter.py`
- [ ] T041 [P] [US2] Add route/OpenAPI tests for `GET /signals/{signal_id}/explanation` in `src/apps/tests/api/test_signal_routes.py`
- [ ] T042 [P] [US2] Add frontend explanation panel success/loading/fallback tests in `src/web/src/features/dashboard/components/signal-explanation-panel.test.tsx`

### Implementation for User Story 2

- [ ] T043 [P] [US2] Implement feature-vector and model-agnostic top-factor extraction in `src/apps/services/signal_factor_service.py`
- [ ] T044 [US2] Implement backend-only LLM explanation adapter with timeout and masked logging in `src/apps/services/llm_explanation_service.py`
- [ ] T045 [US2] Persist signal explanations with provider/model metadata and fallback flags in `src/apps/services/signal_explainer_service.py`
- [ ] T046 [US2] Update explanation response models in `src/apps/schemas/signals.py`
- [ ] T047 [US2] Update `GET /signals/{signal_id}/explanation` endpoint behavior in `src/apps/api/routes/signals.py`
- [ ] T048 [US2] Update frontend explanation API wrapper in `src/web/src/features/dashboard/signals-api.ts`
- [ ] T049 [US2] Render beginner-safe Vietnamese explanation and fallback states in `src/web/src/features/dashboard/components/signal-explanation-panel.tsx`
- [ ] T050 [US2] Wire the "Why?" action to live signal cards in `src/web/src/features/dashboard/components/ai-forecast-card.tsx`

**Checkpoint**: User Story 2 is independently testable from a signal ID and does not expose raw SHAP internals, prompts, completions, or provider keys.

---

## Phase 5: User Story 3 - Confirm Order Placement from Signal (Priority: P2)

**Goal**: Allow a trader to preview a sandbox/paper-trade order from a signal while preserving the live-trading safety boundary.

**Independent Test**: Confirming an order preview from a signal returns sandbox mode and warning text, rejects stale/non-live signals as appropriate, and never calls a live exchange path when `LIVE_TRADING_ENABLED=false`.

### Tests for User Story 3

- [ ] T051 [P] [US3] Add sandbox-only service tests for live and stale signal inputs in `src/apps/tests/services/test_signal_order_service.py`
- [ ] T052 [P] [US3] Add route/OpenAPI tests for `POST /signals/{signal_id}/order-preview` in `src/apps/tests/api/test_signal_routes.py`
- [ ] T053 [P] [US3] Add frontend order dialog confirm/retry/sandbox-warning tests in `src/web/src/features/dashboard/components/signal-order-dialog.test.tsx`

### Implementation for User Story 3

- [ ] T054 [US3] Enforce sandbox-only order preview and stale-signal rejection in `src/apps/services/signal_order_service.py`
- [ ] T055 [US3] Update order preview response and error models in `src/apps/schemas/signals.py`
- [ ] T056 [US3] Update `POST /signals/{signal_id}/order-preview` route behavior in `src/apps/api/routes/signals.py`
- [ ] T057 [US3] Update frontend order preview API wrapper in `src/web/src/features/dashboard/signals-api.ts`
- [ ] T058 [US3] Render confirmation, retry, stale-signal, and sandbox warning states in `src/web/src/features/dashboard/components/signal-order-dialog.tsx`
- [ ] T059 [US3] Connect signal order dialog controls in `src/web/src/features/dashboard/components/ai-forecast-card.tsx`

**Checkpoint**: User Story 3 works through the signal panel and remains sandbox-only under all tested configurations.

---

## Phase 6: User Story 4 - View Daily Market News Summary (Priority: P2)

**Goal**: Fetch real news/social provider items, deduplicate and score them, then show a Dashboard morning briefing with source attribution.

**Independent Test**: Run offline adapter/service tests with fixtures, then run a real-provider news validation that populates at least one daily or partial summary with live source metadata and no mock/demo items.

### Tests for User Story 4

- [ ] T060 [P] [US4] Add Vietstock RSS adapter tests in `src/apps/tests/external/test_vietstock_rss_adapter.py`
- [ ] T061 [P] [US4] Add Reuters/LSEG unavailable and normalization tests in `src/apps/tests/external/test_reuters_lseg_adapter.py`
- [ ] T062 [P] [US4] Add X recent-search adapter tests in `src/apps/tests/external/test_x_recent_search_adapter.py`
- [ ] T063 [P] [US4] Add Reddit OAuth/listing adapter tests in `src/apps/tests/external/test_reddit_oauth_adapter.py`
- [ ] T064 [P] [US4] Add crawler partial-source failure and source-mode tests in `src/apps/tests/services/test_news_crawler_service.py`
- [ ] T065 [P] [US4] Add deduplication and live-only cluster tests in `src/apps/tests/services/test_news_dedup_service.py`
- [ ] T066 [P] [US4] Add summary ranking, partial status, and no-demo-publication tests in `src/apps/tests/services/test_news_summary_service.py`
- [ ] T067 [P] [US4] Add route/OpenAPI tests for `GET /news/summaries/latest` in `src/apps/tests/api/test_news_routes.py`
- [ ] T068 [P] [US4] Add opt-in real-provider news contract test in `src/apps/tests/integration/test_news_provider_contract.py`
- [ ] T069 [P] [US4] Add frontend briefing source attribution and partial/unavailable tests in `src/web/src/features/dashboard/components/morning-briefing-card.test.tsx`

### Implementation for User Story 4

- [ ] T070 [P] [US4] Implement Vietstock RSS adapter in `src/apps/external/news_sources/vietstock_rss.py`
- [ ] T071 [P] [US4] Implement Reuters/LSEG licensed adapter with unavailable-state handling in `src/apps/external/news_sources/reuters_lseg.py`
- [ ] T072 [P] [US4] Implement X API v2 recent-search adapter with rate-limit handling in `src/apps/external/news_sources/x_recent_search.py`
- [ ] T073 [P] [US4] Implement Reddit OAuth/listing adapter with user-agent and pagination support in `src/apps/external/news_sources/reddit_oauth.py`
- [ ] T074 [US4] Wire configured news adapters into application state in `src/apps/main.py`
- [ ] T075 [US4] Implement provider-run tracking and partial-source handling in `src/apps/services/news_crawler_service.py`
- [ ] T076 [US4] Implement live-only semantic clustering and representative selection in `src/apps/services/news_dedup_service.py`
- [ ] T077 [US4] Implement fact score, sentiment score, importance ranking, and summary persistence in `src/apps/services/news_summary_service.py`
- [ ] T078 [US4] Implement daily and spike scheduler wiring with provider-run status in `src/apps/services/news_scheduler_service.py`
- [ ] T079 [US4] Update latest summary response/error behavior in `src/apps/api/routes/news.py`
- [ ] T080 [US4] Update frontend news API wrapper through shared client in `src/web/src/features/dashboard/news-summary-api.ts`
- [ ] T081 [US4] Render source attribution, fact score, sentiment, partial, unavailable, loading, and retry states in `src/web/src/features/dashboard/components/morning-briefing-card.tsx`

**Checkpoint**: User Story 4 can publish and display daily/spike summaries from live provider items only.

---

## Phase 7: Documentation, Demo, and Safety Verification

**Purpose**: Complete docs, demos, audits, and validation required by the constitution.

- [ ] T082 [P] Update backend endpoint documentation for source metadata and provider errors in `docs/backend/api/endpoints.md`
- [ ] T083 [P] Update backend architecture notes for real-provider pipelines and persistence in `docs/backend/architecture/overview.md`
- [ ] T084 [P] Update backend testing strategy for provider-contract tests and acceptance rules in `docs/backend/testing/testing-strategy.md`
- [ ] T085 [P] Update real-provider demo walkthrough in `docs/backend/testing/demo-guide.md`
- [ ] T086 [P] Update feature quickstart validation commands in `specs/014-ai-signals-news-filter/quickstart.md`
- [ ] T087 [P] Audit forbidden backend paths and database paths in `src/apps` and `src/db`
- [ ] T088 [P] Audit raw provider secrets and browser-exposed secrets in `.env.example`, `docs/backend`, `src/apps`, and `src/web/src`
- [ ] T089 [P] Audit frontend shared API client usage and no production token logging in `src/web/src`
- [ ] T090 [P] Audit `LIVE_TRADING_ENABLED=false` and sandbox-only order behavior in `src/apps/core/config.py` and `src/apps/services/signal_order_service.py`
- [ ] T091 Run backend unit, route, migration, and security tests from `specs/014-ai-signals-news-filter/quickstart.md`
- [ ] T092 Run frontend tests and production build from `specs/014-ai-signals-news-filter/quickstart.md`
- [ ] T093 Run opt-in real-provider signal/news validation from `specs/014-ai-signals-news-filter/quickstart.md`
- [ ] T094 Verify generated FastAPI OpenAPI schema includes Spec 014 source metadata and provider error responses in `src/apps/main.py`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational completion and is the MVP.
- **User Story 2 (Phase 4)**: Depends on US1 signal generation/persistence.
- **User Story 3 (Phase 5)**: Depends on US1 signal retrieval and can run after US1.
- **User Story 4 (Phase 6)**: Depends on Foundational completion and can run in parallel with US2/US3 after shared schemas/repositories are stable.
- **Documentation, Demo, and Safety Verification (Phase 7)**: Depends on all selected user stories.

### User Story Dependencies

- **US1 (P1)**: Required first for signal visibility and downstream signal IDs.
- **US2 (P1)**: Requires US1 signal snapshots and factor persistence.
- **US3 (P2)**: Requires US1 signal lookup and safety checks.
- **US4 (P2)**: Independent of signal stories after foundational provider-run/source-mode infrastructure.

### Within Each User Story

- Tests before or alongside implementation.
- Schemas and contracts before services.
- External adapters before service orchestration.
- Services before routes.
- Routes before frontend API wrappers.
- Frontend API wrappers before UI state rendering.
- OpenAPI and docs before story sign-off.

### Parallel Opportunities

- Setup tasks T002-T007 can run in parallel after T001.
- Foundational tests T009-T012 can run in parallel.
- US1 tests T024-T029 can run in parallel; T030 and T031 can proceed in parallel once schemas are ready.
- US2 tests T039-T042 can run in parallel; T043 can proceed while T044 is implemented.
- US3 tests T051-T053 can run in parallel.
- US4 adapter tests T060-T063 and adapter implementations T070-T073 can run in parallel because each source owns a separate file.
- Polish audits T087-T090 can run in parallel with docs T082-T086.

---

## Implementation Strategy

### MVP First (US1 Only)

1. Complete Setup and Foundational phases.
2. Implement US1 real Binance OHLCV to local Kronos signal generation.
3. Verify `GET /api/v1/signals` returns only `LIVE_PROVIDER` records with source metadata.
4. Verify Dashboard signal markers render live source attribution and unavailable/stale states.
5. Stop and validate MVP before explanation, order preview, or news summary expansion.

### Incremental Delivery

1. Deliver US1 real-provider signal visibility.
2. Add US2 explanations from persisted top factors and backend-only LLM summaries.
3. Add US3 sandbox-only order preview from live signal cards.
4. Add US4 real-provider news/social ingestion and Dashboard briefing.
5. Complete docs, demos, audits, OpenAPI checks, and real-provider acceptance validation.

### Acceptance Boundary

- Default unit tests can use fakes and fixtures.
- Normal runtime cannot publish `TEST_FIXTURE` or `DEMO_SEED` records as live signals/news.
- Provider-contract tests may be skipped when credentials are missing, but skipped tests do not satisfy acceptance.
- Final acceptance requires a real-provider validation run that produces at least one supported asset signal and one daily or partial news summary without exposing provider credentials.

---

## Task Summary

- Total tasks: 94
- Setup: 8 tasks
- Foundational: 15 tasks
- US1: 15 tasks
- US2: 12 tasks
- US3: 9 tasks
- US4: 22 tasks
- Polish and verification: 13 tasks

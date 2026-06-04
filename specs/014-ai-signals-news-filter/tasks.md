---

description: "Task list for AI Trading Signals & Market Noise Filtering"
---

# Tasks: AI Trading Signals & Market Noise Filtering

**Input**: Design documents from `/specs/014-ai-signals-news-filter/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/signals-news.openapi.yaml, quickstart.md

**Tests**: Tests are REQUIRED for this backend-heavy feature and include service, API/OpenAPI, and frontend loading/error-state coverage.

**Organization**: Tasks are grouped by user story for independent implementation and validation.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm constitution-safe scaffolding and runtime config before feature work.

- [X] T001 Confirm and document feature file targets in `specs/014-ai-signals-news-filter/plan.md`
- [X] T002 Add Kronos/news pipeline environment keys to `src/apps/core/config.py`
- [X] T003 [P] Add safe default examples for new env keys in `.env.example`
- [X] T004 [P] Verify `LIVE_TRADING_ENABLED=false` default remains enforced in `src/apps/core/config.py`
- [X] T005 [P] Add placeholder module exports for new schemas/services in `src/apps/schemas/__init__.py` and `src/apps/services/__init__.py`
- [X] T006 [P] Add feature API contract constant placeholders in `src/web/src/lib/api-contracts.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Create shared persistence, schema, routing, and scheduling primitives used by all stories.

**CRITICAL**: No user story work starts until this phase is complete.

- [X] T007 Create migration for signal/news entities and indexes in `src/db/005_signals_news_pipeline.sql`
- [X] T008 [P] Implement signal and explanation Pydantic models in `src/apps/schemas/signals.py`
- [X] T009 [P] Implement news summary and scoring Pydantic models in `src/apps/schemas/news.py`
- [X] T010 Add Kronos external adapter client skeleton in `src/apps/external/kronos_client.py`
- [X] T011 [P] Add source adapter interfaces for crawlers in `src/apps/external/news_sources/__init__.py`
- [X] T012 Implement signal-generation service skeleton in `src/apps/services/kronos_signal_service.py`
- [X] T013 Implement scheduler orchestration skeleton for daily/spike jobs in `src/apps/services/news_scheduler_service.py`
- [X] T014 Add FastAPI router skeletons for signals/news in `src/apps/api/routes/signals.py` and `src/apps/api/routes/news.py`
- [X] T015 Register new routers and scheduler startup wiring in `src/apps/main.py`

**Checkpoint**: Shared schema, DB, service, and route skeletons exist and can be imported.

---

## Phase 3: User Story 1 - View AI-Generated BUY/SELL Signals (Priority: P1) MVP

**Goal**: Show latest BUY/SELL markers from Kronos forecast output on Dashboard charts.

**Independent Test**: Mock forecasted signal data and verify `/signals` response + dashboard marker rendering for BUY/SELL/loading/error.

### Tests for User Story 1

- [X] T016 [P] [US1] Add unit tests for threshold/confidence signal generation in `src/apps/tests/services/test_kronos_signal_service.py`
- [X] T017 [P] [US1] Add route and OpenAPI tests for `GET /signals` in `src/apps/tests/api/test_signal_routes.py`
- [X] T018 [P] [US1] Add dashboard API and UI state tests for signal markers in `src/web/src/features/dashboard/dashboard-api.test.ts` and `src/web/src/features/dashboard/components/dashboard-chart-card.test.tsx`

### Implementation for User Story 1

- [X] T019 [P] [US1] Implement forecast-to-signal mapping and persistence in `src/apps/services/kronos_signal_service.py`
- [X] T020 [US1] Implement `GET /signals` endpoint contract in `src/apps/api/routes/signals.py`
- [X] T021 [US1] Implement dashboard signal fetch wrapper through shared client in `src/web/src/features/dashboard/signals-api.ts`
- [X] T022 [US1] Render BUY/SELL/loading/error states on chart card in `src/web/src/features/dashboard/components/dashboard-chart-card.tsx`

**Checkpoint**: Dashboard loads valid BUY/SELL signals within target UX states using the backend contract.

---

## Phase 4: User Story 2 - Understand Signal Reasoning ("Why?" Button) (Priority: P1)

**Goal**: Provide Vietnamese "Why?" explanations derived from stored SHAP top factors and LLM summarization.

**Independent Test**: Verify SHAP top-N persistence, explanation fallback behavior, and panel rendering latency/error states.

### Tests for User Story 2

- [X] T023 [P] [US2] Add SHAP extraction and explanation fallback tests in `src/apps/tests/services/test_signal_explainer_service.py`
- [X] T024 [P] [US2] Add route/OpenAPI tests for `GET /signals/{signal_id}/explanation` in `src/apps/tests/api/test_signal_routes.py`
- [X] T025 [P] [US2] Add explanation panel tests for loading/success/fallback copy in `src/web/src/features/dashboard/components/signal-explanation-panel.test.tsx`

### Implementation for User Story 2

- [X] T026 [P] [US2] Implement SHAP + LLM explanation persistence service in `src/apps/services/signal_explainer_service.py`
- [X] T027 [US2] Implement `GET /signals/{signal_id}/explanation` endpoint in `src/apps/api/routes/signals.py`
- [X] T028 [US2] Add explanation API client wrapper in `src/web/src/features/dashboard/signals-api.ts`
- [X] T029 [US2] Add "Why?" button and explanation panel UI in `src/web/src/features/dashboard/components/ai-forecast-card.tsx` and `src/web/src/features/dashboard/components/signal-explanation-panel.tsx`

**Checkpoint**: Users can open a robust Vietnamese explanation panel without exposing raw SHAP internals.

---

## Phase 5: User Story 3 - Confirm Order Placement from Signal (Priority: P2)

**Goal**: Allow signal-driven order preview/confirmation through sandbox-safe execution path.

**Independent Test**: Confirm dialog payload correctness and enforce sandbox-only behavior when `LIVE_TRADING_ENABLED=false`.

### Tests for User Story 3

- [X] T030 [P] [US3] Add sandbox enforcement and error-path tests for signal order preview in `src/apps/tests/services/test_signal_order_service.py`
- [X] T031 [P] [US3] Add route/OpenAPI tests for `POST /signals/{signal_id}/order-preview` in `src/apps/tests/api/test_signal_routes.py`
- [X] T032 [P] [US3] Add signal order dialog tests for confirm/retry states in `src/web/src/features/dashboard/components/signal-order-dialog.test.tsx`

### Implementation for User Story 3

- [X] T033 [P] [US3] Implement signal-to-sandbox order preview service using existing sandbox service in `src/apps/services/signal_order_service.py`
- [X] T034 [US3] Implement `POST /signals/{signal_id}/order-preview` endpoint in `src/apps/api/routes/signals.py`
- [X] T035 [US3] Implement order preview action and confirmation dialog in `src/web/src/features/dashboard/components/ai-forecast-card.tsx` and `src/web/src/features/dashboard/components/signal-order-dialog.tsx`

**Checkpoint**: Signal-driven order confirmation works end-to-end with strict sandbox-only safeguards.

---

## Phase 6: User Story 4 - View Daily Market News Summary (Priority: P2)

**Goal**: Surface deduplicated daily/spike dashboard briefings with sentiment and fact scores.

**Independent Test**: Validate crawl ingest, dedup clustering, scoring/ranking, and dashboard rendering of 1-5 curated items.

### Tests for User Story 4

- [X] T036 [P] [US4] Add crawler source adapter and partial-source failure tests in `src/apps/tests/services/test_news_crawler_service.py`
- [X] T037 [P] [US4] Add deduplication and ranking tests in `src/apps/tests/services/test_news_dedup_service.py` and `src/apps/tests/services/test_news_summary_service.py`
- [X] T038 [P] [US4] Add route/OpenAPI tests for `GET /news/summaries/latest` in `src/apps/tests/api/test_news_routes.py`
- [X] T039 [P] [US4] Add dashboard briefing tests for deduped items and sentiment/fact labels in `src/web/src/features/dashboard/components/morning-briefing-card.test.tsx`

### Implementation for User Story 4

- [X] T040 [P] [US4] Implement multi-source crawl orchestration in `src/apps/services/news_crawler_service.py`
- [X] T041 [P] [US4] Implement semantic dedup clustering and representative selection in `src/apps/services/news_dedup_service.py`
- [X] T042 [US4] Implement summary scoring/top-5 selection and spike handling in `src/apps/services/news_summary_service.py`
- [X] T043 [US4] Implement `GET /news/summaries/latest` endpoint in `src/apps/api/routes/news.py`
- [X] T044 [US4] Implement dashboard news summary client and UI card in `src/web/src/features/dashboard/news-summary-api.ts` and `src/web/src/features/dashboard/components/morning-briefing-card.tsx`

**Checkpoint**: Daily and spike summaries are generated and rendered with deduplication and scoring metadata.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Complete docs, observability, and final safety/validation requirements.

- [X] T045 [P] Add structured metrics/logging without secret leakage in `src/apps/services/kronos_signal_service.py` and `src/apps/services/news_summary_service.py`
- [X] T046 [P] Update backend endpoint documentation in `docs/backend/api/endpoints.md`
- [X] T047 [P] Update architecture and scheduling notes in `docs/backend/architecture/overview.md`
- [X] T048 [P] Update testing strategy and demo walkthrough in `docs/backend/testing/testing-strategy.md` and `docs/backend/testing/demo-guide.md`
- [X] T049 [P] Update feature quickstart verification steps in `specs/014-ai-signals-news-filter/quickstart.md`
- [ ] T050 Run backend, frontend, and OpenAPI validation commands in `specs/014-ai-signals-news-filter/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1) has no dependencies.
- Foundational (Phase 2) depends on Setup and blocks all user stories.
- User Story phases (Phases 3-6) depend on Foundational completion.
- Polish (Phase 7) depends on completion of all targeted stories.

### User Story Dependencies

- **US1 (P1)**: Starts immediately after Foundational.
- **US2 (P1)**: Depends on US1 signal persistence/contracts.
- **US3 (P2)**: Depends on US1 signal retrieval and existing sandbox services; can proceed in parallel with US4 after Foundational + US1.
- **US4 (P2)**: Depends only on Foundational news/migration scaffolding and can run in parallel with US2/US3 where file overlap is managed.

### Within Each User Story

- Write tests first or alongside implementation and keep them failing until behavior is completed.
- Implement schemas/services before route handlers.
- Add frontend API client integration before UI rendering.
- Complete route OpenAPI assertions before story sign-off.

### Parallel Opportunities

- **US1**: T016/T017/T018 can run in parallel; T021 can proceed while T019 is in review.
- **US2**: T023/T024/T025 can run in parallel; T026 and panel scaffolding in T029 can be split across backend/frontend owners.
- **US3**: T030/T031/T032 can run in parallel; T033 backend service and frontend dialog shell in T035 can run in parallel.
- **US4**: T036/T037/T038/T039 can run in parallel; T040 and T041 can run in parallel before T042 integration.

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phases 1-2.
2. Deliver Phase 3 (US1) and validate signal marker end-to-end.
3. Ship docs/tests for US1 before expanding scope.

### Incremental Delivery

1. Add US2 explanation transparency.
2. Add US3 sandbox order confirmation loop.
3. Add US4 daily/spike news briefing pipeline.
4. Finish Phase 7 docs, safety audits, and validation commands.

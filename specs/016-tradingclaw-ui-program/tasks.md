# Tasks: TradingClaw UI/UX Integration Improvement Program

**Input**: Design documents from `specs/016-tradingclaw-ui-program/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Required for every implementation phase. Frontend phases require Vitest/Testing Library plus lint, test, build, and browser QA. Backend phases require pytest unit tests, route/OpenAPI tests, docs, demos, and secret hygiene checks.

**Implementation Gate**: Execute only the currently user-approved subset. Phase F6 frontend ML history integration is approved for shared frontend API wrappers, hooks, Reports persisted-history display, Market Signal persisted-history display, frontend tests, browser QA, task updates, and validation only. Gateway persistence writes, report mock removal, provider backend, Supabase Auth changes, raw FinBERT source storage, news ingestion, database migrations, backend route changes, and live trading remain out of scope.

## Phase 1: Setup and Planning Baseline

**Purpose**: Preserve planning-only state and prepare reviewable implementation phases.

- [ ] T001 Confirm planning docs exist in `docs/design/tradingclaw-ui-review.md` and `docs/design/tradingclaw-ui-roadmap.md`
- [ ] T002 Confirm active Spec Kit path is `specs/016-tradingclaw-ui-program` in `.specify/feature.json`
- [ ] T003 Confirm no product code files under `src/web/src`, `src/apps`, or `src/db` were changed during planning
- [ ] T004 [P] Confirm frontend baseline commands are recorded in `specs/016-tradingclaw-ui-program/quickstart.md`
- [ ] T005 [P] Confirm ML integration references `docs/backend/deployment/ml-service-deployment.md` without repeating secret values in `specs/016-tradingclaw-ui-program/contracts/ml-service-contract.md`
- [ ] T006 [P] Confirm browser QA viewport requirements are recorded for 375px, 768px, 1024px, and 1440px in `docs/design/tradingclaw-ui-roadmap.md`

---

## Phase 2: Foundational Audits and Shared Contracts

**Purpose**: Complete audit gates before broad data-source implementation.

- [ ] T007 [P] Create Backend to Frontend API Gap Audit in `docs/design/backend-frontend-api-gap-audit.md`
- [ ] T008 [P] Create Database Schema Audit in `docs/design/database-schema-persistence-audit.md`
- [ ] T009 [P] Map frontend API contracts in `src/web/src/lib/api-contracts.ts` to backend route files under `src/apps/api/routes`
- [ ] T010 [P] Map current database tables from `src/db/001_backend_tables.sql`, `src/db/002_v1_schema.sql`, `src/db/003_allow_binance_testnet_credentials.sql`, and `src/db/004_vndirect_purge_and_llm_token_logs.sql` in `docs/design/database-schema-persistence-audit.md`
- [ ] T011 Document mock-data replacement policy for dashboard, market, reports, settings, journal, and MSW fixtures in `docs/design/backend-frontend-api-gap-audit.md`
- [ ] T012 Document safety constraints for `LIVE_TRADING_ENABLED=false`, sandbox/Testnet orders, provider secrets, and ML keys in `docs/design/backend-frontend-api-gap-audit.md`

**Checkpoint**: This is Phase G1 prerequisite audit work. Broad data integrations in Phases D, E, and F cannot remove mocks or change contracts until T007 through T012 are complete.

---

## Phase 3: User Story 1 - Auth, Docs, and Password Recovery (Priority: P1)

**Goal**: Improve auth landing, terms/docs, reset-password handling, and change-password flow.

**Independent Test**: Validate auth route behavior and forms with mocked Supabase/auth calls, then browser QA `/login`, `/register`, `/forgot-password`, `/reset-password`, and docs/tutorial routes.

### Tests for User Story 1

- [X] T013 [P] [US1] Add register terms-link test in `src/web/src/features/auth/pages/register-page.test.tsx`
- [X] T014 [P] [US1] Add reset recovery route tests in `src/web/src/features/auth/pages/reset-password-page.test.tsx`
- [X] T015 [P] [US1] Add change-password validation tests in `src/web/src/features/settings/settings-page.test.tsx`
- [X] T016 [P] [US1] Add docs/tutorial route tests in `src/web/src/App.test.tsx`
- [X] T017 [US1] Add Supabase auth hook tests for recovery and change-password behavior in `src/web/src/hooks/use-auth.test.ts`

### Implementation for User Story 1

- [X] T018 [US1] Refine auth landing brand layout in `src/web/src/features/auth/components/auth-layout.tsx`
- [X] T019 [US1] Link register terms text to docs/tutorial route in `src/web/src/features/auth/pages/register-page.tsx`
- [X] T020 [US1] Add docs/tutorial route registration in `src/web/src/app-routes.tsx`
- [X] T021 [US1] Create docs/tutorial page in `src/web/src/features/docs/index.tsx`
- [X] T022 [P] [US1] Create terms markdown in `docs/tradingclaw-terms.md`
- [X] T023 [P] [US1] Create tutorial markdown in `docs/tradingclaw-tutorial.md`
- [X] T024 [US1] Adjust public auth route recovery handling in `src/web/src/features/auth/components/public-auth-route.tsx`
- [X] T025 [US1] Add change-password action to `src/web/src/hooks/use-auth.ts`
- [X] T026 [US1] Add change-password UI in `src/web/src/features/settings/components/profile-settings-tab.tsx`
- [X] T027 [US1] Update auth/settings docs in `src/web/README.md`
- [X] T028 [US1] Run browser QA for `/login`, `/register`, `/forgot-password`, `/reset-password`, and docs/tutorial route at 375px, 768px, 1024px, and 1440px

**Checkpoint**: Phase A can ship independently after tests, build, browser QA, and secret scan pass.

---

## Phase 4: User Story 2 - Account Settings, Avatar, Provider Config, and Notifications (Priority: P1)

**Goal**: Replace misleading header/status/profile/provider/toast behavior with accurate, accessible flows.

**Independent Test**: Validate topbar status, avatar dropdown, provider config fields, notification close/close-all controls, and secret redaction.

### Tests for User Story 2

**Phase B1 approved subset**: T029, T030, T031, T033, T034, T035, T036, T037, T038, T041, T042, and T043 are approved for app shell status, avatar, and notification UX work. T032, T039, and T040 remain planned provider configuration tasks and are excluded from Phase B1.

**Phase B2 approved subset**: T032, T039, and T040 are approved for OpenAI-compatible provider configuration only. Browser QA and static scans are validation evidence for this subset; no provider backend route, database schema, Market, Dashboard, ML, Bot, or Journal work is approved in Phase B2.

- [X] T029 [P] [US2] Add topbar status and removed-search tests in `src/web/src/layouts/topbar.test.tsx`
- [X] T030 [P] [US2] Add avatar dropdown tests in `src/web/src/layouts/topbar.test.tsx`
- [X] T031 [P] [US2] Add profile avatar contract tests in `src/web/src/features/profile/profile-api.test.ts`
- [X] T032 [P] [US2] Add OpenAI-compatible provider tests in `src/web/src/features/settings/components/llm-provider-config.test.tsx`
- [X] T033 [P] [US2] Add toast close-all and market stream warning suppression tests in `src/web/src/components/shared/toast-events.test.tsx`

### Implementation for User Story 2

- [X] T034 [US2] Remove global symbol search from `src/web/src/layouts/topbar.tsx`
- [X] T035 [US2] Add real backend status hook in `src/web/src/layouts/topbar.tsx`
- [X] T036 [US2] Add avatar dropdown UI in `src/web/src/layouts/topbar.tsx`
- [X] T037 [US2] Add avatar/profile shared mapping in `src/web/src/features/profile/profile-api.ts`
- [X] T038 [US2] Document avatar backend gap in `docs/design/backend-frontend-api-gap-audit.md`
- [X] T039 [US2] Extend provider configuration UI in `src/web/src/features/settings/components/llm-provider-config.tsx`
- [X] T040 [US2] Extend provider types without browser secret storage in `src/web/src/features/settings/llm-api.ts`
- [X] T041 [US2] Add close, close-all, and repeated stream warning suppression behavior in `src/web/src/components/shared/toast-provider.tsx`
- [X] T042 [US2] Update toast styles in `src/web/src/components/ui/sonner.tsx`
- [X] T043 [US2] Run browser QA for Dashboard, Market, Settings, and Docs at 375px, 768px, 1024px, and 1440px

**Checkpoint**: Phase B can ship after avatar/provider contract gaps are either implemented with approved backend work or explicitly shown as unavailable.

---

## Phase 5: User Story 3 - Bot and Journal Creation Modals (Priority: P2)

**Goal**: Move bot and journal creation into accessible modal flows.

**Independent Test**: Validate modal trigger, focus trap, stepper/progress, submit/cancel, validation, success, and error states.

### Tests for User Story 3

**Phase C approved subset**: T044, T045, T046, T047, T048, T049, T050, T051, T052, T053, and T054 are approved for Bots and Journal creation modals only. No Market, Dashboard, ML, Provider, Auth, backend route, or database schema work is approved in Phase C.

- [x] T044 [P] [US3] Add Bots "+ Create Bot" modal tests in `src/web/src/features/bots/bots-page.test.tsx`
- [x] T045 [P] [US3] Add wizard-in-dialog focus tests in `src/web/src/features/bots/components/bot-creation-wizard.test.tsx`
- [x] T046 [P] [US3] Add Journal new-entry modal tests in `src/web/src/features/journal/journal-page.test.tsx`
- [x] T047 [P] [US3] Add Journal form validation tests in `src/web/src/features/journal/components/journal-entry-form.test.tsx`

### Implementation for User Story 3

- [x] T048 [US3] Add top-right "+ Create Bot" button in `src/web/src/features/bots/index.tsx`
- [x] T049 [US3] Wrap existing bot wizard in Dialog in `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- [x] T050 [US3] Preserve bot creation result and retry behavior in `src/web/src/features/bots/components/bot-create-result.tsx`
- [x] T051 [US3] Open Journal entry form in Dialog in `src/web/src/features/journal/index.tsx`
- [x] T052 [US3] Adjust Journal form layout for modal constraints in `src/web/src/features/journal/components/journal-entry-form.tsx`
- [x] T053 [US3] Preserve localStorage fallback in `src/web/src/features/journal/journal-storage.ts`
- [x] T054 [US3] Run browser QA for `/bots` and `/journal` at 375px, 768px, 1024px, and 1440px

**Checkpoint**: Phase C can ship without backend contract changes.

---

## Phase 6: User Story 4 - Market Trading Workspace (Priority: P2)

**Goal**: Improve Binance-inspired market workspace, chart behavior, stream state, asset selector, and sandbox order workflow.

**Independent Test**: Validate chart behavior with mocked lightweight-charts, stream state with fake WebSocket client, and browser chart interactions.

**Phase D approved subset**: T055 through T068 are approved for Market frontend redesign only. Use Backend D0.1 contracts and explicit unavailable states when the migration or backend response is unavailable. No Dashboard real data, ML integration, provider backend, Auth change, database/backend change, broad mock removal, or live trading behavior is approved in Phase D.

### Tests for User Story 4

- [X] T055 [P] [US4] Add asset selector tests in `src/web/src/features/market/components/symbol-search.test.tsx`
- [X] T056 [P] [US4] Add market workspace selected asset layout tests in `src/web/src/features/market/components/market-workspace.test.tsx`
- [X] T057 [P] [US4] Add candlestick latest-focus and no-repeat-fit tests in `src/web/src/features/market/components/candlestick-chart.test.tsx`
- [X] T058 [P] [US4] Add order panel credential, balance, validation, and order-log tests in `src/web/src/features/market/components/order-panel.test.tsx`
- [X] T059 [P] [US4] Add stream warning suppression tests in `src/web/src/features/market/market-stream.test.ts`

### Implementation for User Story 4

- [X] T060 [US4] Replace primary horizontal asset strip with selected asset header in `src/web/src/features/market/components/market-workspace.tsx`
- [X] T061 [US4] Add asset selector popup data model in `src/web/src/features/market/components/symbol-search.tsx`
- [X] T062 [US4] Add supported-asset API mapping in `src/web/src/features/market/api.ts` only when existing backend data supports it
- [X] T063 [US4] Refine latest-candle focus and resize behavior in `src/web/src/features/market/components/candlestick-chart.tsx`
- [X] T064 [US4] Add chart context menu staging for horizontal line and new order in `src/web/src/features/market/components/candlestick-chart.tsx`
- [X] T065 [US4] Add credential selection, sandbox label, order log, and trade log in `src/web/src/features/market/components/order-panel.tsx`
- [X] T066 [US4] Replace noisy stream warning toasts with controlled state in `src/web/src/features/market/market-stream.ts`
- [X] T067 [US4] Keep raw WebSocket construction isolated in `src/web/src/lib/websocket-client.ts`
- [X] T068 [US4] Run browser chart QA for `/market/BTCUSDT` at 375px, 768px, 1024px, and 1440px

**Checkpoint**: Phase D can ship only after chart interaction QA shows nonblank chart, stable drag/zoom, and no unsafe order submission.

---

## Phase 6.5: Phase E0 Dashboard Backend/Data Preparation

**Goal**: Approve backend/data contracts needed before Dashboard real-data frontend integration.

**Approved subset**: T133 through T144 implement backend contracts, read-only data access, tests, docs, and validation only. They do not authorize Dashboard frontend redesign, ML gateway, Kronos, FinBERT, Isolation Forest, provider backend, Supabase Auth changes, portfolio writer implementation, bot persistence, notification persistence, broad mock removal, or live trading.

- [X] T133 [US5] Add dashboard backend DTOs for portfolio, history, market trend, bot status, alerts, recent sandbox activity, backend status, and unsupported AI/news/ML states in `src/apps/schemas/dashboard.py`
- [X] T134 [US5] Add read-only owner-scoped portfolio snapshot repository in `src/apps/repositories/portfolio_repository.py`
- [X] T135 [US5] Add dashboard aggregation service in `src/apps/services/dashboard_service.py`
- [X] T136 [US5] Add authenticated dashboard routes in `src/apps/api/routes/dashboard.py`
- [X] T137 [US5] Register dashboard routes in `src/apps/main.py`
- [X] T138 [US5] Add dashboard route tests for authenticated access, owner scoping, unavailable portfolio state, snapshot history, market trend, sandbox activity, bot status, alerts, response hygiene, and OpenAPI in `src/apps/tests/api/test_dashboard_routes.py`
- [X] T139 [US5] Update backend endpoint documentation in `docs/backend/api/endpoints.md`
- [X] T140 [US5] Update backend DTO documentation in `docs/backend/api/data-contracts.md`
- [X] T141 [US5] Update Dashboard API gap readiness in `docs/design/backend-frontend-api-gap-audit.md`
- [X] T142 [US5] Update Dashboard persistence readiness in `docs/design/database-schema-persistence-audit.md`
- [X] T143 [US5] Update backend demo guide with Phase E0 Dashboard contract checks in `docs/backend/testing/demo-guide.md`
- [X] T144 [US5] Run backend lint, relevant dashboard pytest tests, full feasible backend tests, diff check, and static safety scans for Phase E0

**Checkpoint**: Phase E0 approves backend/data contracts only. Phase E1 frontend work can use these endpoints, but missing portfolio writers, durable bot inventory, persistent notifications, and ML/news/sentiment contracts must remain unavailable states.

---

## Phase 7: User Story 5 - Dashboard Real Data and Backend Status (Priority: P2)

**Goal**: Replace dashboard mock/derived values with real backend data where available and explicit unavailable states elsewhere.

**Independent Test**: Validate dashboard API mapping and widget states with shared API client mocks.

### Tests for User Story 5

- [X] T069 [P] [US5] Add dashboard API tests for candle/ticker-backed market trend in `src/web/src/features/dashboard/dashboard-api.test.ts`
- [X] T070 [P] [US5] Add dashboard summary tests for unavailable portfolio in `src/web/src/features/dashboard/dashboard-summary.test.ts`
- [X] T071 [P] [US5] Add dashboard chart tests in `src/web/src/features/dashboard/components/dashboard-chart-card.test.tsx`
- [X] T072 [P] [US5] Add backend status widget tests in `src/web/src/features/dashboard/dashboard-page.test.tsx`

### Implementation for User Story 5

- [X] T073 [US5] Use real candle/ticker data for BTCUSDT Market Trend in `src/web/src/features/dashboard/components/dashboard-chart-card.tsx`
- [X] T074 [US5] Remove `src/web/src/features/dashboard/dashboard-mock-candles.ts` only after T073 has a verified real replacement
- [X] T075 [US5] Update dashboard status and portfolio mapping in `src/web/src/features/dashboard/dashboard-api.ts`
- [X] T076 [US5] Update unavailable portfolio copy in `src/web/src/features/dashboard/dashboard-summary.ts`
- [X] T077 [US5] Update Portfolio widgets in `src/web/src/features/dashboard/components/portfolio-value-card.tsx` and `src/web/src/features/dashboard/components/portfolio-summary-bar.tsx`
- [X] T078 [US5] Update Market overview card data sources in `src/web/src/features/dashboard/components/market-overview-card.tsx`
- [X] T079 [US5] Run browser QA for `/` at 375px, 768px, 1024px, and 1440px

**Checkpoint**: Phase E can ship only after unavailable data is not fabricated.

---

## Phase 8: User Story 6 - ML Integration and Mock-Data Removal (Priority: P3)

**Goal**: Integrate deployed Kronos, FinBERT, and Isolation Forest through backend-mediated APIs and remove mocks only when real replacements exist.

**Independent Test**: Validate backend fake ML client, route/OpenAPI contracts, frontend report states, and secret hygiene scans.

**Phase F1 approved subset**: T082, T083, T089, T090, and T095 are approved for frontend ML gateway integration and browser QA only. T091 remains constrained to report mock removal only after the real ML data path is verified and broad mock removal is explicitly approved.

**Phase F2 approved subset**: T145 through T149 are approved for ML gateway production-readiness QA and controlled report mock removal planning only. T091 remains blocked until a later approval explicitly allows report mock removal implementation.

**Phase F3 approved subset**: T150 through T154 are approved for ML result persistence and sanitized FinBERT source design only. No migration, backend route, frontend UI, report mock removal, provider backend, Supabase Auth, or live-trading work is approved.

**Phase F4 approved subset**: T155 through T160 are approved for ML result persistence schema migration and migration tests only. No backend repositories, backend history routes, gateway persistence writes, frontend UI, report mock removal, provider backend, Supabase Auth, raw FinBERT text storage, or live-trading work is approved.

**Phase F5 approved subset**: T161 through T167 are approved for backend ML persistence read repositories and authenticated history routes only. They do not approve gateway persistence writes, frontend ML history UI, report mock removal, provider backend, Supabase Auth changes, raw FinBERT text storage, news ingestion, or live trading.

**Phase F6 approved subset**: T168 through T174 are approved for frontend ML history integration only. They do not approve gateway persistence writes, report mock removal, provider backend, Supabase Auth changes, raw FinBERT source storage, news ingestion, database migrations, backend route changes, or live trading.

### Tests for User Story 6

- [X] T080 [P] [US6] Add backend ML client tests in `src/apps/tests/test_ml_client.py`
- [X] T081 [P] [US6] Add backend ML route/OpenAPI tests in `src/apps/tests/test_ml_routes.py`
- [X] T082 [P] [US6] Add frontend report ML data tests in `src/web/src/features/reports/api/reports-api.test.ts`
- [X] T083 [P] [US6] Add frontend report unavailable-state tests in `src/web/src/features/reports/reports-page.test.tsx`
- [X] T084 [P] [US6] Add ML secret hygiene checks in `src/apps/tests/security/test_secret_hygiene.py`

### Implementation for User Story 6

- [X] T085 [US6] Implement server-side ML client in `src/apps/services/ml_client.py`
- [X] T086 [US6] Define ML request and response schemas in `src/apps/schemas/ml.py`
- [X] T087 [US6] Add backend ML routes in `src/apps/api/routes/ml.py`
- [X] T088 [US6] Register ML routes in `src/apps/main.py`
- [X] T089 [US6] Add frontend ML report mappings in `src/web/src/features/reports/api/reports-api.ts`
- [X] T090 [US6] Update report hooks in `src/web/src/features/reports/api/use-report-data.ts`
- [ ] T091 [US6] Remove report mock data in `src/web/src/features/reports/reports-mock-data.ts` only after real ML data path is verified
- [X] T092 [US6] Update ML deployment docs without exposing secrets in `docs/backend/deployment/ml-service-deployment.md`
- [X] T093 [US6] Update backend endpoint docs in `docs/backend/api/endpoints.md`
- [X] T094 [US6] Update demo guide in `docs/backend/testing/demo-guide.md`
- [X] T095 [US6] Run browser QA for `/reports`, `/market`, and `/` at 375px, 768px, 1024px, and 1440px
- [X] T145 [US6] Create Phase F2 ML gateway production-readiness QA report in `docs/design/phase-f2-ml-gateway-production-readiness.md`
- [X] T146 [US6] Update API gap audit with Phase F2 frontend ML verification and report mock-removal gates
- [X] T147 [US6] Update database persistence audit with Phase F2 no-persistence decision and remaining ML blockers
- [X] T148 [US6] Run frontend lint, tests, build, diff check, and static scans for Phase F2
- [X] T149 [US6] Run browser QA for Dashboard, Market Signal tab, and Reports ML surfaces at 375px, 768px, 1024px, and 1440px
- [X] T150 [US6] Create Phase F3 ML persistence and FinBERT source design in `docs/design/phase-f3-ml-persistence-design.md`
- [X] T151 [US6] Update API gap audit with Phase F3 future ML history contract and report mock-removal blockers
- [X] T152 [US6] Update database persistence audit with Phase F3 table, RLS, retention, and FinBERT storage decisions
- [X] T153 [US6] Run docs-only validation, diff check, and static secret scans for changed Phase F3 docs
- [X] T154 [US6] Confirm no migration, backend route, frontend UI, report mock fixture, Auth, provider, or live-trading file changes were made in Phase F3
- [X] T155 [US6] Add ML persistence migration `src/db/006_ml_result_persistence.sql` with model run, forecast, sentiment, and anomaly tables
- [X] T156 [US6] Add ML migration tests for table fields, indexes, constraints, RLS policies, retention metadata, and no raw FinBERT text storage
- [X] T157 [US6] Extend backend secret hygiene coverage to include migration files
- [X] T158 [US6] Update Phase F3 design, database persistence audit, API gap audit, backend endpoint table notes, and data-contract docs for Phase F4 schema-only readiness
- [X] T159 [US6] Run DB migration tests, secret hygiene tests, ruff, diff check, and static safety scans for Phase F4
- [X] T160 [US6] Confirm no backend route, frontend UI, report mock fixture, gateway persistence write, Auth, provider, raw FinBERT text storage, or live-trading file changes were made in Phase F4
- [X] T161 [US6] Add ML history schemas for model runs, Kronos forecasts, FinBERT sentiment, Isolation Forest anomalies, pagination, stale state, and unavailable state in `src/apps/schemas/ml.py`
- [X] T162 [US6] Add read-only ML history repository and service with public-market and owner-private scoping in `src/apps/repositories/ml_history_repository.py` and `src/apps/services/ml_history_service.py`
- [X] T163 [US6] Add authenticated ML history routes in `src/apps/api/routes/ml.py`
- [X] T164 [US6] Add ML history repository, service, route, OpenAPI, no-secret, owner-scope, pagination, stale, empty, unavailable, and invalid-filter tests under `src/apps/tests`
- [X] T165 [US6] Update backend endpoint docs, data contracts, demo guide, API gap audit, database persistence audit, and Phase F3 design note for Phase F5 read-route readiness
- [X] T166 [US6] Run backend ruff, focused ML history tests, ML route tests, secret hygiene tests, feasible backend tests, diff check, and static safety scans for Phase F5
- [X] T167 [US6] Confirm no frontend UI, report mock fixture, gateway persistence write, provider backend, Supabase Auth, raw FinBERT text storage, news ingestion, or live-trading file changes were made in Phase F5
- [X] T168 [US6] Add shared frontend ML history API wrappers, DTO mapping, query params, and React Query hooks for Phase F5 read routes in `src/web/src/features/ml`
- [X] T169 [US6] Update Reports real mode to display persisted Kronos forecast, FinBERT sentiment, and Isolation Forest anomaly history while keeping mock fixtures explicit and gated
- [X] T170 [US6] Update the Market Signal tab to show latest persisted Kronos and Isolation Forest history beside live gateway status with stale/unavailable states and not-trading-advice copy
- [X] T171 [US6] Add frontend wrapper, Reports, and Market Signal tests for success, empty, stale, unavailable/error, no raw FinBERT text, and explicit mock mode
- [X] T172 [US6] Run browser QA for `/reports` and `/market/BTCUSDT` at 375px, 768px, 1024px, and 1440px
- [X] T173 [US6] Run frontend lint, tests, build, diff check, and static safety scans for Phase F6
- [X] T174 [US6] Confirm no gateway persistence write, report mock removal, provider backend, Supabase Auth, raw FinBERT source storage, news ingestion, database migration, backend route, or live-trading change was made in Phase F6

**Checkpoint**: Phase F can ship only after backend ML secret handling and frontend unavailable states pass.

---

## Phase 9: User Story 7 - API Gap and Database Schema Audit (Priority: P1)

**Phase G2 note**: T007 through T012 provide the prerequisite audit gate before Phases D, E, and F. T096 through T101 close the audit with detailed cleanup, migration, and follow-up recommendations before backend contract or database schema changes are approved. The approved Phase G2 design subset adds T111 through T119 for Market contract and migration planning only. No product code, frontend UI, backend route implementation, database migration, ML integration, mock removal, or live-trading behavior is approved by these G2 planning tasks.

**Goal**: Complete API and DB audit deliverables before broad data integration, schema cleanup, or mock removal.

**Independent Test**: Cross-check audit documents against active backend docs, route files, schemas, repositories, database migrations, frontend API contracts, and feature clients.

### Audit Tasks for User Story 7

- [ ] T096 [P] [US7] Compare `docs/backend/api/endpoints.md` with `src/apps/api/routes` in `docs/design/backend-frontend-api-gap-audit.md`
- [ ] T097 [P] [US7] Compare `src/web/src/lib/api-contracts.ts` with feature API clients in `docs/design/backend-frontend-api-gap-audit.md`
- [ ] T098 [P] [US7] Compare `docs/backend/architecture/database-design.md` with `src/db` migrations in `docs/design/database-schema-persistence-audit.md`
- [ ] T099 [P] [US7] Classify active, planned, legacy, unused, and unsafe-to-remove schema artifacts in `docs/design/database-schema-persistence-audit.md`
- [ ] T100 [US7] Create follow-up implementation recommendations in `docs/design/backend-frontend-api-gap-audit.md`
- [ ] T101 [US7] Create migration risk and rollback recommendations in `docs/design/database-schema-persistence-audit.md`

**Checkpoint**: Phase G is audit-only. It must not implement backend contracts, migrations, or mock removal.

### Phase G2 Design Tasks for Phase D Market Contracts

**Approved subset**: T111 through T119 are approved for database migration design and backend contract specification only. They prepare the minimum backend contract set needed before Phase D Market implementation. They do not authorize migrations, route implementation, frontend Market redesign, Dashboard real data, ML integration, or live trading.

- [X] T111 [US7] Create Phase G2 Market contract specification in `docs/design/phase-g2-market-contract-spec.md`
- [X] T112 [US7] Specify credential validation status states, capability checks, response hygiene, and migration options in `docs/design/phase-g2-market-contract-spec.md`
- [X] T113 [US7] Specify sandbox order history, order fills, order status event contracts, pagination, ownership, and migration options in `docs/design/phase-g2-market-contract-spec.md`
- [X] T114 [US7] Specify symbol trading rules, funding support state, market asset summary, order book, and recent trades contracts in `docs/design/phase-g2-market-contract-spec.md`
- [X] T115 [US7] Specify Market WebSocket stream ownership, heartbeat, reconnect, unsupported frames, and future candle delta policy in `docs/design/phase-g2-market-contract-spec.md`
- [X] T116 [US7] Update `docs/design/backend-frontend-api-gap-audit.md` with Phase G2 contract decisions and remaining blockers
- [X] T117 [US7] Update `docs/design/database-schema-persistence-audit.md` with Phase G2 migration planning decisions if schema decisions change
- [X] T118 [US7] Define Backend D0.1 implementation acceptance criteria, tests, docs, demos, and secret scans in `docs/design/phase-g2-market-contract-spec.md`
- [X] T119 [US7] Run docs-only validation, `git diff --check`, markdown script discovery, and static secret scans for changed docs

### Backend D0.1 Implementation Tasks for Phase D Market Contracts

**Approved subset**: T120 through T132 implement backend contracts only. They do not authorize frontend Market redesign, Dashboard real data, ML integration, provider backend, Supabase Auth changes, mock removal, database changes beyond `src/db/005_market_phase_d_contracts.sql`, or live trading.

- [X] T120 [US7] Add migration `src/db/005_market_phase_d_contracts.sql` for credential status, validation events, sandbox order alignment, order fills, order status events, and asset trading-rule metadata
- [X] T121 [US7] Extend credential schemas, repository, service, and routes for safe status metadata, validation, and enable/disable state
- [X] T122 [US7] Require `binance_testnet` credential `connected` status to pass account balance capability validation
- [X] T123 [US7] Block disabled credentials from validation, balance retrieval, and sandbox order placement
- [X] T124 [US7] Add sandbox order persistence repository and wire `POST /api/v1/orders` to persist orders, fills, and status events
- [X] T125 [US7] Add owner-scoped `GET /api/v1/orders` and `GET /api/v1/orders/{order_id}` with URL-safe opaque pagination
- [X] T126 [US7] Extend market data schemas, service, route, and Binance client for asset summaries and trading rules with funding explicitly unsupported for Spot Testnet
- [X] T127 [US7] Add read-only order book endpoint `GET /api/v1/market-data/{provider}/order-book/{symbol}`
- [X] T128 [US7] Add read-only recent trades endpoint `GET /api/v1/market-data/{provider}/trades/{symbol}`
- [X] T129 [US7] Add migration, credential, order persistence, market route, and safety tests under `src/apps/tests`
- [X] T130 [US7] Update backend API docs, data contracts, WebSocket ownership docs, Binance sandbox docs, demo guide, and design audits for Backend D0.1
- [X] T131 [US7] Run backend lint and tests for Backend D0.1
- [X] T132 [US7] Run diff check and static scans for secrets, raw credential exposure, and live-trading enablement

---

## Phase 10: Final Verification and Handoff

**Purpose**: Complete validation, regression guard, and implementation handoff.

- [X] T102 Run `npm.cmd run lint` from `src/web` after frontend implementation phases
- [X] T103 Run `npm.cmd test` from `src/web` after frontend implementation phases
- [X] T104 Run `npm.cmd run build` from `src/web` after frontend implementation phases
- [X] T105 Run `python -m pytest src/apps/tests/ -v` after backend implementation phases
- [X] T106 Run `python -m pytest src/apps/tests/security/test_secret_hygiene.py -v` after backend implementation phases
- [X] T107 Run frontend secret and client scans documented in `specs/016-tradingclaw-ui-program/quickstart.md`
- [X] T108 Run `git diff --name-only -- src/db` and verify DB changes exist only in approved migration phases
- [X] T109 Capture browser QA evidence under `output/playwright/016-tradingclaw-ui-program/`
- [X] T110 Summarize files changed, docs updated, tests added, demos added, commands run, risks, and next phase approval status

---

## Requirement Coverage Map

| Requirement | Primary task coverage |
|---|---|
| FR-001 phased planning before code | T001-T006, T110 |
| FR-002 auth brand layout | T013, T018, T028 |
| FR-003 register terms hyperlink | T013, T019, T020, T022, T028 |
| FR-004 Supabase reset-password flow | T014, T017, T024, T028 |
| FR-005 change-password feature | T015, T017, T025, T026, T028 |
| FR-006 remove header search | T029, T034, T043 |
| FR-007 backend status indicator | T029, T035, T072, T079 |
| FR-008 avatar dropdown profile links | T030, T036, T043 |
| FR-009 durable avatar contract | T031, T037, T038 |
| FR-010 OpenAI-compatible provider configuration | T032, T039, T040, T043 |
| FR-011 toast close and close-all | T033, T041, T042, T043 |
| FR-012 bot creation modal | T044, T045, T048, T049, T050, T054 |
| FR-013 journal creation modal | T046, T047, T051, T052, T053, T054 |
| FR-014 market workspace improvements | T055-T064, T068, T126-T128 |
| FR-015 trading safety | T012, T058, T065, T068, T108, T120, T123-T125, T132 |
| FR-016 controlled market stream status | T059, T066, T068, T130 |
| FR-017 credential validation states | T007, T012, T058, T065, T120-T123 |
| FR-018 dashboard real/unavailable data | T069-T079, T133-T144 |
| FR-019 ML integration via backend | T005, T080-T090, T092-T095, T145-T174 |
| FR-020 careful mock-data removal | T011, T074, T091, T107, T145-T174 |
| FR-021 API and DB audits before broad integration | T007-T012, T096-T101, T111-T132 |
| FR-022 frontend root and shared API client | T009, T040, T062, T067, T089, T107, T168 |
| FR-023 backend root and database root | T080-T088, T092-T094, T105, T108, T120-T131, T133-T144 |
| FR-024 per-phase implementation details | T001, T110 |
| FR-025 browser QA viewports | T006, T028, T043, T054, T068, T079, T095, T109, T172 |

## Dependencies and Execution Order

- Phase 1 must be complete before implementation approval.
- Phase 2 audit gates must be complete before broad data changes in Phases D, E, and F.
- Phase A, represented by User Story 1, was the first implementation phase and is already complete.
- Phase B can run after Phase A or in parallel only if it does not change shared auth routing.
- Phase C can run after Phase A because it has limited backend contract risk.
- Phase D should use Backend D0.1 contracts for assets, funding unsupported state, credentials, order history, fills, order book, and recent trades.
- Phase E should wait for relevant Phase G API gap findings for portfolio and market trend.
- Phase F must wait for ML backend contract approval and secret handling review.
- Phase G audit tasks are read-only and can start early.

## Parallel Opportunities

- T007 and T008 can run in parallel because they write separate audit docs.
- Tests within a user story can run in parallel when they touch separate files.
- Phase C bot and journal tasks can run in parallel after shared dialog patterns are agreed.
- Phase D chart tests and order panel tests can run in parallel because they target separate components.
- Phase G API audit and DB audit can run in parallel.

## Current Approved Slice

Phase F6 frontend ML history integration is the current approved implementation slice:

1. Complete T168, T169, T170, T171, T172, T173, and T174.
2. Add shared frontend API wrappers and hooks for F5 ML history routes, then surface persisted history in Reports and the Market Signal tab.
3. Leave T091 incomplete.
4. Run frontend lint, tests, build, diff check, browser QA, and static safety scans.
5. Stop for review before gateway persistence writes, report mock removal, provider backend, Supabase Auth changes, raw FinBERT source storage, news ingestion, database migrations, backend route changes, or live trading.

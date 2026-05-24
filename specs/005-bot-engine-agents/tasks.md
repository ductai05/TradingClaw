# Tasks: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Input**: Design documents from `specs/005-bot-engine-agents/`

**Prerequisites**: plan.md (✅), spec.md (✅), research.md (✅), data-model.md (✅), contracts/ (✅), quickstart.md (✅)

**Tests**: Explicitly requested — all phases include test tasks.

**Organization**: Tasks grouped by user story with cross-cutting validation at the end.

**Branch/process note**: The active Spec Kit feature remains `specs/005-bot-engine-agents`, but artifact remediation may occur on the current `feat/backend` branch as an explicit exception. Before implementation, either switch/create `005-bot-engine-agents` or record the branch exception again so the failed prerequisite branch check is intentional.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

---

## Phase 1: Setup & Repository Inspection

**Purpose**: Verify existing codebase state and confirm readiness for Phase 3A.

- [ ] T001 Inspect existing `src/apps/` directory structure and confirm all Phase 1–2 modules are intact
- [ ] T002 Run existing Phase 1–2 test suite: `python -m pytest src\apps\tests\ -v --tb=short` — confirm the current collected Phase 1–2 tests pass (current discovery before Phase 3A: 71 test functions; report actual pytest count)
- [ ] T003 Verify `src/apps/main.py` router registration pattern and `lifespan()` function structure
- [ ] T004 Verify `src/apps/schemas/market_data.py` price convention (str fields) for consistency

**Checkpoint**: Existing codebase confirmed intact and green. Phase 3A work can begin.

---

## Phase 2: Foundational — Bot Engine Schemas & Domain Models

**Purpose**: Create all Pydantic schemas shared across US1–US4. MUST complete before any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T005 Create `src/apps/schemas/bot_engine.py` — define `SimulationType` enum (`trailing_stop`, `oco`) and `SimulationStatus` enum (`RUNNING`, `TRIGGERED`, `STOPPED`) and `AlertType` enum (`trailing_stop_triggered`, `take_profit_triggered`, `stop_loss_triggered`) — **FR-001**
- [ ] T006 Add `TrailingStopConfig` model to `src/apps/schemas/bot_engine.py` — fields: `entry_price: str`, `trailing_distance: str`, both validated > 0 and `trailing_distance <= entry_price` via Pydantic validator/model_validator — **FR-007**
- [ ] T007 Add `OCOConfig` model to `src/apps/schemas/bot_engine.py` — fields: `entry_price: str`, `take_profit_price: str`, `stop_loss_price: str`, validated `take_profit_price > stop_loss_price` via `model_validator` — **FR-015**
- [ ] T008 Add `TickInput` model to `src/apps/schemas/bot_engine.py` — fields: `symbol: str`, `price: str` (validated > 0), `timestamp: datetime` — **FR-002**
- [ ] T009 Add `Alert` model to `src/apps/schemas/bot_engine.py` — fields: `alert_id: UUID`, `simulation_id: UUID`, `alert_type: AlertType`, `trigger_price: str`, `tick: TickInput`, `metadata: dict`, `mode: str = "simulation"`, `created_at: datetime` — **FR-005**
- [ ] T010 Add `TrailingStopState` and `OCOState` runtime state models to `src/apps/schemas/bot_engine.py` — **FR-007, FR-013**
- [ ] T011 Add `SimulationCreate` request model (with discriminated union config), `SimulationResponse`, `TickResponse`, `StopResponse` to `src/apps/schemas/bot_engine.py` — **FR-001, FR-002, FR-003**
- [ ] T012 Add `MonitorStatusResponse`, `AlertListResponse` to `src/apps/schemas/bot_engine.py` — **FR-016, FR-017**
- [ ] T013 Add `TutorRequest`, `TutorExplanation` to `src/apps/schemas/bot_engine.py` — **FR-019, FR-020**

**Checkpoint**: All domain models defined. Evaluation logic, store, and routes can now reference these schemas.

---

## Phase 3: User Story 1 — Bot Engine Trailing Stop Simulation (Priority: P1) 🎯 MVP

**Goal**: Create, feed ticks to, and observe alerts from a trailing stop simulation entirely through the API.

**Independent Test**: Create trailing stop sim → feed rising ticks → verify peak tracks → feed dropping tick → verify alert → verify no duplicate.

### Tests for User Story 1

- [ ] T014 [P] [US1] Create `src/apps/tests/test_bot_engine.py` — implement `test_trailing_stop_tracks_peak_price`: ticks at 51k, 52k, 53k → `peak_price` = "53000.00" — **FR-007, FR-008**
- [ ] T015 [P] [US1] Add `test_trailing_stop_triggers_when_price_crosses_stop` to `src/apps/tests/test_bot_engine.py`: peak 53k, distance 2k, tick 50.9k → alert with type `trailing_stop_triggered` — **FR-009**
- [ ] T016 [P] [US1] Add `test_trailing_stop_does_not_duplicate_alerts` to `src/apps/tests/test_bot_engine.py`: after trigger, 3 more ticks → no new alerts — **FR-006**
- [ ] T017 [P] [US1] Add `test_trailing_stop_alert_payload` to `src/apps/tests/test_bot_engine.py`: alert contains `entry_price`, `peak_price`, `trailing_distance`, `trigger_price`, triggering tick — **FR-010**
- [ ] T018 [P] [US1] Add `test_trailing_stop_peak_does_not_decrease` to `src/apps/tests/test_bot_engine.py`: tick below peak → peak unchanged — **FR-007**
- [ ] T019 [P] [US1] Add `test_trailing_stop_exact_threshold` to `src/apps/tests/test_bot_engine.py`: tick at exactly `peak - distance` → triggers — **FR-009**
- [ ] T020 [P] [US1] Add `test_decimal_precision` to `src/apps/tests/test_bot_engine.py`: compare "50000.01" vs "50000.009" using Decimal — **NFR-001**

### Implementation for User Story 1

- [ ] T021 [US1] Create `src/apps/services/bot_engine.py` — implement `evaluate_trailing_stop(config, state, tick) → (TrailingStopState, Alert | None)` pure function with Decimal arithmetic — **FR-007, FR-008, FR-009, FR-010**
- [ ] T022 [US1] Create `src/apps/services/simulation_store.py` — implement `SimulationStore` class with `create()`, `get()`, `list_by_user()`, `update()` methods using in-memory dict — **FR-001, FR-004**
- [ ] T023 [US1] Add `process_tick()` method to `SimulationStore` — call `evaluate_trailing_stop` for trailing_stop type, update state, append alert if triggered, transition status to TRIGGERED — **FR-002, FR-005, FR-006**
- [ ] T024 [US1] Add `stop()` method to `SimulationStore` — transition RUNNING → STOPPED, reject already-terminal with 409 — **FR-003**
- [ ] T025 [US1] Add `get_all_alerts(user_id, limit)`, `get_status_summary(user_id)`, and `get_alert_by_id_for_user(user_id, alert_id)` methods to `SimulationStore`; never add a tutor-facing global alert lookup by `alert_id` alone — **FR-016, FR-017, FR-021, FR-022**
- [ ] T026 [US1] Create `src/apps/api/routes/bots.py` — implement `POST /simulations` (create), `GET /simulations/{id}` (get), `POST /simulations/{id}/ticks` (process), `POST /simulations/{id}/stop` (stop) with JWT auth via `get_current_user` — **FR-025, FR-028**

### Store & Route Tests for User Story 1

- [ ] T027 [US1] Create `src/apps/tests/test_simulation_store.py` — implement `test_bot_runtime_create_status_stop`: create sim → verify RUNNING → stop → verify STOPPED — **FR-001, FR-003**
- [ ] T028 [US1] Add `test_bot_runtime_process_mock_tick` to `src/apps/tests/test_simulation_store.py`: create trailing stop sim → process tick → verify state updated — **FR-002**
- [ ] T029 [US1] Add `test_cross_user_isolation` to `src/apps/tests/test_simulation_store.py`: user B cannot see user A's simulation — **FR-025**
- [ ] T030 [US1] Add `test_process_tick_terminal_state_ignored` to `src/apps/tests/test_simulation_store.py`: TRIGGERED sim ignores ticks — **FR-006**
- [ ] T031 [US1] Add `test_negative_price_rejected` to `src/apps/tests/test_simulation_store.py`: price ≤ 0 → validation error — **Edge case**
- [ ] T032 [US1] Create `src/apps/tests/test_bot_routes.py` — implement `test_create_trailing_stop_201`, `test_get_simulation_200`, `test_get_simulation_404`, `test_process_tick_200`, `test_process_tick_triggers_alert`, `test_stop_simulation_200`, `test_no_auth_401` — **FR-025, FR-028**

**Checkpoint**: Trailing stop simulation works end-to-end via API. MVP delivered.

---

## Phase 4: User Story 2 — Bot Engine OCO Alert Simulation (Priority: P1)

**Goal**: Create, feed ticks to, and observe OCO alerts (take-profit or stop-loss) through the API.

**Independent Test**: Create OCO sim → send tick hitting TP → verify TP alert → verify SL cancelled. Repeat for SL path.

### Tests for User Story 2

- [ ] T033 [P] [US2] Add `test_oco_triggers_take_profit` to `src/apps/tests/test_bot_engine.py`: tick ≥ take_profit → take-profit alert — **FR-011**
- [ ] T034 [P] [US2] Add `test_oco_triggers_stop_loss` to `src/apps/tests/test_bot_engine.py`: tick ≤ stop_loss → stop-loss alert — **FR-012**
- [ ] T035 [P] [US2] Add `test_oco_only_one_side_can_trigger` to `src/apps/tests/test_bot_engine.py`: after TP triggers, SL tick → no alert — **FR-013**
- [ ] T036 [P] [US2] Add `test_oco_alert_payload` to `src/apps/tests/test_bot_engine.py`: alert contains `take_profit_price`, `stop_loss_price`, triggered side, tick — **FR-014**
- [ ] T037 [P] [US2] Add `test_oco_invalid_config_tp_lte_sl` to `src/apps/tests/test_bot_engine.py`: TP ≤ SL → Pydantic validation error — **FR-015**

### Implementation for User Story 2

- [ ] T038 [US2] Add `evaluate_oco(config, state, tick) → (OCOState, Alert | None)` pure function to `src/apps/services/bot_engine.py` — **FR-011, FR-012, FR-013, FR-014**
- [ ] T039 [US2] Extend `SimulationStore.process_tick()` in `src/apps/services/simulation_store.py` to dispatch to `evaluate_oco` for OCO type — **FR-002**
- [ ] T040 [US2] Add `test_create_oco_201` and `test_create_invalid_config_422` to `src/apps/tests/test_bot_routes.py` — **FR-015, FR-028**

**Checkpoint**: Both trailing stop AND OCO simulations work end-to-end via API.

---

## Phase 5: User Story 3 — Monitor Agent Runtime Status (Priority: P2)

**Goal**: Query monitor API to get simulation counts, recent alerts, and component health.

**Independent Test**: Create simulations + trigger alerts → call monitor endpoints → verify aggregated data.

### Tests for User Story 3

- [ ] T041 [P] [US3] Create `src/apps/tests/test_monitor_routes.py` — implement `test_monitor_status_endpoint`: with 2 sims (1 running, 1 triggered) → status shows counts (running: 1, triggered: 1) — **FR-016**
- [ ] T042 [P] [US3] Add `test_monitor_alerts_endpoint` to `src/apps/tests/test_monitor_routes.py`: after trigger → alerts list contains the alert — **FR-017**
- [ ] T043 [P] [US3] Add `test_status_includes_components` to `src/apps/tests/test_monitor_routes.py`: response has `components.bot_engine`, `components.websocket_manager`, `components.market_data_service`, and `components.backend` — **FR-018**
- [ ] T044 [P] [US3] Add `test_status_200_empty` to `src/apps/tests/test_monitor_routes.py`: no simulations → all zeros — **FR-016**
- [ ] T045 [P] [US3] Add `test_alerts_limit_param` to `src/apps/tests/test_monitor_routes.py`: limit=1 → max 1 alert returned — **FR-017**
- [ ] T046 [P] [US3] Add `test_no_auth_401` to `src/apps/tests/test_monitor_routes.py`: no JWT → 401 — **FR-026**

### Implementation for User Story 3

- [ ] T047 [US3] Create `src/apps/services/monitor_service.py` — implement `MonitorService` with `get_status(user_id)` and `get_alerts(user_id, limit)` methods; status components must include `bot_engine`, `websocket_manager`, `market_data_service`, and `backend` — **FR-016, FR-017, FR-018**
- [ ] T048 [US3] Create `src/apps/api/routes/monitor.py` — implement `GET /status` and `GET /alerts` routes with JWT auth — **FR-026, FR-028**

**Checkpoint**: Monitor agent API returns accurate simulation status and alert history.

---

## Phase 6: User Story 4 — Tutor Agent Rule-Based Explanations (Priority: P2)

**Goal**: Call tutor API with a topic and receive a deterministic, plain-language explanation.

**Independent Test**: POST trailing_stop topic → verify explanation text. POST alert topic with valid alert_id → verify contextual explanation.

### Tests for User Story 4

- [ ] T049 [P] [US4] Create `src/apps/tests/test_tutor_routes.py` — implement `test_tutor_explains_trailing_stop`: topic `trailing_stop` → 200 with explanation text mentioning "entry price", "peak price", "trailing distance" — **FR-019, FR-020**
- [ ] T050 [P] [US4] Add `test_tutor_explains_oco` to `src/apps/tests/test_tutor_routes.py`: topic `oco` → 200 with explanation mentioning "take-profit", "stop-loss", "one-cancels-other" — **FR-019, FR-020**
- [ ] T051 [P] [US4] Add `test_tutor_explains_alert_reason` to `src/apps/tests/test_tutor_routes.py`: topic `alert` with a current user's valid `alert_id` → 200 with explanation referencing the alert's peak_price, trailing_distance, trigger_price — **FR-021**
- [ ] T052 [P] [US4] Add `test_explain_limitations_200` to `src/apps/tests/test_tutor_routes.py`: topic `limitations` → 200 with explanation mentioning "simulation", "no real orders", "in-memory" — **FR-020**
- [ ] T053 [P] [US4] Add `test_explain_alert_404` to `src/apps/tests/test_tutor_routes.py`: topic `alert` with nonexistent alert_id → 404 — **FR-022**
- [ ] T054 [P] [US4] Add `test_explain_unknown_topic_400` to `src/apps/tests/test_tutor_routes.py`: unknown topic → 400 with available topics listed — **FR-023**
- [ ] T055 [P] [US4] Add `test_explain_alert_missing_id_422` to `src/apps/tests/test_tutor_routes.py`: topic `alert` without alert_id → 422 — **FR-021**
- [ ] T056 [P] [US4] Add `test_no_auth_401` to `src/apps/tests/test_tutor_routes.py`: no JWT → 401 — **FR-027**

### Implementation for User Story 4

- [ ] T057 [US4] Create `src/apps/services/tutor_service.py` — implement `TutorService` with `explain(user_id, topic, alert_id)` method and 4 template methods: `_explain_trailing_stop()`, `_explain_oco()`, `_explain_alert(user_id, alert_id)`, `_explain_limitations()`; alert lookup must call owner-scoped store lookup only — **FR-019, FR-020, FR-021, FR-024**
- [ ] T058 [US4] Create `src/apps/api/routes/tutor.py` — implement `POST /explain` route with JWT auth, topic validation, current user passed into `TutorService.explain(...)`, and error handling (400/404/422); cross-user alert IDs must return 404/not found — **FR-022, FR-023, FR-027, FR-028**

**Checkpoint**: Tutor agent API returns accurate rule-based explanations for all 4 topics.

---

## Phase 7: Integration — Router Registration & Test Fixtures

**Purpose**: Wire all new routers into `main.py` and update test infrastructure.

- [ ] T059 Modify `src/apps/main.py` — import `SimulationStore` from `src/apps/services/simulation_store`, create instance in `lifespan()` on `app.state.simulation_store`, register `bots_router`, `monitor_router`, `tutor_router` under `settings.API_PREFIX` — **FR-028, FR-029**
- [ ] T060 Modify `src/apps/tests/conftest.py` — add `simulation_store` fixture returning fresh `SimulationStore()`, update `test_app` fixture to mount `simulation_store` on `app.state` — preserve ALL existing fixtures — **FR-029**

**Checkpoint**: All 7 new endpoints are accessible and all tests can run.

---

## Phase 8: Scope Safety & Boundary Tests

**Purpose**: Verify Phase 3A does not violate any hard exclusions.

- [ ] T061 Add `test_phase3a_does_not_require_credentials` to `src/apps/tests/test_bot_routes.py` — create and use a simulation without any exchange credentials → verify success, no credential decryption attempted — **Out of scope: credentials**
- [ ] T062 Add `test_no_order_execution_in_phase3a` to `src/apps/tests/test_bot_routes.py` — verify no imports from exchange order APIs, no `LIVE_TRADING_ENABLED` checks, alerts contain `"mode": "simulation"` — **Out of scope: real orders**
- [ ] T063 Add `test_get_simulation_cross_user_404` to `src/apps/tests/test_bot_routes.py` — user B's JWT → user A's sim_id → 404 — **FR-025**
- [ ] T064 Add `test_stop_already_triggered_409` to `src/apps/tests/test_bot_routes.py` — stop a TRIGGERED sim → 409 — **Edge case**

### Additional Remediation Tests

**Purpose**: Resolve analyze findings before implementation. IDs are appended to preserve existing task references.

- [ ] T082 [US1] Add `test_get_alert_by_id_for_user` to `src/apps/tests/test_simulation_store.py`: current user can retrieve own alert by alert_id — **FR-021**
- [ ] T083 [US1] Add `test_get_alert_by_id_for_user_cross_user_none` to `src/apps/tests/test_simulation_store.py`: user A lookup for user B alert_id returns `None`/not found — **FR-022**
- [ ] T084 [US1] Add `test_get_status_summary` to `src/apps/tests/test_simulation_store.py`: direct store status summary returns running/triggered/stopped counts — **FR-016**
- [ ] T085 [US1] Add `test_get_all_alerts_limit_and_order` to `src/apps/tests/test_simulation_store.py`: direct store alert retrieval is current-user scoped, timestamp descending, and honors limit — **FR-017**
- [ ] T086 [US4] Add `test_tutor_alert_cross_user_404` to `src/apps/tests/test_tutor_routes.py`: user A requests explanation for user B alert_id → 404/not found, not 403 — **FR-022**
- [ ] T087 [US3] Add `test_alerts_ordered_desc` to `src/apps/tests/test_monitor_routes.py`: monitor alerts are returned newest first — **FR-017**
- [ ] T088 [US3] Add `test_alerts_default_limit_50` to `src/apps/tests/test_monitor_routes.py`: omitted limit defaults to 50 — **FR-017**
- [ ] T089 [US1] Add `test_stopped_simulation_ignores_tick` to `src/apps/tests/test_bot_routes.py`: STOPPED simulation tick returns terminal status with `tick_processed=false` and no alert — **Edge case**
- [ ] T090 [US1] Add `test_zero_price_rejected` to `src/apps/tests/test_simulation_store.py`: price `"0"` returns validation error — **Edge case**
- [ ] T091 [US1] Add `test_trailing_distance_greater_than_entry_price_rejected` to `src/apps/tests/test_bot_engine.py`: trailing distance greater than entry price raises Pydantic validation error — **Edge case**
- [ ] T092 [US1] Add `test_tick_processing_under_1ms_smoke` to `src/apps/tests/test_bot_engine.py`: pure in-memory evaluation meets NFR-001 on a local smoke threshold — **NFR-001**
- [ ] T093 [US3] Add `test_monitor_status_under_100ms_smoke` to `src/apps/tests/test_monitor_routes.py`: in-memory monitor status meets NFR-002 on a local smoke threshold — **NFR-002**
- [ ] T094 [US4] Add `test_tutor_explain_under_100ms_smoke` to `src/apps/tests/test_tutor_routes.py`: rule-based tutor explanation meets NFR-003 on a local smoke threshold — **NFR-003**
- [ ] T095 [US3] Add `test_openapi_includes_phase3a_endpoints` to `src/apps/tests/test_monitor_routes.py`: `/openapi.json` includes all 7 Phase 3A endpoints with Bot Engine, Monitor Agent, and Tutor Agent tags/response schemas — **NFR-005, FR-028**
- [ ] T100 [US1] Add `test_stop_already_terminal` to `src/apps/tests/test_simulation_store.py`: stopping a TRIGGERED or STOPPED simulation returns the store's terminal-state conflict result without mutating state — **FR-003, Edge case**
- [ ] T101 [US3] Add `test_alerts_200_empty` to `src/apps/tests/test_monitor_routes.py`: current user with no alerts gets an empty list with `total=0` and default `limit=50` — **FR-017**
- [ ] T102 [US1] Add `test_get_simulation_by_user` to `src/apps/tests/test_simulation_store.py`: current user can retrieve own simulation by ID and another user cannot retrieve it — **FR-004, FR-025**

**Checkpoint**: All boundary conditions verified. No scope creep.

---

## Phase 9: Documentation Updates

**Purpose**: Update backend docs to reflect Phase 3A additions.

- [ ] T065 [P] Modify `docs/backend/api/endpoints.md` — add 7 new endpoints: `POST /bots/simulations`, `GET /bots/simulations/{id}`, `POST /bots/simulations/{id}/ticks`, `POST /bots/simulations/{id}/stop`, `GET /monitor/status`, `GET /monitor/alerts`, `POST /tutor/explain` — mark as ✅ Phase 3A and clearly distinguish them from future/persisted smart-order and agent-output endpoints
- [ ] T066 [P] Modify `docs/backend/services/bot-engine.md` — replace or quarantine contradictory smart-order execution content so Phase 3A is clearly simulation/alert-only: in-memory store, manual REST tick injection, trailing stop and OCO alert logic, lifecycle `RUNNING → TRIGGERED/STOPPED`, no real orders, no persisted `smart_orders`, no WebSocket-driven bot execution, no BE-6.5
- [ ] T067 [P] Modify `docs/backend/services/agents/monitor-agent.md` — replace or quarantine future news/FinBERT/LLM/Groq behavior; Phase 3A monitor only reports deterministic simulation counts, recent simulation alerts, and component health (`bot_engine`, `websocket_manager`, `market_data_service`, `backend`)
- [ ] T068 [P] Modify `docs/backend/services/agents/tutor-agent.md` — replace or quarantine future behavioral-coaching/LLM provider integration; Phase 3A tutor uses deterministic rule-based templates only, owner-scoped alert lookup, no Groq/LangChain/LangGraph, no prompt construction, no cross-user data exposure
- [ ] T069 [P] Modify `docs/backend/testing/testing-strategy.md` — add Phase 3A test files and explicit remediation tests: `test_bot_engine.py`, `test_simulation_store.py`, `test_bot_routes.py`, `test_monitor_routes.py`, `test_tutor_routes.py`, including cross-user tutor alert 404, monitor components, alert ordering/default limit, OpenAPI assertion, and scope audits
- [ ] T070 [P] Modify `docs/backend/testing/demo-guide.md` — replace stale Phase 2+ Demo 6–10 numbering with Phase 3A Demo 6 (trailing stop), Demo 7 (OCO), Demo 8 (Monitor), Demo 9 (Tutor topic + alert explanation); renumber future signal/order/LLM demos after Phase 3A demos

**Checkpoint**: All docs updated. A new developer can understand Phase 3A from docs alone.

---

## Phase 10: Final Validation

**Purpose**: Comprehensive validation of the entire implementation.

### Test Execution

- [ ] T071 Run full test suite: `Set-Location -LiteralPath 'd:\Y3S2\[SE4AI]_TradingClaw'; python -m pytest src\apps\tests\ -v --tb=short` — ALL tests must pass (current baseline discovery: 71 existing tests + 61 planned new tests = 132 expected; report actual pytest collection)
- [ ] T072 Run Phase 1–2 regression only: `python -m pytest src\apps\tests\test_health.py src\apps\tests\test_auth.py src\apps\tests\test_profiles.py src\apps\tests\test_agent_results.py src\apps\tests\test_credentials.py src\apps\tests\test_binance_client.py src\apps\tests\test_vndirect_client.py src\apps\tests\test_market_data_service.py src\apps\tests\test_market_data_routes.py src\apps\tests\test_websocket_manager.py -v` — current Phase 1–2 tests pass, zero regression
- [ ] T073 Run coverage check: `python -m pytest src\apps\tests\ --cov=src.apps.services.bot_engine --cov=src.apps.services.simulation_store --cov=src.apps.services.monitor_service --cov=src.apps.services.tutor_service --cov=src.apps.api.routes.bots --cov=src.apps.api.routes.monitor --cov=src.apps.api.routes.tutor --cov-report=term-missing -v` — ≥80% on new code

### Compile Check

- [ ] T074 Run `python -m compileall src\apps` — all Python files compile without syntax errors

### Security & Scope Audits

- [ ] T075 Run `rg -n "backend\\\\app|backend/app" src\apps` — verify NO references to old `backend/app` structure (expect 0 matches)
- [ ] T076 Run `rg -n "LIVE_TRADING_ENABLED" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py` — verify NO references to `LIVE_TRADING_ENABLED` in Phase 3A code (expect 0 matches)
- [ ] T077 Run `rg -n "place_order|execute_order|submit_order|create_order" src\apps\services src\apps\api\routes` — verify NO order execution functions exist in Phase 3A code (expect 0 matches)
- [ ] T078 Run `rg -n "decrypt|raw_api_key|raw_secret" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py` — verify NO credential decryption or raw secret exposure in Phase 3A code (expect 0 matches)
- [ ] T096 Run `rg -n "from (langchain|langgraph)|import (langchain|langgraph)|Groq|LLM|ILLMProvider|llm_provider" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py requirements.txt pyproject.toml` — verify NO LangChain, LangGraph, Groq, or LLM provider imports/dependencies are introduced for Phase 3A (expect 0 matches)
- [ ] T097 Run `git diff --name-only -- src\db` — verify NO Phase 3A database migration or SQL changes under `src/db` (expect 0 matches)
- [ ] T098 Run `rg -n "smart_orders|smart_order_events|BE-6\\.5" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py` — verify no persisted smart-order or BE-6.5 scope creep in Phase 3A code (expect 0 matches)

### Demo Validation

- [ ] T079 Run Demo 6 (Bot Engine trailing stop) from `docs/backend/testing/demo-guide.md` — create trailing stop sim, feed ticks, trigger alert, verify response matches contract
- [ ] T080 Run Demo 7 (Bot Engine OCO) from `docs/backend/testing/demo-guide.md` — create OCO sim, trigger take-profit or stop-loss alert, verify one-cancels-other behavior
- [ ] T081 Run Demo 8 (Monitor) from `docs/backend/testing/demo-guide.md` — query status and alerts, verify response matches contract and components include all required keys
- [ ] T099 Run Demo 9 (Tutor) from `docs/backend/testing/demo-guide.md` — explain trailing_stop, alert-specific reason, and limitations; verify alert explanation uses current user's alert only

**Checkpoint**: All validation passes. Phase 3A is complete.

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup)           → No dependencies
Phase 2 (Schemas)         → Depends on Phase 1
Phase 3 (US1: TS)         → Depends on Phase 2 (schemas)
Phase 4 (US2: OCO)        → Depends on Phase 2 (schemas) + Phase 3 (shared store)
Phase 5 (US3: Monitor)    → Depends on Phase 2 + Phase 3 (needs simulation store)
Phase 6 (US4: Tutor)      → Depends on Phase 2 + Phase 3 (needs store + alerts)
Phase 7 (Integration)     → Depends on Phase 3 + 4 + 5 + 6
Phase 8 (Boundary Tests)  → Depends on Phase 7
Phase 9 (Docs)            → Depends on Phase 7 (can parallel with Phase 8)
Phase 10 (Validation)     → Depends on Phase 7 + 8 + 9
```

### User Story Dependencies

- **US1 (Trailing Stop)** — P1: Can start after Phase 2. Foundational — creates `bot_engine.py` and `simulation_store.py`.
- **US2 (OCO)** — P1: Depends on US1 (extends same files). But OCO tests in `test_bot_engine.py` can be written in parallel with US1 tests.
- **US3 (Monitor)** — P2: Depends on US1 (needs `SimulationStore`). Implementation is in separate files, so can partially parallel.
- **US4 (Tutor)** — P2: Depends on US1 (needs `SimulationStore` for alert lookup). Implementation is in separate files, so can partially parallel.

### Within Each User Story

1. Tests written FIRST (marked [P] — can be written in parallel)
2. Services before routes (models → logic → HTTP)
3. Store methods before route handlers
4. All tests must FAIL before implementation, then PASS after

### Parallel Opportunities

- **Phase 2**: T005–T013 all write to same file → sequential
- **Phase 3 tests**: T014–T020 write to same file but are independent test functions → parallel authoring, sequential file writes
- **Phase 5 + 6**: US3 and US4 create different files → can run in parallel after US1 completes
- **Phase 9**: T065–T070 all modify different docs → fully parallel

---

## Parallel Example: Phase 5 + Phase 6 (After US1 Complete)

```bash
# These can run in parallel (different files):
# Developer A: US3 — Monitor Agent
Task: T047 Create src/apps/services/monitor_service.py
Task: T048 Create src/apps/api/routes/monitor.py
Task: T041–T046 Create src/apps/tests/test_monitor_routes.py

# Developer B: US4 — Tutor Agent
Task: T057 Create src/apps/services/tutor_service.py
Task: T058 Create src/apps/api/routes/tutor.py
Task: T049–T056 Create src/apps/tests/test_tutor_routes.py
```

---

## Implementation Strategy

### MVP First (US1 Only)

1. Complete Phase 1: Repository inspection ✅
2. Complete Phase 2: Bot engine schemas ✅
3. Complete Phase 3: Trailing stop simulation ✅
4. **STOP and VALIDATE**: Run `python -m pytest src\apps\tests\test_bot_engine.py src\apps\tests\test_simulation_store.py src\apps\tests\test_bot_routes.py -v`
5. Trailing stop simulation is fully functional — MVP!

### Incremental Delivery

1. Phase 1 + 2 → Schemas ready
2. Phase 3 (US1) → Trailing stop works → **VALIDATE**
3. Phase 4 (US2) → OCO works → **VALIDATE**
4. Phase 5 (US3) → Monitor works → **VALIDATE**
5. Phase 6 (US4) → Tutor works → **VALIDATE**
6. Phase 7 → All routers registered → **VALIDATE**
7. Phase 8 + 9 → Boundary tests + docs → **VALIDATE**
8. Phase 10 → Final validation → **DONE**

### Test Count Summary

| Phase | Test File | Tests |
| --- | --- | --- |
| Phase 3/4/8 remediation | `test_bot_engine.py` | 14 |
| Phase 3/8 remediation | `test_simulation_store.py` | 12 |
| Phase 3/4/8 remediation | `test_bot_routes.py` | 14 |
| Phase 5/8 remediation | `test_monitor_routes.py` | 11 |
| Phase 6/8 remediation | `test_tutor_routes.py` | 10 |
| **New Phase 3A planned** | | **61** |
| **Existing baseline discovered before Phase 3A** | Phase 1–2 tests | **71** |
| **Expected total** | | **132** |

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Verify tests fail before implementing (TDD approach)
- Commit after each phase checkpoint
- Stop at any checkpoint to validate story independently
- All prices use `str` on API surface, `Decimal` internally
- No new pip dependencies required
- `LIVE_TRADING_ENABLED` is NOT referenced in any Phase 3A code

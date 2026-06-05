# Implementation Plan: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Branch**: `005-bot-engine-agents` | **Date**: 2026-05-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-bot-engine-agents/spec.md`

## Summary

Implement an in-memory bot engine simulation service with trailing stop and OCO alert logic, a monitor agent API for runtime observability, and a tutor agent API for deterministic rule-based explanations. All code under `src/apps/`. No database migrations. No real order execution. No LLM dependencies.

**Process note**: The Spec Kit feature branch remains `005-bot-engine-agents`, but this remediation pass was performed while the working tree was on `feat/backend`. This is accepted as an explicit artifact-remediation exception only; before implementation, either switch/create `005-bot-engine-agents` or record the branch exception again.

## Technical Context

| Aspect | Value |
| --- | --- |
| Language/Version | Python 3.12 |
| Primary Dependencies | FastAPI, Pydantic v2, uvicorn (existing — no new deps) |
| Storage | In-memory `SimulationStore` on `app.state` (no database) |
| Testing | pytest + pytest-asyncio + httpx ASGI transport (existing) |
| Performance Goals | Tick processing <1ms, monitor/tutor responses <100ms |
| Constraints | No exchange calls, no credential decryption, no LLM, no DB migrations |

## Constitution Check

*GATE: Pass — no violations.*

| Gate | Status | Notes |
| --- | --- | --- |
| Code under `src/apps/` | ✅ Pass | All new code in services/, schemas/, api/routes/ |
| Docs under `docs/backend/` | ✅ Pass | Updates to endpoints.md, bot-engine.md, etc. |
| Unit tests required | ✅ Pass | 5 new test files |
| Demo required | ✅ Pass | Demo 6, 7, 8, 9 in demo-guide.md |
| No hardcoded secrets | ✅ Pass | No secrets needed |
| No live trading | ✅ Pass | No order execution, no LIVE_TRADING_ENABLED usage |
| No backend/app structure | ✅ Pass | Using src/apps/ exclusively |
| Isolated unit testing | ✅ Pass | All tests use in-memory stores |

---

## Project Structure

### Files Overview

```text
src/apps/
├── schemas/
│   └── bot_engine.py                    # [NEW] Simulation, Alert, Tick, Config models
├── services/
│   ├── bot_engine.py                    # [NEW] Trailing stop + OCO evaluation logic
│   ├── simulation_store.py             # [NEW] In-memory simulation state store
│   ├── monitor_service.py              # [NEW] Status aggregation + alerts retrieval
│   └── tutor_service.py                # [NEW] Rule-based explanation templates
├── api/routes/
│   ├── bots.py                          # [NEW] Bot simulation CRUD + tick endpoints
│   ├── monitor.py                       # [NEW] Monitor status + alerts endpoints
│   └── tutor.py                         # [NEW] Tutor explain endpoint
├── main.py                              # [MODIFY] Register 3 new routers + store
└── tests/
    ├── conftest.py                      # [MODIFY] Add bot engine fixtures
    ├── test_bot_engine.py               # [NEW] Trailing stop + OCO unit tests
    ├── test_simulation_store.py         # [NEW] In-memory store tests
    ├── test_bot_routes.py               # [NEW] Bot API route tests
    ├── test_monitor_routes.py           # [NEW] Monitor API route tests
    └── test_tutor_routes.py             # [NEW] Tutor API route tests
```

### Documentation

```text
docs/backend/
├── api/endpoints.md                     # [MODIFY] Add 7 new endpoints
├── services/bot-engine.md               # [MODIFY] Replace/quarantine future order execution; Phase 3A simulation-only
├── services/agents/monitor-agent.md     # [MODIFY] Replace/quarantine future LLM/news behavior; Phase 3A deterministic status only
├── services/agents/tutor-agent.md       # [MODIFY] Replace/quarantine future LLM coaching; Phase 3A rule-based explanations only
├── testing/testing-strategy.md          # [MODIFY] Add Phase 3A test files
└── testing/demo-guide.md               # [MODIFY] Add Demos 6, 7, 8, 9 and renumber stale future demos
```

---

## Detailed File Plan

### Layer 1: Schemas — `src/apps/schemas/bot_engine.py` [NEW]

Pydantic models for all Phase 3A entities:

| Model | Purpose | Key Fields |
| --- | --- | --- |
| `SimulationType` | Enum | `trailing_stop`, `oco` |
| `SimulationStatus` | Enum | `RUNNING`, `TRIGGERED`, `STOPPED` |
| `AlertType` | Enum | `trailing_stop_triggered`, `take_profit_triggered`, `stop_loss_triggered` |
| `TrailingStopConfig` | Config input | `entry_price: str`, `trailing_distance: str` (both validated > 0; `trailing_distance <= entry_price`) |
| `OCOConfig` | Config input | `entry_price: str`, `take_profit_price: str`, `stop_loss_price: str` (tp > sl) |
| `SimulationCreate` | POST body | `simulation_type`, `symbol`, `config` (discriminated union) |
| `TickInput` | POST body | `symbol: str`, `price: str` (> 0), `timestamp: datetime` |
| `Alert` | Alert output | `alert_id`, `simulation_id`, `alert_type`, `trigger_price`, `tick`, `metadata`, `mode="simulation"`, `created_at` |
| `TrailingStopState` | Runtime state | `peak_price: str`, `triggered: bool` |
| `OCOState` | Runtime state | `triggered_side: str \| None` |
| `SimulationResponse` | GET response | Full simulation with runtime_state, alerts |
| `TickResponse` | Tick result | `simulation_id`, `status`, `runtime_state`, `alert`, `tick_processed` |
| `StopResponse` | Stop result | `simulation_id`, `status`, `message` |
| `MonitorStatusResponse` | Monitor status | `total_simulations`, `by_status`, `components`, `timestamp` |
| `AlertListResponse` | Alert list | `alerts`, `total`, `limit` |
| `TutorRequest` | Tutor input | `topic: str`, `alert_id: UUID \| None` |
| `TutorExplanation` | Tutor output | `topic`, `explanation`, `parameters: dict \| None` |

**Design decisions**:
- Config discrimination: `SimulationCreate` uses Pydantic discriminator on `simulation_type` to select the correct config schema
- Prices are `str` on the API surface (matching Phase 2 `Ticker` convention); internal logic converts to `Decimal`
- Trailing stop validation: `trailing_distance <= entry_price` via Pydantic `model_validator`
- OCO validation: `take_profit_price > stop_loss_price` via Pydantic `model_validator`

---

### Layer 2: Bot Engine Service — `src/apps/services/bot_engine.py` [NEW]

Pure evaluation functions — no HTTP, no async, no app.state:

**`evaluate_trailing_stop(config, state, tick) → (TrailingStopState, Alert | None)`**
1. Convert prices to `Decimal`
2. If `state.triggered`: return `(state, None)` — no duplicate alerts
3. Update `peak_price = max(peak_price, tick.price)`
4. If `tick.price <= peak_price - trailing_distance`: create alert, set `triggered=True`
5. Return `(updated_state, alert_or_none)`

**`evaluate_oco(config, state, tick) → (OCOState, Alert | None)`**
1. Convert prices to `Decimal`
2. If `state.triggered_side is not None`: return `(state, None)` — one already fired
3. If `tick.price >= take_profit_price`: alert type = `take_profit_triggered`, set `triggered_side="take_profit"`
4. Elif `tick.price <= stop_loss_price`: alert type = `stop_loss_triggered`, set `triggered_side="stop_loss"`
5. Return `(updated_state, alert_or_none)`

**Why pure functions?**
- Trivially testable — no mocks, no async, no HTTP
- Deterministic — same inputs always produce same outputs
- BackgroundTasks-compatible — can be called from sync or async context

---

### Layer 3: Simulation Store — `src/apps/services/simulation_store.py` [NEW]

```python
class SimulationStore:
    """In-memory simulation state, keyed by simulation_id, user-scoped."""

    def create(user_id, create_req) -> Simulation
    def get(user_id, simulation_id) -> Simulation | None
    def list_by_user(user_id) -> list[Simulation]
    def process_tick(user_id, simulation_id, tick) -> TickResponse
    def stop(user_id, simulation_id) -> StopResponse
    def get_all_alerts(user_id, limit) -> list[Alert]
    def get_status_summary(user_id) -> dict
    def get_alert_by_id_for_user(user_id, alert_id) -> Alert | None
```

**Key behaviors**:
- `process_tick` calls `evaluate_trailing_stop` or `evaluate_oco` based on sim type, updates state, appends alert if triggered, transitions status to `TRIGGERED`
- User scoping: all read methods filter by `user_id`
- Alert lookup: tutor explanations MUST use `get_alert_by_id_for_user(user_id, alert_id)` or an equivalent owner-scoped lookup. Phase 3A MUST NOT fetch alerts globally by `alert_id` alone.
- Stored on `app.state.simulation_store` in `main.py` lifespan

---

### Layer 4: Monitor Service — `src/apps/services/monitor_service.py` [NEW]

```python
class MonitorService:
    def __init__(self, store: SimulationStore, app_state): ...
    def get_status(self, user_id) -> MonitorStatusResponse
    def get_alerts(self, user_id, limit) -> AlertListResponse
```

- `get_status`: Counts from `store.get_status_summary(user_id)` + component health from `app_state`
- Component health: response includes `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`. `simulation_store`/bot engine and backend should be "healthy"; `websocket_manager` and market data registry/service should be "healthy" when available and "unavailable" when absent.
- `get_alerts`: Delegates to `store.get_all_alerts(user_id, limit)`

---

### Layer 5: Tutor Service — `src/apps/services/tutor_service.py` [NEW]

```python
VALID_TOPICS = {"trailing_stop", "oco", "alert", "limitations"}

class TutorService:
    def __init__(self, store: SimulationStore): ...
    def explain(self, user_id, topic, alert_id=None) -> TutorExplanation
```

- Four template methods: `_explain_trailing_stop()`, `_explain_oco()`, `_explain_alert(user_id, alert_id)`, `_explain_limitations()`
- Templates are Python f-strings with domain terminology
- `_explain_alert` fetches alert through owner-scoped lookup only, raises 404 if not found for the current user, and builds contextual explanation referencing the alert's params
- Cross-user alert IDs return 404/not found, not 403 and not any response that confirms existence
- Unknown topic raises 400 with VALID_TOPICS listed

---

### Layer 6: Routes

#### `src/apps/api/routes/bots.py` [NEW]

```python
router = APIRouter(prefix="/bots", tags=["Bot Engine"])
```

| Route | Auth | Response |
| --- | --- | --- |
| `POST /simulations` | JWT | 201 `SimulationResponse` |
| `GET /simulations/{simulation_id}` | JWT | 200 `SimulationResponse` or 404 |
| `POST /simulations/{simulation_id}/ticks` | JWT | 200 `TickResponse` |
| `POST /simulations/{simulation_id}/stop` | JWT | 200 `StopResponse` or 409 |

DI pattern (same as `market_data.py`):
```python
def _get_store(request: Request) -> SimulationStore:
    return request.app.state.simulation_store
```

#### `src/apps/api/routes/monitor.py` [NEW]

```python
router = APIRouter(prefix="/monitor", tags=["Monitor Agent"])
```

| Route | Auth | Response |
| --- | --- | --- |
| `GET /status` | JWT | 200 `MonitorStatusResponse` |
| `GET /alerts` | JWT | 200 `AlertListResponse` |

#### `src/apps/api/routes/tutor.py` [NEW]

```python
router = APIRouter(prefix="/tutor", tags=["Tutor Agent"])
```

| Route | Auth | Response |
| --- | --- | --- |
| `POST /explain` | JWT | 200 `TutorExplanation` or 400/404/422 |

---

### Layer 7: Application Entry Point — `src/apps/main.py` [MODIFY]

1. Import new routers + `SimulationStore`
2. In `lifespan()`: `app.state.simulation_store = SimulationStore()`
3. Register routers with `settings.API_PREFIX`
4. No Phase 1–2 code modified

---

### Layer 8: Test Fixtures — `src/apps/tests/conftest.py` [MODIFY]

Add:
- `simulation_store` fixture: fresh `SimulationStore()` per test
- `test_app` update: mount `simulation_store` on `app.state`
- No existing fixtures modified

---

## Test Matrix

### Unit Tests (no HTTP)

#### `test_bot_engine.py` — 14 tests

| Test | FR Coverage |
| --- | --- |
| `test_trailing_stop_peak_tracks_upward` | FR-007, FR-008 |
| `test_trailing_stop_triggers_on_drop` | FR-009 |
| `test_trailing_stop_no_duplicate_alert` | FR-006 |
| `test_trailing_stop_alert_payload` | FR-010 |
| `test_trailing_stop_peak_does_not_decrease` | FR-007 |
| `test_trailing_stop_exact_threshold` | FR-009 |
| `test_trailing_distance_greater_than_entry_price_rejected` | Edge |
| `test_oco_take_profit_triggers` | FR-011 |
| `test_oco_stop_loss_triggers` | FR-012 |
| `test_oco_one_cancels_other` | FR-013 |
| `test_oco_alert_payload` | FR-014 |
| `test_oco_invalid_config_tp_lte_sl` | FR-015 |
| `test_decimal_precision` | NFR-001 |
| `test_tick_processing_under_1ms_smoke` | NFR-001 |

#### `test_simulation_store.py` — 12 tests

| Test | FR Coverage |
| --- | --- |
| `test_bot_runtime_create_status_stop` | FR-001, FR-003 |
| `test_get_simulation_by_user` | FR-004 |
| `test_cross_user_isolation` | FR-025 |
| `test_process_tick_updates_state` | FR-002 |
| `test_process_tick_terminal_state_ignored` | FR-006 |
| `test_stop_already_terminal` | Edge |
| `test_get_all_alerts_limit_and_order` | FR-017 |
| `test_get_alert_by_id_for_user` | FR-021 |
| `test_get_alert_by_id_for_user_cross_user_none` | FR-022 |
| `test_get_status_summary` | FR-016 |
| `test_negative_price_rejected` | Edge |
| `test_zero_price_rejected` | Edge |

### Route Tests (HTTP via ASGI TestClient)

#### `test_bot_routes.py` — 14 tests

| Test | Endpoint |
| --- | --- |
| `test_create_trailing_stop_201` | POST /simulations |
| `test_create_oco_201` | POST /simulations |
| `test_create_invalid_config_422` | POST /simulations |
| `test_get_simulation_200` | GET /simulations/{id} |
| `test_get_simulation_404` | GET /simulations/{id} |
| `test_get_simulation_cross_user_404` | GET /simulations/{id} |
| `test_process_tick_200` | POST /simulations/{id}/ticks |
| `test_process_tick_triggers_alert` | POST /simulations/{id}/ticks |
| `test_stopped_simulation_ignores_tick` | POST /simulations/{id}/ticks |
| `test_stop_simulation_200` | POST /simulations/{id}/stop |
| `test_stop_already_triggered_409` | POST /simulations/{id}/stop |
| `test_no_order_execution_in_phase3a` | Scope boundary |
| `test_phase3a_does_not_require_credentials` | Scope boundary |
| `test_no_auth_401` | All routes |

#### `test_monitor_routes.py` — 11 tests

| Test | Endpoint |
| --- | --- |
| `test_status_200_empty` | GET /monitor/status |
| `test_status_200_with_simulations` | GET /monitor/status |
| `test_status_includes_components` | GET /monitor/status; assert `bot_engine`, `websocket_manager`, `market_data_service`, `backend` |
| `test_alerts_200_empty` | GET /monitor/alerts |
| `test_alerts_200_with_alerts` | GET /monitor/alerts |
| `test_alerts_limit_param` | GET /monitor/alerts |
| `test_alerts_ordered_desc` | GET /monitor/alerts |
| `test_alerts_default_limit_50` | GET /monitor/alerts |
| `test_monitor_status_under_100ms_smoke` | NFR-002 |
| `test_openapi_includes_phase3a_endpoints` | GET /openapi.json |
| `test_no_auth_401` | All routes |

#### `test_tutor_routes.py` — 10 tests

| Test | Endpoint |
| --- | --- |
| `test_explain_trailing_stop_200` | POST /tutor/explain |
| `test_explain_oco_200` | POST /tutor/explain |
| `test_explain_limitations_200` | POST /tutor/explain |
| `test_explain_alert_200` | POST /tutor/explain |
| `test_explain_alert_404` | POST /tutor/explain |
| `test_tutor_alert_cross_user_404` | POST /tutor/explain |
| `test_explain_unknown_topic_400` | POST /tutor/explain |
| `test_explain_alert_missing_id_422` | POST /tutor/explain |
| `test_tutor_explain_under_100ms_smoke` | NFR-003 |
| `test_no_auth_401` | POST /tutor/explain |

**Total: 61 new tests + 71 existing currently discovered = 132 tests.** Validation should report the actual pytest collection count in case discovery changes before implementation.

---

## Demo Commands

### Demo 6 — Bot Engine Trailing Stop

```bash
# Create trailing stop simulation
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"simulation_type":"trailing_stop","symbol":"BTCUSDT","config":{"entry_price":"50000.00","trailing_distance":"2000.00"}}' | python -m json.tool

# Save the returned simulation_id as TS_SIM_ID
export TS_SIM_ID="<simulation_id>"

# Feed rising tick
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${TS_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"53000.00","timestamp":"2026-05-23T15:00:01Z"}' | python -m json.tool

# Trigger trailing stop alert and save alert_id as TS_ALERT_ID
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${TS_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"50900.00","timestamp":"2026-05-23T15:00:02Z"}' | python -m json.tool
```

### Demo 7 — Bot Engine OCO

```bash
# Create OCO simulation
curl -s -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"simulation_type":"oco","symbol":"BTCUSDT","config":{"entry_price":"50000.00","take_profit_price":"55000.00","stop_loss_price":"48000.00"}}' | python -m json.tool

# Save the returned simulation_id as OCO_SIM_ID, then trigger take-profit
export OCO_SIM_ID="<simulation_id>"
curl -s -X POST http://localhost:8000/api/v1/bots/simulations/${OCO_SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"55100.00","timestamp":"2026-05-23T15:05:01Z"}' | python -m json.tool
```

### Demo 8 — Monitor Agent

```bash
curl -s http://localhost:8000/api/v1/monitor/status -H "Authorization: Bearer ${JWT}" | python -m json.tool
curl -s http://localhost:8000/api/v1/monitor/alerts -H "Authorization: Bearer ${JWT}" | python -m json.tool
```

### Demo 9 — Tutor Agent

```bash
curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"trailing_stop"}' | python -m json.tool

curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"alert","alert_id":"'"${TS_ALERT_ID}"'"}' | python -m json.tool

curl -s -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"limitations"}' | python -m json.tool
```

---

## Validation Commands

```bash
# 1. Run ALL tests (Phase 1 + 2 + 3A) — must all pass
Set-Location -LiteralPath 'd:\Y3S2\[SE4AI]_TradingClaw'
python -m pytest src\apps\tests\ -v --tb=short

# 2. Phase 1-2 regression only (currently 71 discovered tests)
python -m pytest src\apps\tests\test_health.py src\apps\tests\test_auth.py src\apps\tests\test_profiles.py src\apps\tests\test_agent_results.py src\apps\tests\test_credentials.py src\apps\tests\test_binance_client.py src\apps\tests\test_vndirect_client.py src\apps\tests\test_market_data_service.py src\apps\tests\test_market_data_routes.py src\apps\tests\test_websocket_manager.py -v

# 3. Phase 3A only
python -m pytest src\apps\tests\test_bot_engine.py src\apps\tests\test_simulation_store.py src\apps\tests\test_bot_routes.py src\apps\tests\test_monitor_routes.py src\apps\tests\test_tutor_routes.py -v

# 4. Coverage >=80% on new code
python -m pytest src\apps\tests\ --cov=src.apps.services.bot_engine --cov=src.apps.services.simulation_store --cov=src.apps.services.monitor_service --cov=src.apps.services.tutor_service --cov=src.apps.api.routes.bots --cov=src.apps.api.routes.monitor --cov=src.apps.api.routes.tutor --cov-report=term-missing -v

# 5. Scope audits: no Phase 3A real-order, credential-decrypt, LLM, or migration creep
git diff --name-only -- src\db
rg -n "from (langchain|langgraph)|import (langchain|langgraph)|Groq|LLM|ILLMProvider|llm_provider" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py requirements.txt pyproject.toml
rg -n "place_order|execute_order|submit_order|create_order|LIVE_TRADING_ENABLED|decrypt|raw_api_key|raw_secret" src\apps\services\bot_engine.py src\apps\services\simulation_store.py src\apps\services\monitor_service.py src\apps\services\tutor_service.py src\apps\api\routes\bots.py src\apps\api\routes\monitor.py src\apps\api\routes\tutor.py
```

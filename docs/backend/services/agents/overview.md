# Agent APIs - TradingClaw Backend

## Current Phase 3A Scope

Phase 3A does not implement a LangGraph or LLM agent runtime.

Current Phase 3A agent-facing APIs are deterministic backend services:

| API | Current Phase 3A behavior |
| --- | --- |
| Monitor Agent API | Reports current-user simulation counts, recent simulation alerts, and component health. |
| Tutor Agent API | Returns local rule-based explanations for `trailing_stop`, `oco`, `alert`, and `limitations`. |

The current Phase 3A implementation must not use:

- LangGraph
- LangChain
- Groq
- OpenRouter
- Gemini
- OpenAI
- any other real LLM provider
- prompt construction from trading history
- database migrations
- credential decryption
- real order execution

Current post-Phase-3A LLM rule: backend AI feedback uses Gemini only through
server-side deployment variables. The frontend does not expose AI / LLM Settings
or collect LLM API keys from users.

Detailed current contracts:

- [Monitor Agent](monitor-agent.md)
- [Tutor Agent](tutor-agent.md)
- [Backtest Agent](backtest-agent.md) — deterministic strategy simulation over
  historical candles, isolated from live/simulation trading (arch §5.1/§5.4).
  Not part of the Phase 3A Monitor/Tutor set; adds its own `backtest_results`
  migration.

## Phase 3A Request Flow

```text
Frontend request
  -> FastAPI route with Supabase JWT auth
  -> deterministic service method
  -> in-memory SimulationStore when simulation state is needed
  -> typed response
```

There is no `AgentOrchestrator`, LangGraph state machine, provider fallback
chain, or LLM metadata in Phase 3A Monitor/Tutor responses.

## Current API Types

### Monitor Agent API

Routes:

- `GET /api/v1/monitor/status`
- `GET /api/v1/monitor/alerts`

Behavior:

- Reads only the authenticated user's simulations and alerts.
- Returns counts for `RUNNING`, `TRIGGERED`, and `STOPPED` simulations.
- Returns component health for `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`.
- Returns recent alerts ordered newest first with default limit 50.

### Tutor Agent API

Routes:

- `POST /api/v1/tutor/explain`
- `POST /api/v1/tutor/feedback`

Behavior:

- `/tutor/explain` renders deterministic text templates for `trailing_stop`,
  `oco`, `alert`, and `limitations`.
- `/tutor/explain` uses owner-scoped alert lookup and returns 404/not found for
  another user's valid alert ID to avoid existence leaks.
- `/tutor/feedback` uses backend Gemini for `journal_feedback` and
  `market_analysis`, then falls back deterministically if Gemini is unavailable.
- `/tutor/feedback` never accepts or returns user LLM API keys.

## Legacy / Planned Architecture, Not Current Implementation

The following architecture is future/planned context only and must not be used for Phase 3A implementation:

```text
Frontend request
  -> FastAPI route
  -> AgentOrchestrator
  -> LangGraph state machine
  -> ILLMProvider chain
  -> LLM response
  -> typed output table
```

Future/planned capabilities may include:

- Insight signal generation with model explanations.
- News aggregation and sentiment monitoring.
- Behavioral coaching and periodic tutor reports.
- LangGraph state management.
- User-managed provider fallback chains.
- LLM cost governance beyond sanitized `llm_token_logs`.
- Typed persisted agent output tables.

These capabilities require separate specs, tasks, tests, dependency audits, and safety review before implementation.

## Unit Test References

Current Phase 3A implemented tests:

- `src/apps/tests/api/test_monitor_routes.py`
- `src/apps/tests/api/test_tutor_routes.py`

Future/planned tests such as `test_agent_orchestrator.py`, `test_fallback_chain.py`, and LLM provider tests do not apply to Phase 3A.

## Demo Procedure

Use [demo-guide.md](../../testing/demo-guide.md):

- Demo 8: Monitor Agent simulation status and alerts.
- Demo 9: Tutor Agent rule-based topic and alert explanations.

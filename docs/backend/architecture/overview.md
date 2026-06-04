# TradingClaw Backend Architecture

> **Source**: Migrated from `docs/architecture/overview.md` on 2026-05-23 and reconciled for Phase 3A.
> **Backend code root**: `src/apps/` (not `backend/app/`).

## 1. Current Backend Scope

The current backend source of truth is the Phase 1-2 foundation plus Phase 3A bot simulation APIs.

Current implemented or planned-for-implementation Phase 3A behavior:

- FastAPI application code lives under `src/apps/`.
- Supabase JWT authentication protects user-owned backend operations.
- Existing profile, credential metadata, market data, and WebSocket polling APIs remain Phase 1-2 behavior.
- Phase 3A Bot Engine is in-memory simulation only for trailing stop and OCO alerts.
- Phase 3A Monitor Agent API is deterministic and status-oriented only.
- Phase 3A Tutor Agent API is deterministic and rule-based explanation only.
- Spec 014 AI Signals API serves persisted/in-memory Kronos BUY/SELL signal
  snapshots, Vietnamese explanations, and sandbox-only order previews. Normal
  runtime signal publication requires real provider-sourced market data with
  source metadata; mock/demo data is limited to tests or explicitly marked
  test/demo environments.
- Spec 014 News Summary API serves dashboard-ready daily or spike market
  briefings generated from real provider news/social feeds, crawler,
  deduplication, and summary services.
- Phase 3A stores bot simulations and alerts in process memory only.
- Phase 3A adds no database migrations and creates no tables.
- Phase 3A does not decrypt exchange credentials.
- Phase 3A does not call real exchange order APIs.
- Phase 3A does not execute paper, testnet, or live orders.
- Phase 3A does not integrate LangChain, LangGraph, Groq, OpenAI, OpenRouter, Gemini, or any other LLM provider.

The dedicated Phase 3A service contracts are:

- [Bot Engine](../services/bot-engine.md)
- [Monitor Agent](../services/agents/monitor-agent.md)
- [Tutor Agent](../services/agents/tutor-agent.md)

## 2. System Layers

The backend follows a service-oriented FastAPI architecture with four layers.

### 2.1 External Components

- **Trader / Admin UI**: Frontend clients call HTTP and WebSocket APIs. Phase 3A does not require frontend changes.
- **Supabase Auth / PostgreSQL**: Provides JWT identity and existing Phase 1-2 persistence.
- **Market Data APIs**: Binance Testnet services provide active market data and sandbox order boundaries. The bot engine consumes WebSocket ticks through a background evaluator.
- **LLM Usage Logging**: Provider adapters report prompt and completion token counts to request-scoped middleware. The database stores token metadata and cost only, never prompt or completion text.

### 2.2 API Layer

FastAPI route modules receive requests, apply authentication dependencies, and delegate to services.

Current Phase 3A routes:

- `POST /api/v1/bots/simulations`
- `GET /api/v1/bots/simulations/{simulation_id}`
- `POST /api/v1/bots/simulations/{simulation_id}/ticks`
- `POST /api/v1/bots/simulations/{simulation_id}/stop`
- `GET /api/v1/monitor/status`
- `GET /api/v1/monitor/alerts`
- `POST /api/v1/tutor/explain`
- `GET /api/v1/signals`
- `GET /api/v1/signals/{signal_id}/explanation`
- `POST /api/v1/signals/{signal_id}/order-preview`
- `GET /api/v1/news/summaries/latest`

### 2.3 Service Layer

The service layer contains business rules and user ownership checks.

Current Phase 3A services:

- `SimulationStore`: in-memory, user-scoped simulation state and alert lookup.
- Bot engine functions: pure deterministic trailing stop and OCO evaluation.
- `MonitorService`: current-user simulation counts, recent alerts, and deterministic component health.
- `TutorService`: local rule-based templates for supported topics and owner-scoped alert explanations.
- `KronosSignalService`: maps Kronos forecast snapshots into active BUY/SELL
  signals with confidence, source metadata, and top feature factors.
- `SignalExplainerService`: stores or builds Vietnamese explanation payloads
  from signal factor snapshots with graceful fallback copy.
- `SignalOrderService`: returns sandbox-only order previews and never treats
  `LIVE_TRADING_ENABLED=true` as permission for live execution.
- `NewsCrawlerService`, `NewsDedupService`, `NewsSummaryService`, and
  `NewsSchedulerService`: provide real source orchestration, deterministic
  clustering, dashboard summary publication, source-mode guards, and daily/spike
  scheduler wiring.

The Phase 3A service layer must not depend on exchange order clients, credential decryption, LLM providers, LangChain, or LangGraph.

### 2.4 Data Layer

Existing Phase 1-2 tables and migrations remain under `src/db/`.

Phase 3A does not add database tables, migrations, or persistence for simulations or alerts. Bot simulation state is stored in memory and is lost on backend restart by design.

## 3. Current Phase 3A Data Flow

### 3.1 Bot Simulation Flow

1. Client creates a trailing stop or OCO simulation through `/api/v1/bots/simulations`.
2. Backend stores the simulation in `SimulationStore` under the authenticated `user_id`.
3. Client manually posts REST ticks to `/api/v1/bots/simulations/{simulation_id}/ticks`.
4. The bot engine evaluates the tick in memory.
5. If a threshold is crossed, the engine emits one simulation alert and marks the simulation `TRIGGERED`.
6. No exchange order is placed, submitted, cancelled, persisted, or executed.

### 3.2 Monitor Flow

1. Client calls `/api/v1/monitor/status` or `/api/v1/monitor/alerts`.
2. Backend reads only the authenticated user's simulations and alerts from `SimulationStore`.
3. Status includes deterministic health for `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`.

### 3.3 Tutor Flow

1. Client calls `/api/v1/tutor/explain`.
2. Backend renders a local deterministic template for `trailing_stop`, `oco`, `alert`, or `limitations`.
3. Alert explanations use owner-scoped alert lookup only.
4. Another user's valid alert ID returns 404/not found, not 403, to avoid existence leaks.

## 4. Out of Scope for Phase 3A

The following items are future/planned architecture, not current Phase 3A implementation:

- LangGraph agent orchestration.
- LangChain agent chains.
- Groq, OpenRouter, Gemini, OpenAI, or any real LLM provider call.
- Prompt construction from trading history.
- News aggregation, FinBERT scoring, anomaly detection, behavioral coaching, FOMO/revenge detection, or periodic psychology reports.
- Persisted smart-order tables such as `smart_orders` or `smart_order_events`.
- Real, paper, or testnet order placement through order APIs.
- Exchange credential decryption or permission checks for bot simulations.
- WebSocket-driven automatic bot evaluation.
- BE-6.5 behavior.

When these topics appear in older design notes, treat them as future design only. They must not be used to implement Phase 3A.

## 5. Architectural Highlights

- **User ownership first**: API routes derive `user_id` from the verified JWT and all Phase 3A simulation/alert reads are owner-scoped.
- **Deterministic simulation**: Bot Engine, Monitor, and Tutor behavior is local, in-memory, and testable without network calls.
- **Safety boundary**: Real order execution and credential decryption are outside Phase 3A.
- **Migration boundary**: Phase 3A adds no `src/db` changes.
- **Spec 014 persistence design**: signal/news production persistence is defined
  in `src/db/005_signals_news_pipeline.sql`; default unit tests use injected
  in-memory services and no external Kronos, LLM, social, or news-provider calls.
  Acceptance/demo validation must separately prove real configured providers can
  populate live signal and news summary flows without mock/demo payloads.

## Unit Test References

- Phase 1-2 regression tests: `src/apps/tests/`
- Planned Phase 3A tests:
  - `src/apps/tests/test_bot_engine.py`
  - `src/apps/tests/test_simulation_store.py`
  - `src/apps/tests/test_bot_routes.py`
  - `src/apps/tests/test_monitor_routes.py`
  - `src/apps/tests/test_tutor_routes.py`

## Demo Procedure

1. Start the backend: `uvicorn src.apps.main:app --reload`
2. Open `/docs` for the Swagger UI.
3. Verify `/health` returns `200 OK`.
4. Run Phase 3A demos from [demo-guide.md](../testing/demo-guide.md): Demo 6 trailing stop, Demo 7 OCO, Demo 8 monitor, and Demo 9 tutor.

# Monitor Agent - TradingClaw Backend

## Phase 3A Scope

Phase 3A monitor behavior is deterministic and simulation-focused. It exposes runtime observability for the in-memory bot engine:

- current user's simulation counts
- current user's recent simulation alerts
- component health for `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`

No news crawling, FinBERT scoring, anomaly model, Gemini call, LangChain flow, LangGraph orchestration, or LLM fallback is part of Phase 3A monitor behavior.

## Explicitly Out of Scope

The following monitor-agent capabilities are future-phase context only:

- financial news aggregation
- fact scoring or sentiment scoring
- Isolation Forest anomaly detection
- Gemini or LLM-based summarization
- LangGraph agent orchestration
- persistent `news_articles`, `market_sentiment`, or `system_logs` writes
- WebSocket-driven automatic bot evaluation

If these topics appear in older architecture notes, treat them as future design, not the Phase 3A implementation contract.

## API Endpoints

All endpoints are registered under `/api/v1` and require Supabase JWT authentication:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/monitor/status` | Return simulation counts and component health |
| `GET /api/v1/monitor/alerts` | Return recent current-user simulation alerts |

## Status Response Contract

`GET /api/v1/monitor/status` returns:

- `total_simulations`
- `by_status.running`
- `by_status.triggered`
- `by_status.stopped`
- `components.bot_engine`
- `components.websocket_manager`
- `components.market_data_service`
- `components.backend`
- `timestamp`

Component values are simple deterministic strings such as `"healthy"` or `"unavailable"`.

## Alert Response Contract

`GET /api/v1/monitor/alerts` returns current-user simulation alerts only:

- ordered by `created_at` or timestamp descending
- `limit` query parameter supported
- default `limit` is 50
- alert payloads keep `"mode": "simulation"`

## Test References

- `src/apps/tests/api/test_monitor_routes.py`

Required checks include all component keys, empty status, populated status, alert ordering, default limit 50, explicit limit handling, no-auth rejection, and OpenAPI coverage for the Phase 3A monitor endpoints.

Implementation modules:

- `src/apps/services/monitor_service.py`
- `src/apps/api/routes/monitor.py`

## Demo Procedure

Use Demo 8 in `docs/backend/testing/demo-guide.md` to query monitor status and recent alerts after creating Phase 3A simulations.

# TradingClaw Backend Documentation

> **Source**: Migrated from `docs/api/` and `docs/architecture/` on 2026-05-23.

## Reading Order (New Developers)

1. **[Getting Started](getting-started.md)** — Local setup, env vars, running the backend
2. **[Architecture Overview](architecture/overview.md)** — System layers, component roles
3. **[Database Design](architecture/database-design.md)** — Tables, RLS, migrations
4. **[API Endpoints](api/endpoints.md)** — All HTTP routes
5. **[Data Contracts](api/data-contracts.md)** — Pydantic DTOs and enums
6. **[Environment Variables](deployment/environment-variables.md)** — Full config reference

## Current Feature Scope

The active backend now includes:

- Bot Engine: trailing stop and OCO simulations with optional Binance Testnet order execution.
- Background tick evaluation from WebSocketManager listeners.
- Binance Sandbox: Testnet-only candles, balances, and Spot Market or Limit orders.
- Gemini LLM calls: server-side tutor feedback, news summarization, and optional composite signal narration.
- LLM usage logging: request-scoped Gemini token and cost rows in `llm_token_logs`.
- Monitor Agent API: deterministic simulation status, recent alerts, and component health only.
- Tutor Agent API: rule-based `/tutor/explain` plus Gemini-backed `/tutor/feedback`.

Live trading remains disabled by default and is not unlocked by sandbox features.

## Feature Documentation Map

| Backend Feature | Documentation | Status |
| --- | --- | --- |
| FastAPI Core | [Architecture Overview](architecture/overview.md), [API Endpoints](api/endpoints.md) | Migrated |
| Supabase Auth / IAM | [Auth & IAM](services/auth-iam.md) | New |
| Database / Supabase | [Database Design](architecture/database-design.md) | Current schema plus provider purge and token log migration |
| ML Models | [ML Models](architecture/ml-models.md) | Future/planned models; Phase 3A deterministic only |
| Data Contracts / DTOs | [Data Contracts](api/data-contracts.md) | Current Phase 3A DTOs plus future contracts quarantined |
| Gemini LLM Usage | [Gemini LLM](api/llm-providers.md) | Server-side Gemini calls, token usage logging, and privacy contract |
| WebSocket Streaming | [WebSocket](api/websocket.md) | New |
| Bot Engine | [Bot Engine](services/bot-engine.md) | Background evaluation and optional sandbox execution |
| Order Execution | [Order Execution](services/order-execution.md) | Future/planned; out of scope for Phase 3A |
| Exchange Connectors | [Connectors](services/connectors.md) | New |
| Binance Sandbox | [Binance Sandbox](services/binance-sandbox.md) | Testnet-only sandbox |
| Agent APIs | [Agents Overview](services/agents/overview.md) | Phase 3A deterministic only; LangGraph is future/planned |
| Insight Agent (XAI) | [Insight Agent](services/agents/insight-agent.md) | Future/planned; out of scope for Phase 3A |
| Monitor Agent | [Monitor Agent](services/agents/monitor-agent.md) | Phase 3A deterministic status/alerts only |
| Tutor Agent | [Tutor Agent](services/agents/tutor-agent.md) | Rule-based explanations and Gemini-backed feedback |
| Deployment | [Deployment Guide](deployment/deployment-guide.md) | New |
| ML Service Deployment | [ML Service Deployment](deployment/ml-service-deployment.md) | New (VPS & Docker guide for Kronos/FinBERT/Isolation Forest) |
| Environment Config | [Environment Variables](deployment/environment-variables.md) | Consolidated |
| Testing Strategy | [Testing Strategy](testing/testing-strategy.md) | New |
| Feature Demos | [Demo Guide](testing/demo-guide.md) | New |

## Backlog Audit

The consolidated audit of completed specs, Spec 004 verification, and future backend backlog is maintained at [`specs/backlog-audit.md`](../../specs/backlog-audit.md).

## Cross-Cutting References

- **Non-Functional Requirements**: [`docs/nfr.md`](../nfr.md) (shared, not duplicated here)
- **Acceptance Scenarios**: [`docs/design/scenarios.md`](../design/scenarios.md) (shared)
- **Migration Log**: [migration-log.md](migration-log.md)
- **Full-Stack API Integration Verification**: [`specs/009-fullstack-api-integration/quickstart.md`](../../specs/009-fullstack-api-integration/quickstart.md)
- **Project-Wide Test Plan**: [`docs/testing/test-plan.md`](../testing/test-plan.md)
- **Frontend Testing Strategy**: [`docs/testing/frontend-testing.md`](../testing/frontend-testing.md)
- **Bruno API Collection Guide**: [`docs/testing/bruno-testing.md`](../testing/bruno-testing.md)

## Safety Notice

> **⚠️ Live trading is DISABLED by default** (`LIVE_TRADING_ENABLED=false`).
> See [Order Execution](services/order-execution.md) for the full guard chain required to enable live trading.
> Sandbox execution uses Binance Spot Testnet only and does not permit live trading.

## Validation

```bash
python -m pytest src/apps/tests/ -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

## Constitution Gates

- Backend code MUST live under `src/apps`.
- Database scripts MUST live under `src/db`.
- New code MUST NOT recreate `backend/app` or `backend/migrations`.
- Raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, and tokens MUST NOT appear in responses, logs, source code, docs, demos, or collections.
- Every backend feature MUST include comprehensive unit tests, FastAPI/OpenAPI documentation for HTTP endpoints, backend documentation updates, and a demo or minimal runnable example.

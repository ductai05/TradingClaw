# TradingClaw Backend Documentation

> **Source**: Migrated from `docs/api/` and `docs/architecture/` on 2026-05-23.
> For the legacy (pre-migration) originals, see [`docs/backend-legacy/`](../backend-legacy/README.md).

## Reading Order (New Developers)

1. **[Getting Started](getting-started.md)** — Local setup, env vars, running the backend
2. **[Architecture Overview](architecture/overview.md)** — System layers, component roles
3. **[Database Design](architecture/database-design.md)** — Tables, RLS, migrations
4. **[API Endpoints](api/endpoints.md)** — All HTTP routes
5. **[Data Contracts](api/data-contracts.md)** — Pydantic DTOs and enums
6. **[Environment Variables](deployment/environment-variables.md)** — Full config reference

## Current Phase 3A Scope

Phase 3A adds only in-memory bot simulation and deterministic agent-facing APIs:

- Bot Engine: trailing stop and OCO simulation alerts only.
- Monitor Agent API: deterministic simulation status, recent alerts, and component health only.
- Tutor Agent API: rule-based explanations only.

Phase 3A does not add real LLM provider integration, LangChain, LangGraph, Groq, real order execution, credential decryption, or database migrations.

## Feature Documentation Map

| Backend Feature | Documentation | Status |
| --- | --- | --- |
| FastAPI Core | [Architecture Overview](architecture/overview.md), [API Endpoints](api/endpoints.md) | Migrated |
| Supabase Auth / IAM | [Auth & IAM](services/auth-iam.md) | New |
| Database / Supabase | [Database Design](architecture/database-design.md) | Current Phase 1-2 schema plus Phase 3A no-migration boundary |
| ML Models | [ML Models](architecture/ml-models.md) | Future/planned models; Phase 3A deterministic only |
| Data Contracts / DTOs | [Data Contracts](api/data-contracts.md) | Current Phase 3A DTOs plus future contracts quarantined |
| LLM Provider Chain | [LLM Providers](api/llm-providers.md) | Future/planned; out of scope for Phase 3A |
| WebSocket Streaming | [WebSocket](api/websocket.md) | New |
| Bot Engine | [Bot Engine](services/bot-engine.md) | Phase 3A simulation-only |
| Order Execution | [Order Execution](services/order-execution.md) | Future/planned; out of scope for Phase 3A |
| Exchange Connectors | [Connectors](services/connectors.md) | New |
| Binance Sandbox | [Binance Sandbox](services/binance-sandbox.md) | Testnet-only sandbox |
| Agent APIs | [Agents Overview](services/agents/overview.md) | Phase 3A deterministic only; LangGraph is future/planned |
| Insight Agent (XAI) | [Insight Agent](services/agents/insight-agent.md) | Future/planned; out of scope for Phase 3A |
| Monitor Agent | [Monitor Agent](services/agents/monitor-agent.md) | Phase 3A deterministic status/alerts only |
| Tutor Agent | [Tutor Agent](services/agents/tutor-agent.md) | Phase 3A rule-based explanations only |
| Deployment | [Deployment Guide](deployment/deployment-guide.md) | New |
| Environment Config | [Environment Variables](deployment/environment-variables.md) | Consolidated |
| Testing Strategy | [Testing Strategy](testing/testing-strategy.md) | New |
| Feature Demos | [Demo Guide](testing/demo-guide.md) | New |

## Cross-Cutting References

- **Non-Functional Requirements**: [`docs/nfr.md`](../nfr.md) (shared, not duplicated here)
- **Acceptance Scenarios**: [`docs/design/scenarios.md`](../design/scenarios.md) (shared)
- **Migration Log**: [migration-log.md](migration-log.md)

## Safety Notice

> **⚠️ Live trading is DISABLED by default** (`LIVE_TRADING_ENABLED=false`).
> See [Order Execution](services/order-execution.md) for the full guard chain required to enable live trading.
> Phase 3A does not execute orders and does not decrypt exchange credentials.

## Constitution Gates

- Backend code MUST live under `src/apps`.
- Database scripts MUST live under `src/db`.
- New code MUST NOT recreate `backend/app` or `backend/migrations`.
- Raw API keys, secret keys, JWT secrets, Fernet keys, exchange credentials, and tokens MUST NOT appear in responses, logs, source code, docs, demos, or collections.
- Every backend feature MUST include comprehensive unit tests, FastAPI/OpenAPI documentation for HTTP endpoints, backend documentation updates, and a demo or minimal runnable example.

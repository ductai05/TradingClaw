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

## Feature Documentation Map

| Backend Feature | Documentation | Status |
| --- | --- | --- |
| FastAPI Core | [Architecture Overview](architecture/overview.md), [API Endpoints](api/endpoints.md) | Migrated |
| Supabase Auth / IAM | [Auth & IAM](services/auth-iam.md) | New |
| Database / Supabase | [Database Design](architecture/database-design.md) | Migrated |
| ML Models | [ML Models](architecture/ml-models.md) | Migrated |
| Data Contracts / DTOs | [Data Contracts](api/data-contracts.md) | Migrated |
| LLM Provider Chain | [LLM Providers](api/llm-providers.md) | Migrated |
| WebSocket Streaming | [WebSocket](api/websocket.md) | New |
| Bot Engine | [Bot Engine](services/bot-engine.md) | New |
| Order Execution | [Order Execution](services/order-execution.md) | New |
| Exchange Connectors | [Connectors](services/connectors.md) | New |
| LangGraph Agents | [Agents Overview](services/agents/overview.md) | New |
| Insight Agent (XAI) | [Insight Agent](services/agents/insight-agent.md) | New |
| Monitor Agent | [Monitor Agent](services/agents/monitor-agent.md) | New |
| Tutor Agent | [Tutor Agent](services/agents/tutor-agent.md) | New |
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

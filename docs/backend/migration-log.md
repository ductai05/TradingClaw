# Backend Documentation Migration Log

| Date | Source | Destination | Action | Transformations |
| --- | --- | --- | --- | --- |
| 2026-05-23 | `docs/api/backend-endpoints.md` | `docs/backend-legacy/api/backend-endpoints.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/api/data-contracts.md` | `docs/backend-legacy/api/data-contracts.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/api/llm-providers.md` | `docs/backend-legacy/api/llm-providers.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/architecture/overview.md` | `docs/backend-legacy/architecture/overview.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/architecture/database-design.md` | `docs/backend-legacy/architecture/database-design.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/architecture/ml-models.md` | `docs/backend-legacy/architecture/ml-models.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/specs/001-update-documentation/spec.md` | `docs/backend-legacy/specs/001-update-documentation/spec.md` | COPY | Archive header prepended |
| 2026-05-23 | `docs/architecture/database-design.md` | `docs/backend/architecture/database-design.md` | REWRITE | `backend/migrations/`→`src/db/`, `backend/app/schemas/`→`src/apps/schemas/`, `backend/tests/`→`src/apps/tests/`, `agent_results` marked legacy |
| 2026-05-23 | `docs/architecture/overview.md` | `docs/backend/architecture/overview.md` | REWRITE | "Next.js"→"Vite + React 19 + TypeScript", `src/apps/` note added, `src/db/` note added |
| 2026-05-23 | `docs/architecture/ml-models.md` | `docs/backend/architecture/ml-models.md` | REWRITE | Agent-to-service path mapping added |
| 2026-05-23 | `docs/api/backend-endpoints.md` | `docs/backend/api/endpoints.md` | REWRITE | Folder structure paths updated, PA2 SAD section removed, `agent_results` marked legacy |
| 2026-05-23 | `docs/api/data-contracts.md` | `docs/backend/api/data-contracts.md` | REWRITE | Broken `class-diagram.md` reference removed, database-design.md link updated |
| 2026-05-23 | `docs/api/llm-providers.md` | `docs/backend/api/llm-providers.md` | REWRITE | All `backend/app/core/llm/` paths updated to `src/apps/core/llm/`, `backend/.env.example`→`.env.example`, env values use placeholders |
| 2026-05-23 | — | `docs/backend/README.md` | NEW | Backend docs index with reading order and feature-to-doc map |
| 2026-05-23 | — | `docs/backend/getting-started.md` | NEW | Local dev setup guide |
| 2026-05-23 | — | `docs/backend/api/websocket.md` | NEW | WebSocket streaming protocol documentation |
| 2026-05-23 | — | `docs/backend/services/auth-iam.md` | NEW | Supabase Auth/IAM integration guide |
| 2026-05-23 | — | `docs/backend/services/bot-engine.md` | NEW | SmartOrderEngine documentation |
| 2026-05-23 | — | `docs/backend/services/order-execution.md` | NEW | Dry-run-first order execution with `LIVE_TRADING_ENABLED=false` default |
| 2026-05-23 | - | `docs/backend/services/connectors.md` | NEW | Exchange connector documentation |
| 2026-05-23 | — | `docs/backend/services/agents/overview.md` | NEW | LangGraph agent architecture overview |
| 2026-05-23 | — | `docs/backend/services/agents/insight-agent.md` | NEW | Insight Agent (XAI Signal Flow) |
| 2026-05-23 | — | `docs/backend/services/agents/monitor-agent.md` | NEW | Monitor Agent (news/sentiment/anomaly) |
| 2026-05-23 | — | `docs/backend/services/agents/tutor-agent.md` | NEW | Tutor Agent (behavioral coaching) |
| 2026-05-23 | — | `docs/backend/deployment/environment-variables.md` | NEW | Consolidated env var reference (19 variables) |
| 2026-05-23 | — | `docs/backend/deployment/deployment-guide.md` | NEW | Docker setup, Render config, health check |
| 2026-05-23 | — | `docs/backend/testing/testing-strategy.md` | NEW | Test pyramid, coverage requirements, fixture patterns |
| 2026-05-23 | — | `docs/backend/testing/demo-guide.md` | NEW | 8 per-feature demo scripts |
| 2026-05-23 | — | `docs/backend/migration-log.md` | NEW | This file |
| 2026-05-23 | — | `docs/backend-legacy/README.md` | NEW | Archive directory notice |
| 2026-07-08 | — | `docs/backend/services/agents/backtest-agent.md` | NEW | Backtest Agent — strategy simulation over historical candles, `backtest_results` migration 009, `/api/v1/backtest` endpoints |

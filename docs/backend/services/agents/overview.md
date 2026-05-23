# LangGraph Agent Architecture — TradingClaw Backend

## Purpose

AI agent orchestration via LangGraph for the Insight, Monitor, and Tutor agents. The `AgentOrchestrator` manages state, fault handling, and fallback across the LLM provider chain.

## Agent Types

| Agent | Scenario | Purpose |
| --- | --- | --- |
| **Insight** | SC-01 | XAI signals with explainability (Kronos forecast + SHAP/LIME + LLM synthesis) |
| **Monitor** | SC-02 | News aggregation, sentiment monitoring, anomaly detection |
| **Tutor** | SC-07 | Behavioral coaching, FOMO/revenge detection, periodic reports |

## Agent ↔ Backend Communication Flow

```
Frontend request → FastAPI route → AgentOrchestrator
    ↓
AgentOrchestrator selects agent → LangGraph state machine
    ↓
Agent prepares prompt + context → ILLMProvider chain
    ↓
LLM response → Agent processes output → Typed output table
    ↓
Response returned to frontend with llm metadata
```

## `AgentOrchestrator` Role

- **State management**: LangGraph manages agent execution state, enabling multi-step workflows
- **Fault handling**: Automatic fallback through the LLM provider chain (Groq → OpenRouter → Gemini → OpenAI → rule-based)
- **Cost governance**: Every agent call logs to `api_usage_logs` with provider, tokens, and cost

## Agent Output Persistence

> **⚠️ Do NOT use the legacy `agent_results` table for new code.**

New agent outputs are persisted to typed tables via the typed agent-outputs endpoints:

```
POST /api/v1/agent-outputs/{insight|monitor|tutor|backtest|riskguard}
GET  /api/v1/agent-outputs/{insight|monitor|tutor|backtest|riskguard}
```

Each agent type has its own output schema, enabling structured queries and type-safe frontend consumption.

## Cost Governance Integration

Every LLM call (including cached calls with `cost=0`) writes to `api_usage_logs`:

- `provider`, `model`, `prompt_tokens`, `completion_tokens`, `estimated_cost_usd`
- `QuotaService` enforces per-agent monthly budgets via `quota_config`
- At 80% budget: `downgrade` (switch to cheaper model)
- At 100% budget: `block` (use rule-based only)

## Configuration

| Variable | Purpose |
| --- | --- |
| `LLM_DEFAULT_PROVIDER` | Primary LLM provider (default: `groq`) |
| `LLM_TOTAL_TIMEOUT_S` | Total chain wall-clock cap (default: `6.0`) |
| `LLM_MONTHLY_BUDGET_USD` | Monthly LLM budget threshold |

## Unit Test References

- `src/apps/tests/test_agent_orchestrator.py`
- `src/apps/tests/test_agent_outputs.py`
- `src/apps/tests/test_fallback_chain.py`

## Demo Procedure

1. Start the backend with valid LLM API keys
2. Call an insight agent endpoint → verify signal + explanation generated
3. Check `api_usage_logs` → verify cost tracking entry
4. Simulate Groq failure → verify transparent fallback to OpenRouter
5. Check `system_logs` → verify fallback audit entry
6. Check agent output via `GET /api/v1/agent-outputs/insight`

# Insight Agent (XAI Signal Flow) — TradingClaw Backend

## Purpose

Transparent AI trading signals with explainability (SC-01). Combines Kronos price forecasting, SHAP/LIME feature analysis, and LLM synthesis to produce actionable signals with human-readable explanations.

## Pipeline

```
Market OHLCV data → Kronos forecast → SHAP/LIME feature importance
    ↓
Feature importance + forecast → LLM synthesis (Groq primary)
    ↓
Signal (BUY/SELL/HOLD) + Explanation → signals + signal_explanations tables
```

## Data Flow

| Step | Input | Output | Storage |
| --- | --- | --- | --- |
| 1. Forecast | OHLCV history | `PredictionResult` | In-memory |
| 2. XAI | `PredictionResult` | `FeatureImportance[]` | In-memory |
| 3. LLM synthesis | Features + forecast | Signal + explanation text | `signals` + `signal_explanations` |

## LLM Prompt Routing

- **Primary**: Groq (`llama-3.1-70b-versatile`)
- **Max output tokens**: 384
- **Output format**: Structured JSON

```json
{
  "summary": "BTC shows bullish momentum...",
  "drivers": ["RSI oversold recovery", "Positive sentiment shift"],
  "risk_warnings": ["Volume declining", "Resistance at $68,000"]
}
```

## Degradation Behavior

When all LLM providers fail:

- **SHAP-only mode**: Feature importance is returned without LLM synthesis
- `degraded: true` is set in the response metadata
- Frontend shows "AI maintenance in progress" banner (SC-09)

## Conflict Handling

When bullish and bearish signals coexist (e.g., Kronos says BUY but sentiment is negative):

- Both signals are presented transparently to the user
- No automatic resolution — the user makes the final decision
- Conflict is noted in the explanation text

## Unit Test References

- `src/apps/tests/test_insight_agent.py`
- `src/apps/tests/test_signal_generation.py`
- `src/apps/tests/test_xai_explanations.py`

## Demo Procedure

1. Load sample BTC/USDT OHLCV data
2. Trigger insight analysis: `POST /api/v1/agent-outputs/insight`
3. Verify signal generated in `signals` table
4. Verify explanation generated in `signal_explanations` table
5. Check the response contains `summary`, `drivers`, and `risk_warnings`
6. Simulate LLM failure → verify SHAP-only degradation

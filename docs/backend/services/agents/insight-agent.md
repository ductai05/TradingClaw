# Insight Agent (XAI Signal Flow) - Future Scope

## Status

Insight signal generation is future/planned backend scope. It is not part of Phase 3A.

Phase 3A does not implement:

- Insight Agent endpoints
- Kronos forecasting
- SHAP/LIME feature analysis
- LLM synthesis
- Groq or other LLM provider calls
- `signals` or `signal_explanations` writes
- prompt routing
- LLM degradation behavior

For current Phase 3A agent-facing behavior, use:

- [Monitor Agent](monitor-agent.md)
- [Tutor Agent](tutor-agent.md)
- [Agents Overview](overview.md)

## Future / Planned Pipeline

A future Insight Agent may combine forecasting, explainability, and synthesis:

```text
Market OHLCV data
  -> Kronos forecast
  -> SHAP/LIME feature importance
  -> future LLM or rule-based synthesis
  -> signal and explanation output
```

Future signal generation requires a separate spec, dependency audit, tests, persistence design, and demo before implementation.

## Future LLM Prompt Routing

Future Insight work may use:

- Groq or another configured provider
- structured JSON output
- degradation to SHAP-only or rule-based output if providers fail

This is not current Phase 3A behavior.

## Unit Test References

Future/planned only:

- `src/apps/tests/test_insight_agent.py`
- `src/apps/tests/test_signal_generation.py`
- `src/apps/tests/test_xai_explanations.py`

Phase 3A tests are listed in [testing-strategy.md](../../testing/testing-strategy.md).

## Demo Procedure

No Insight Agent demo applies to Phase 3A. Use [demo-guide.md](../../testing/demo-guide.md) Demo 6-9 for Phase 3A simulation, monitor, and tutor flows.

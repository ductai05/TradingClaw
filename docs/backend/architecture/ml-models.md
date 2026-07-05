# ML Models Design - TradingClaw Backend

> **Source**: Migrated from `docs/architecture/ml-models.md` on 2026-05-23 and reconciled for Phase 3A.

## Current Phase 3A Model Boundary

Phase 3A is in-memory, simulation-only, rule-based/deterministic, no real orders, no LLM providers, no LangChain/LangGraph/Groq, no credential decryption, and no DB migrations.

Phase 3A does not integrate:

- Llama-3
- Groq
- OpenAI
- OpenRouter
- Gemini
- LangChain
- LangGraph
- Kronos forecasting
- FinBERT sentiment scoring
- Isolation Forest anomaly detection
- prompt-engineered LLM coaching

## Current Phase 3A Behavior

### Bot Engine

The Phase 3A Bot Engine uses deterministic Python logic for:

- trailing stop simulation
- OCO simulation
- simulation alert generation

It uses manual REST tick input and in-memory state only. It does not place or simulate exchange orders.

### Monitor Agent API

The Phase 3A Monitor Agent API is deterministic/status-oriented only. It reports:

- current user's simulation counts
- current user's recent simulation alerts
- component health for `bot_engine`, `websocket_manager`, `market_data_service`, and `backend`

It does not crawl news, run FinBERT, run anomaly detection, call LLM providers, or use LangGraph.

### Tutor Agent API

The Phase 3A Tutor Agent API is rule-based. It renders local explanation templates for:

- `trailing_stop`
- `oco`
- `alert`
- `limitations`

It does not use Llama-3, Groq, OpenAI, LangChain, LangGraph, prompt chains, trading-history coaching, FOMO detection, or behavioral reports.

## Future LLM Architecture - Not Implemented in Phase 3A

The following models and workflows are future/planned architecture only. They require separate specs, dependency review, safety review, tests, and demos before implementation.

| Future model or workflow | Planned use | Phase 3A status |
| --- | --- | --- |
| Kronos-Base | Future price forecasting and XAI signal inputs. | Not implemented in Phase 3A. See [ML Service Deployment](../deployment/ml-service-deployment.md) for VPS/Docker setup. |
| FinBERT | Future news sentiment classification. | Not implemented in Phase 3A. See [ML Service Deployment](../deployment/ml-service-deployment.md) for VPS/Docker setup. |
| Llama-3 or other LLMs | Future explanation synthesis or behavioral coaching. | Not implemented in Phase 3A. |
| Isolation Forest | Behavioral anomaly detection (FOMO / revenge / overtrading) powering RiskGuard. | **Implemented** — see the [Model Evaluation doc](../../document/SE4AI%20Model%20Evaluation%20-%20Isolation%20Forest.docx) (PA4) and figures under [`docs/evaluation/isolation-forest/`](../../evaluation/isolation-forest/). Static-weight model trained by `src/ml/train_isolation_forest.py`, served via the ML micro-service; gated pre-order in `binance_sandbox.py`. |
| LangChain / LangGraph orchestration | Future multi-step agent runtime. | Not implemented in Phase 3A. |

### Future LLM Reasoning / Coaching

Future tutor or XAI phases may use an LLM to combine numerical forecasts, feature importance, market sentiment, or user trading history into natural-language explanations. That behavior is explicitly out of scope for Phase 3A.

Phase 3A Tutor explanations must remain deterministic templates and must not call any LLM provider.

### Future Model Ensemble

A later architecture may combine:

- Kronos for numerical forecasts
- FinBERT for market sentiment
- an LLM for explanatory synthesis
- Isolation Forest for anomaly detection

This ensemble is planned/future context only. It must not be used as implementation authority for Phase 3A.

## Unit Test References

Current Phase 3A model/logic tests:

- `src/apps/tests/services/test_bot_engine.py`
- `src/apps/tests/services/test_simulation_store.py`
- `src/apps/tests/api/test_monitor_routes.py`
- `src/apps/tests/api/test_tutor_routes.py`

Future/planned model tests such as `test_kronos_predictor.py`, `test_finbert_sentiment.py`, `test_isolation_forest.py`, or LLM provider tests do not apply to Phase 3A.

## Demo Procedure

No ML model demo applies to Phase 3A. Use [demo-guide.md](../testing/demo-guide.md) Demo 6-9 for in-memory bot simulation, monitor, and tutor flows.

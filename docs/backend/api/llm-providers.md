# LLM Provider Integration - Future Scope

> **Source**: Migrated from `docs/api/llm-providers.md` on 2026-05-23 and quarantined as future/planned architecture for Phase 3A.

## Status

LLM provider integration is not current Phase 3A behavior.

Phase 3A does not use:

- LangChain
- LangGraph
- Groq
- OpenRouter
- Gemini
- OpenAI
- `ILLMProvider`
- `AgentOrchestrator`
- `FallbackManager`
- semantic cache
- LLM quota/cost governance
- LLM prompt templates

Phase 3A Tutor explanations are deterministic local templates. Phase 3A Monitor behavior is deterministic status and alert reporting. Phase 3A adds no LLM dependencies and requires no LLM API keys.

## Future / Planned Contract

The sections below describe a possible future LLM provider contract. They must not be used as implementation authority for Phase 3A.

### Provider Chain

Future LLM work may use the following fallback order:

```text
1. GroqProvider        (primary)   - model: llama-3.1-70b-versatile
2. OpenRouterProvider  (fallback)  - model: meta-llama/llama-3.1-70b-instruct
3. GeminiProvider      (fallback)  - model: gemini-1.5-flash
4. OpenAIProvider      (fallback)  - model: gpt-4o-mini
5. RuleBasedProvider   (terminal)  - deterministic templates, no external call
```

Future orchestration may skip a provider after HTTP 429, 5xx, network errors, provider latency timeout, quota block, or schema validation failure.

### Interface Sketch

```python
class ILLMProvider(Protocol):
    name: str
    model: str

    async def complete(
        self,
        prompt: str,
        *,
        context: str | None = None,
        max_tokens: int = 512,
        temperature: float = 0.2,
        response_schema: dict | None = None,
        timeout_s: float,
    ) -> LLMResult: ...
```

This interface is future/planned only. It is not required by Phase 3A.

### Future Environment Variables

Future LLM phases may use:

```env
GROQ_API_KEY=<your-groq-api-key>
OPENROUTER_API_KEY=<your-openrouter-api-key>
GEMINI_API_KEY=<your-gemini-api-key>
OPENAI_API_KEY=<your-openai-api-key>
LLM_DEFAULT_PROVIDER=groq
LLM_TOTAL_TIMEOUT_S=6.0
LLM_MONTHLY_BUDGET_USD=200
```

These variables are not required by Phase 3A.

### Future Testing Strategy

Future LLM phases may add:

- recorded provider cassette tests
- fake-provider fallback tests
- `LLMResult` contract tests
- provider failure chaos tests
- cost governance tests

These tests do not apply to Phase 3A.

## Phase 3A References

Use these current documents for Phase 3A:

- [Architecture Overview](../architecture/overview.md)
- [Monitor Agent](../services/agents/monitor-agent.md)
- [Tutor Agent](../services/agents/tutor-agent.md)
- [Testing Strategy](../testing/testing-strategy.md)

# LLM Provider Integration — TradingClaw

This document is the implementation contract for every LLM call in TradingClaw. It maps the `ILLMProvider`, `AgentOrchestrator`, and `FallbackManager` classes from `docs/architecture/class-diagram.md` to concrete external services, defines the call shape, the fallback chain, the cost & cache controls (SC‑10), and the failure semantics (SC‑09).

Decision (v1, fixed in `docs/architecture/overview.md`): **external‑only LLMs**, with **Groq** as the primary endpoint for Llama‑3 inference and three fallbacks. No self‑hosted models.

## 1. Provider chain (fixed order)

```text
1. GroqProvider        (primary)   — model: llama-3.1-70b-versatile
2. OpenRouterProvider  (fallback)  — model: meta-llama/llama-3.1-70b-instruct
3. GeminiProvider      (fallback)  — model: gemini-1.5-flash
4. OpenAIProvider      (fallback)  — model: gpt-4o-mini
5. RuleBasedProvider   (terminal)  — deterministic templates, no external call
```

`AgentOrchestrator.completeWithFallback(prompt, context?)` walks this list in order. A provider is *exhausted* and skipped for the rest of the request if any of the following hold:

- HTTP 429, 5xx, network/DNS error.
- Wall‑clock latency exceeds the provider's per‑attempt budget (table below).
- Quota service marks it as `block`ed for the current month.
- The response fails JSON schema validation when structured output is required.

Each fallback transition writes one row to `system_logs` (see schema in `backend/migrations/002_v1_schema.sql`):

```json
{
  "service": "agent_orchestrator",
  "error_type": "PROVIDER_TIMEOUT|HTTP_5XX|HTTP_429|QUOTA_BLOCK|SCHEMA_FAIL",
  "fallback_chain": ["groq", "openrouter"],
  "resolved_by": "openrouter",
  "request_id": "uuid",
  "agent_name": "insight",
  "latency_ms": 4321
}
```

## 2. Per‑attempt budgets and total wall‑clock cap

| Provider | Connect timeout | Read timeout | Max retries |
| --- | --- | --- | --- |
| Groq | 0.5 s | 3.0 s | 0 |
| OpenRouter | 1.0 s | 4.0 s | 0 |
| Gemini | 1.0 s | 4.0 s | 0 |
| OpenAI | 1.0 s | 4.0 s | 0 |
| Rule‑based | n/a | n/a | n/a |

Total chain wall‑clock is capped at **6.0 s** per request (NFR‑P‑05). The orchestrator aborts and returns the rule‑based response if remaining budget is too small to attempt the next provider.

## 3. Interface

```python
# backend/app/core/llm/interface.py
class ILLMProvider(Protocol):
    name: str            # "groq" | "openrouter" | "gemini" | "openai" | "rule_based"
    model: str

    async def complete(
        self,
        prompt: str,
        *,
        context: str | None = None,
        max_tokens: int = 512,
        temperature: float = 0.2,
        response_schema: dict | None = None,   # JSON Schema, optional
        timeout_s: float,
    ) -> LLMResult: ...
```

```python
class LLMResult(BaseModel):
    text: str
    model: str
    provider: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: Decimal
    request_id: str
    latency_ms: int
    cache_hit: bool = False
```

`AgentOrchestrator` always returns an `LLMResult`; if the entire chain falls back to rule‑based, `provider="rule_based"`, `estimated_cost_usd=0` and a warning header `X-TradingClaw-LLM-Degraded: true` is set on the originating HTTP response.

## 4. Concrete provider configuration

All providers use HTTPS REST. No SDKs are required (keeps cold‑start fast).

### 4.1 Groq

- Base URL: `https://api.groq.com/openai/v1`
- Endpoint: `POST /chat/completions` (OpenAI‑compatible)
- Auth: `Authorization: Bearer ${GROQ_API_KEY}`
- Default model: `llama-3.1-70b-versatile` (cheap, fast). Configurable per agent.
- Pricing (used by `QuotaService` for `estimated_cost_usd`):
  - Input  $0.59 / 1M tokens
  - Output $0.79 / 1M tokens

### 4.2 OpenRouter

- Base URL: `https://openrouter.ai/api/v1`
- Endpoint: `POST /chat/completions`
- Auth: `Authorization: Bearer ${OPENROUTER_API_KEY}`, `HTTP-Referer: ${PUBLIC_APP_URL}`, `X-Title: TradingClaw`
- Default model: `meta-llama/llama-3.1-70b-instruct`
- Pricing pulled live from OpenRouter `/models` once per day; cached in `quota_config.metadata`.

### 4.3 Gemini

- Base URL: `https://generativelanguage.googleapis.com/v1beta`
- Endpoint: `POST /models/{model}:generateContent?key=${GEMINI_API_KEY}`
- Default model: `gemini-1.5-flash`
- Pricing:
  - Input  $0.075 / 1M tokens (text ≤128k)
  - Output $0.30 / 1M tokens

### 4.4 OpenAI

- Base URL: `https://api.openai.com/v1`
- Endpoint: `POST /chat/completions`
- Auth: `Authorization: Bearer ${OPENAI_API_KEY}`
- Default model: `gpt-4o-mini`
- Pricing:
  - Input  $0.15 / 1M tokens
  - Output $0.60 / 1M tokens

### 4.5 Rule‑based terminal provider

Implemented in `backend/app/core/llm/rule_based.py`. Returns deterministic templated text based on the agent context (e.g. for `insight`, returns the SHAP top‑3 features formatted as a sentence; for `tutor`, returns a generic encouragement). Always succeeds, always free.

## 5. Per‑agent prompt routing

| Agent | Primary | Allowed fallbacks | Max output tokens | Notes |
| --- | --- | --- | --- | --- |
| `insight` (SC‑01) | Groq | OpenRouter → Gemini → OpenAI → rule | 384 | Requires structured JSON output: `{"summary": str, "drivers": str[], "risk_warnings": str[]}`. |
| `news` (SC‑02 dedup + summary) | Groq | OpenRouter → Gemini → OpenAI → rule | 256 | Batch up to 5 articles per call. |
| `tutor` (SC‑07) | Groq | OpenRouter → Gemini → OpenAI → rule | 512 | Prompt must include only the user's own data; no cross‑user leakage. |
| `monitor` (SC‑02 alerts) | Rule‑based first; LLM only if rule‑based emits "needs_llm" | Groq → Rest | 128 | Cost‑critical: never auto‑escalate without rule‑based pre‑filter. |

Prompts live in `backend/app/core/llm/prompts/` as version‑pinned Jinja templates. Each template carries a `prompt_version` string that is logged to `api_usage_logs.metadata`.

## 6. Semantic cache (SC‑10)

`AgentOrchestrator` consults `semantic_cache` before invoking any provider.

Cache key:

```text
query_hash = sha256(
    json.dumps({
        "agent": agent_name,
        "model": "*",                 # cache shared across models within an agent
        "prompt_version": "...",
        "normalized_prompt": normalize(prompt),
        "context_keys": stable_subset(context),
    })
)
```

`normalize`:
1. Lowercase, collapse whitespace.
2. Replace numbers with `<NUM>` so price drift doesn't bust the cache.
3. Replace ISO timestamps with `<TS>` truncated to the hour.

TTL defaults to 1 h (`insight`), 6 h (`news`), 24 h (`tutor`), overridable in `quota_config.metadata.cache_ttl_seconds_by_agent`.

On hit:
- Increment `semantic_cache.metadata.hit_count`.
- Return `LLMResult(cache_hit=true, estimated_cost_usd=0)`.
- Still write a free row to `api_usage_logs` so cost dashboards can show savings.

## 7. Quota & cost governance (SC‑10)

`QuotaService.recordUsage(entry)` runs after every non‑cache call and:

1. Inserts an `api_usage_logs` row.
2. Sums the user's and the agent's spend for the current month.
3. Compares against `quota_config.monthly_budget_usd` thresholds:
   - `< soft_limit_pct` → return `allow`.
   - `>= soft_limit_pct and < hard_limit_pct` → return `downgrade` (orchestrator switches to cheaper model in `agent.fallback_models`).
   - `>= hard_limit_pct` → return `block` (orchestrator skips the provider for this user/agent).

The frontend Admin Cost Dashboard reads `GET /api/v1/admin/llm-usage/summary` and renders cost per agent / per user / per provider.

## 8. Error contract surfaced to API consumers

When a controller calls the orchestrator, it never raises a provider error. It returns:

```json
{
  "data": { ... },
  "meta": {
    "llm": {
      "provider": "openrouter",
      "model": "meta-llama/llama-3.1-70b-instruct",
      "fallback_chain": ["groq"],
      "cache_hit": false,
      "degraded": false
    }
  }
}
```

`degraded: true` means the rule‑based provider answered; the frontend shows the *"AI maintenance in progress"* banner referenced in SC‑09.

## 9. Environment variables

Add the following to `backend/.env.example` and Render/Vercel secrets:

```env
GROQ_API_KEY=
OPENROUTER_API_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
LLM_DEFAULT_PROVIDER=groq
LLM_TOTAL_TIMEOUT_S=6.0
LLM_MONTHLY_BUDGET_USD=200
```

## 10. Testing strategy

| Level | Test |
| --- | --- |
| Unit | Each `ILLMProvider` implementation against a recorded VCR cassette; cost computation given fixed token counts. |
| Integration | `AgentOrchestrator` with a fake provider that yields configurable errors, asserting the chain progresses correctly and `system_logs` is written. |
| Contract | `LLMResult` JSON schema validated against frontend's generated types. |
| Chaos | Kill Groq mid‑request; expect transparent fallback to OpenRouter and a `degraded: false` response (Groq error is internal). |
| Cost | Replay 24 h of fixtures and assert monthly spend stays within budget at the configured cache hit ratio. |

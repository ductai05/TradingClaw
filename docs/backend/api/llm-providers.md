# Gemini LLM Usage

## Scope

Gemini is the only active backend LLM transport. Browser users do not enter LLM
API keys, and the frontend must not define `VITE_GEMINI_*` or other
browser-exposed LLM provider variables.

The active backend records token usage for outbound Gemini calls through a
request-scoped collector and FastAPI middleware. The Gemini client reports usage
after receiving Gemini responses. The middleware binds the authenticated user
when available and writes sanitized ledger rows to the database.

Server-side configuration:

- `GEMINI_API_KEY` and/or `GEMINI_API_KEYS` (parsed, merged, deduplicated, and rotated in a Round Robin fashion)
- `GEMINI_LLM_MODEL`
- `GEMINI_LLM_TIMEOUT_SECONDS`

## Database Table

`public.llm_token_logs` contains:

| Column | Purpose |
| --- | --- |
| `id` | Log row identifier |
| `user_id` | Authenticated user when available |
| `model_name` | Provider model name |
| `prompt_tokens` | Input token count |
| `completion_tokens` | Output token count |
| `total_tokens` | Sum of input and output tokens |
| `cost` | Calculated cost in USD |
| `timestamp` | Write time |

Prompt text, completion text, API keys, signed payloads, and exchange
credentials are forbidden in this table.

## Middleware Contract

Gemini client code should call:

```python
record_llm_usage(
    model_name="gemini-2.5-flash",
    prompt_tokens=100,
    completion_tokens=50,
)
```

Persistence failures are logged as sanitized operational errors and must not
change the user-facing response.

Cost calculation uses `LLM_DEFAULT_INPUT_COST_PER_1M` and
`LLM_DEFAULT_OUTPUT_COST_PER_1M`. No OpenAI, OpenRouter, Groq, or
user-managed provider model pricing is hardcoded.

## Tests

- `src/apps/tests/services/test_gemini_llm_client.py`
- `src/apps/tests/services/test_llm_token_logging_service.py`
- `src/apps/tests/security/test_secret_hygiene.py`
- `src/apps/tests/db/test_provider_purge_migration.py`

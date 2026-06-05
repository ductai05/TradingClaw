# LLM Usage Logging

## Scope

The active backend records token usage for outbound LLM provider calls through a
request-scoped collector and FastAPI middleware. Provider adapters report usage
after receiving provider responses. The middleware binds the authenticated user
when available and writes sanitized ledger rows to the database.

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

Provider adapters should call:

```python
record_llm_usage(
    model_name="llama-3.1-70b-versatile",
    prompt_tokens=100,
    completion_tokens=50,
)
```

Persistence failures are logged as sanitized operational errors and must not
change the user-facing response.

## Tests

- `src/apps/tests/services/test_llm_usage_logging.py`
- `src/apps/tests/db/test_provider_purge_migration.py`

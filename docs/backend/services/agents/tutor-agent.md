# Tutor Agent - TradingClaw Backend

## Phase 3A Scope

Phase 3A tutor behavior is deterministic and rule-based. It explains the Phase 3A bot simulation features without calling any LLM provider.

Supported topics:

- `trailing_stop`
- `oco`
- `alert`
- `limitations`

The tutor service uses local string templates and current in-memory simulation/alert data only.

## Explicitly Out of Scope For `/tutor/explain`

The following capabilities are not part of `/tutor/explain`:

- Groq, OpenRouter, OpenAI, or any user-managed LLM provider call
- LangChain or LangGraph orchestration
- prompt construction from trading history
- FOMO detection, revenge-trading detection, or overtrading analysis
- persistent tutor reports, psychology logs, or trade-journal tables
- cross-user comparison or cross-user aggregation

Gemini-backed journal and market feedback is documented separately in Phase 3B
below. If older architecture notes describe multi-provider fallback chains, treat
them as superseded by the backend-only Gemini decision.

## API Endpoint

`POST /api/v1/tutor/explain` requires Supabase JWT authentication and accepts:

```json
{
  "topic": "trailing_stop",
  "alert_id": null
}
```

## Owner-Scoped Alert Explanations

When `topic` is `alert`, the tutor must resolve the alert through the current authenticated user's ownership scope:

- use the JWT-derived `user_id`
- find the alert only through simulations owned by that user
- never fetch an alert globally by `alert_id` alone
- return 404/not found when the alert does not exist for the current user
- return the same 404/not found for another user's valid alert ID, avoiding an existence leak

The response must not use 403 for cross-user alert IDs because that would reveal the alert exists.

## Explanation Content

Topic explanations should be plain-language but deterministic:

- `trailing_stop`: entry price, peak price, trailing distance, trigger condition, alert behavior
- `oco`: take-profit threshold, stop-loss threshold, one-cancels-other behavior
- `alert`: current user's specific alert parameters and trigger reason
- `limitations`: simulation-only mode, no real orders, in-memory state lost on restart

## Test References

- `src/apps/tests/api/test_tutor_routes.py`

Required checks include supported topics, unknown-topic 400, missing alert ID 422, alert-not-found 404, cross-user alert 404, no-auth rejection, and a lightweight response-time smoke check.

Implementation modules:

- `src/apps/services/tutor_service.py`
- `src/apps/api/routes/tutor.py`

## Phase 3B: Gemini-Backed Tutor Feedback

`POST /api/v1/tutor/feedback` extends the tutor with a Gemini-backed surface for two
frontend features that previously (incorrectly) posted to `/tutor/explain`:

- `journal_feedback` — behavioral coaching for a journal trade note.
- `market_analysis` — a lightweight AI read on a symbol's current context.

Request (Supabase JWT required):

```json
{
  "context": "journal_feedback",
  "symbol": "BTCUSDT",
  "emotion": "greedy",
  "outcome": "loss",
  "trade_type": "long",
  "notes": "Chased the pump after the breakout.",
  "pnl": -120.5
}
```

```json
{ "context": "market_analysis", "symbol": "BTCUSDT" }
```

Behavior and contract:

- LLM transport uses only backend `GEMINI_API_KEY` or `GEMINI_API_KEYS` plus
  `GEMINI_LLM_MODEL`. Users do not provide LLM API keys in the browser.
- When Gemini is not configured, or the upstream call fails/times out, the
  endpoint returns a deterministic fallback with `generated_via: "fallback"`.
- Raw journal `notes` are used only to build the outbound prompt. They are never
  logged and never echoed back in the response.
- `market_analysis` responses include a sanitized `signal`
  (`Bullish` | `Bearish` | `Neutral`).
- Every response carries `advisory: "not_trading_advice"`.

Implementation modules:

- `src/apps/schemas/tutor.py`
- `src/apps/services/tutor_feedback_service.py`
- `src/apps/api/routes/tutor.py`

Test references:

- `src/apps/tests/services/test_tutor_feedback_service.py`
- `src/apps/tests/api/test_tutor_feedback_routes.py`

### Demo (curl)

```bash
# Journal coaching (falls back to deterministic guidance without a Gemini key)
curl -sX POST http://127.0.0.1:8000/api/v1/tutor/feedback \
  -H "Authorization: Bearer $SUPABASE_JWT" -H "Content-Type: application/json" \
  -d '{"context":"journal_feedback","symbol":"BTCUSDT","emotion":"greedy","outcome":"loss","notes":"Chased the pump."}'

# Market analysis for a symbol
curl -sX POST http://127.0.0.1:8000/api/v1/tutor/feedback \
  -H "Authorization: Bearer $SUPABASE_JWT" -H "Content-Type: application/json" \
  -d '{"context":"market_analysis","symbol":"BTCUSDT"}'
```

## Demo Procedure (Phase 3A)

Use Demo 9 in `docs/backend/testing/demo-guide.md` to request topic explanations and an alert-specific explanation.

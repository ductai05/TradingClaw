# Tutor Agent — TradingClaw Backend

## Purpose

Behavioral coaching and trading psychology analysis (SC-07). Detects FOMO, revenge trading, and overtrading patterns, then generates personalized coaching reports.

## Periodic Analysis

- **Scan period**: 7-day rolling window
- **Frequency**: On-demand or scheduled (configurable)
- **Input**: User's trading history, order patterns, portfolio changes
- **Output**: `TutorReport` with detected behavior patterns and coaching summary

## Real-Time Intervention

| Trigger | Condition | Action |
| --- | --- | --- |
| Consecutive losses | 3+ consecutive losing trades | Warning notification |
| FOMO detection | Rapid buy after price spike | Psychology flag |
| Revenge trading | Large position after loss | Psychology flag |
| Overtrading | >N trades in short window | Psychology flag |

## LLM Prompt Routing

- **Primary**: Groq (`llama-3.1-70b-versatile`)
- **Max output tokens**: 512
- **Privacy**: Prompts include **only the user's own data** — no cross-user leakage

The prompt template includes:
- User's recent trade summary (wins/losses/sizes)
- Detected behavior patterns
- Historical coaching context (if available)

## Privacy Guarantees

> **⚠️ Critical**: The tutor agent MUST never include data from other users in prompts.

- All queries are scoped by `user_id`
- LLM prompts are constructed from the authenticated user's data only
- No cross-user aggregation or comparison in prompt context

## Data Flow (v2 tables — deferred)

| Table | Purpose | Status |
| --- | --- | --- |
| `trade_journals` | User's trade diary entries | Deferred to v2 (`004_tutor.sql`) |
| `user_psychology_logs` | Detected behavioral flags | Deferred to v2 (`004_tutor.sql`) |
| `tutor_reports` | Generated coaching reports | Deferred to v2 (`004_tutor.sql`) |

Until v2 tables are created, tutor outputs are stored via the generic typed agent-outputs endpoint:
`POST /api/v1/agent-outputs/tutor`

## Unit Test References

- `src/apps/tests/test_tutor_agent.py`
- `src/apps/tests/test_behavior_detection.py`
- `src/apps/tests/test_psychology_flags.py`

## Demo Procedure

1. Create a user with 5+ historical trades (mix of wins and losses)
2. Include 3 consecutive losses in the trade history
3. Trigger tutor analysis: `POST /api/v1/agent-outputs/tutor`
4. Verify the report detects the consecutive loss pattern
5. Verify the coaching summary mentions risk management
6. Verify no other user's data appears in the response

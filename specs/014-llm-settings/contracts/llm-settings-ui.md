# Contract: AI / LLM Settings UI

## Route

- Path: `/settings`
- Tab query: `/settings?tab=llm`
- Navigation label: `AI / LLM`
- Icon: lucide `Brain`

## Provider Configuration

Required controls:

- Provider dropdown with OpenAI, Anthropic, Google AI, Groq, Local / Ollama
- API key input with `type="password"`
- Provider-specific model selector
- Temperature slider or range control from `0.0` to `2.0`
- Maximum tokens numeric input
- Save / Update button
- Test Connection button, disabled or TODO-marked when no backend endpoint exists

Credential save boundary:

- Helper: `src/web/src/features/settings/llm-api.ts`
- Uses shared `api` client only
- Intended request shape to existing endpoint:

```ts
PUT /api/v1/credentials/{provider}
{
  api_key: string,
  secret_key: string,
  key_label: string
}
```

Current backend gap:

- Existing backend accepts only `binance` and `binance_testnet`
- LLM providers should surface unsupported status
- UI must not store real provider secrets locally

## Usage Limits

Required controls:

- Limit type: Per Hour, Per Day, Per Month, Per Year, Unlimited
- Budget amount input in USD
- Soft limit percentage control
- Hard limit percentage control
- Current limit summary

Behavior:

- Unlimited mode makes budget enforcement visibly inactive
- Hard limit must not be lower than soft limit

## Usage Dashboard

Required cards:

- Total Spent
- Remaining Budget
- Total Requests
- Total Tokens

Required visualization:

- Budget utilization progress
- Green under 70 percent
- Yellow from 70 percent through 90 percent
- Red above 90 percent
- Manual refresh button
- No polling

## Usage Log

Columns:

- Timestamp
- Model
- Agent
- Prompt Tokens
- Completion Tokens
- Total Tokens
- Cost
- Request ID

Behavior:

- Sort newest or cost order if feasible
- Filter by model or agent if feasible
- Paginate or cap visible rows if feasible
- Show graceful empty state when no rows exist

## Visual Verification

Screenshots required after implementation:

- AI / LLM tab overview
- Provider config form
- Usage limits section
- Usage dashboard
- Usage log table

Console requirement:

- No rendering errors while opening `/settings`, switching to AI / LLM, interacting with dropdowns, sliders, refresh, and mock or empty states.

# Quickstart: AI / LLM Settings

## Prerequisites

1. Worktree branch: `tier2/llm-settings`
2. Frontend dependencies installed in `src/web`
3. Frontend environment configured through `VITE_*` values

## Run

```bash
cd src/web
npm run dev -- --port 5176
```

Open:

```text
http://localhost:5176/settings?tab=llm
```

## Manual Demo

1. Confirm the Settings navigation contains `AI / LLM` with a Brain icon.
2. Open the AI / LLM tab.
3. Change provider between OpenAI, Anthropic, Google AI, Groq, and Local / Ollama.
4. Confirm the model selector updates for the selected provider.
5. Type a sample key into the API key field and confirm the input type is password.
6. Save the provider form and confirm the key clears and the backend gap or mock-only status is visible.
7. Adjust temperature and max tokens.
8. Change limit type, budget amount, soft threshold, and hard threshold.
9. Confirm usage cards render.
10. Confirm utilization color changes for green, yellow, and red states through available UI states or tests.
11. Click manual refresh and confirm no polling behavior is required.
12. Confirm the usage log table renders mock rows or a graceful empty state.

## Validation

```bash
cd src/web
npm run build
npm test -- --passWithNoTests
```

## Browser Verification

Use Browser or Chrome at:

```text
http://localhost:5176/settings
```

Capture:

- AI / LLM tab overview
- Provider config form
- Usage limits section
- Usage dashboard
- Usage log table

## Known Backend Gap

The credential endpoint currently validates provider names against `binance` and `binance_testnet`. LLM provider names are therefore unsupported by the real backend in this task. The UI must report that gap and must not persist real provider secrets locally.

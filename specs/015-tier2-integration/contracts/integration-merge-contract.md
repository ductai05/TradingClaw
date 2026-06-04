# Contract: Tier 2 Integration Merge

## Purpose

This contract defines the expected externally visible behavior of the merged Tier 2 frontend after integrating Credential Flow, UI Redesign, Reports API, and LLM Settings.

## Route Contract

| Route | Expected Result |
| --- | --- |
| `/bots` | Protected Bots page renders inside the root app layout. |
| `/alerts` | Protected Alerts page renders inside the root app layout. |
| `/journal` | Protected Journal page renders inside the root app layout. |
| `/reports` | Protected Reports page renders forecast, anomaly, sentiment, and signal panels with real, mock, loading, empty, unauthorized, malformed, or error states. |
| `/settings` | Protected Settings page renders with Profile selected by default. |
| `/settings?tab=profile` | Settings renders Profile tab. |
| `/settings?tab=credentials` | Settings renders API Credentials tab. |
| `/settings?tab=llm` | Settings renders AI / LLM tab. |
| `/settings?tab=notifications` | Settings renders Notifications tab. |
| `/settings?tab=appearance` | Settings renders Appearance tab. |
| `/settings?tab=unknown` | Settings falls back to Profile without crashing. |
| `/profile` | Redirects to `/settings?tab=profile`. |

## Settings Tab Contract

Final tab order:

1. Profile
2. API Credentials
3. AI / LLM
4. Notifications
5. Appearance

Required behavior:

- Tab selection updates the `tab` query parameter.
- Direct query-param entry selects the matching tab.
- Active tab state is conveyed visually and accessibly.
- The Settings shell retains loading, empty, unauthorized, validation, network, and retry states.
- The tab rail remains usable at 360 px, 768 px, and desktop widths.

## Credential Contract

Required behavior:

- The API Credentials tab uses the polished redesigned visual grouping.
- Add Credential opens a dialog rather than an unavailable toast.
- Add supports Binance and Binance Testnet only.
- Add and rotate require API key and secret key.
- Delete requires confirmation naming the target exchange.
- Create, rotate, and delete refresh visible masked metadata after success.
- API calls use the existing credential API boundary through the shared frontend client.

Secret requirements:

- API key and secret key fields are short-lived form values.
- Secret key fields use password semantics.
- Existing raw secrets are never prefilled.
- Raw credential values are cleared after submit, cancel, close, or failed-safe handling.
- Raw secrets do not appear in logs, URLs, browser storage, source examples, docs, demos, screenshots, or persistent frontend state.

## AI / LLM Settings Contract

Required behavior:

- AI / LLM tab is visible in Settings and identified by a Brain icon.
- Provider configuration supports OpenAI, Anthropic, Google AI, Groq, and Local / Ollama.
- Provider-specific models, temperature, and max-token controls are visible.
- Usage limits include Per Hour, Per Day, Per Month, Per Year, and Unlimited.
- Dashboard cards show spend, remaining budget, requests, tokens, and utilization.
- Usage log shows timestamp, model, agent, prompt tokens, completion tokens, total tokens, cost, and request id.
- Manual refresh is supported. Polling is not introduced.

Backend-gap behavior:

- Provider credential persistence uses the existing credential boundary where supported.
- Unsupported provider persistence is shown as an explicit unsupported, mock, TODO, error, or backend-gap state.
- Missing usage APIs produce explicit mock or empty states.

Secret requirements:

- Provider key input uses password semantics.
- Full provider keys are never displayed.
- Raw provider keys are cleared after save attempts.
- Raw provider keys are not stored in browser storage or logged.

## Reports Contract

Required behavior:

- The period selector supports This Week, Last Week, This Month, and Custom.
- Forecast maps OHLCV candles into the existing chart shape without fabricating prices.
- Anomaly panel maps monitor alerts.
- Signal history maps bot simulations.
- Sentiment shows an honest empty state when no real sentiment API exists.
- Each panel handles loading, empty, unauthorized, malformed, and error states independently.
- Mock data is used only when the approved mock runtime flag is enabled.
- Real-mode failures do not silently substitute mock data.

## Shared Component Contract

Required shared primitives:

- Filter controls
- Status badge treatment
- View mode toggle
- Data table where behavior fits
- Card skeleton
- Page state components
- Glass surface and existing visual primitives

Rules:

- Prefer shared primitives over duplicate page-local controls.
- Page-local exceptions must be documented with the missing behavior that prevents reuse.
- Implemented shared components appear once as implemented in `docs/design/ui-layout.md`.
- Implemented components are not also listed as missing.

## Verification Contract

Required command gates:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test -- --passWithNoTests
npm run build
```

Required browser checks:

- `/bots`
- `/alerts`
- `/journal`
- `/reports`
- `/settings`
- `/settings?tab=credentials`
- `/settings?tab=llm`

Required audits:

- No unresolved merge conflicts.
- No stale 014 plan pointer in `AGENTS.md`.
- No stale `.specify/feature.json` pointer.
- No raw secrets or auth tokens in source, docs, demos, screenshots, or console output.
- No horizontal scrolling or overlapping controls at required viewport widths.

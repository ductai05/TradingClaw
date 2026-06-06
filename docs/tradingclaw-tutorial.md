# TradingClaw Tutorial

## Getting Started

Create an account, confirm email if required, then review Settings before connecting external services. Start in mock, sandbox, or Testnet workflows until the backend connection and credentials are verified.

- Sign in with the browser-safe Supabase auth flow.
- Keep remember-me disabled on shared devices.
- Open Settings to review profile, credentials, notifications, and AI configuration.
- Use Dashboard and Market states as operational indicators, not execution guarantees.

## Connecting Exchange Credentials

Use API credentials created for TradingClaw rather than personal master keys. The preferred exchange-side setup is read access plus Testnet or sandbox trading access when available.

- Create a dedicated API key at the exchange.
- Disable withdrawal permissions.
- Add a clear label so the key can be rotated later.
- Validate the key through TradingClaw before treating it as connected.
- Rotate or disable keys immediately after any suspected exposure.

## Trading Safety Notes

TradingClaw signals, bots, journal notes, and reports are decision-support tools. They do not remove market risk, execution risk, model risk, exchange risk, or user responsibility.

- Confirm symbol, side, quantity, and mode before submitting any order.
- Treat unavailable backend data as unavailable, not as neutral or safe.
- Keep bot workflows sandboxed unless a separate live-trading approval path exists.
- Use journal entries to record assumptions and post-trade review.

## AI And ML Usage Notes

Kronos, FinBERT, Isolation Forest, and OpenAI-compatible providers can support analysis when connected through approved backend contracts. Their outputs are predictions, sentiment, anomalies, or summaries, not instructions to trade.

- ML and provider keys must stay server-side unless an explicit browser-storage design is approved.
- Model output can be stale, wrong, incomplete, or unavailable.
- Use AI output alongside market data, risk controls, and human review.
- Do not paste secrets, credentials, private account data, or raw auth payloads into provider prompts.

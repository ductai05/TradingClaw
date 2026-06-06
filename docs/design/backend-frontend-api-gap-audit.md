# Backend Frontend API Gap Audit

## Phase B1 Avatar Upload Contract

Status: gap confirmed.

The frontend can read and patch `avatar_url` through `GET/PATCH /api/v1/profiles/me`, but no documented backend contract currently provides a safe avatar image upload flow. Phase B1 therefore keeps avatar upload disabled in the account menu and displays the existing avatar URL only when the profile/auth data already contains one.

Required backend contract before enabling upload:

- Avatar upload endpoint with Supabase Auth protection.
- Maximum file size and MIME allowlist.
- Storage target, signed URL behavior, and retention rules.
- Validation and moderation expectations for image content.
- `profile.avatar_url` update semantics and error responses.

Security note: Phase B1 does not store raw image data, object storage secrets, signed upload URLs, or credential material in browser storage.

## Phase B1 Backend Health Contract

Status: usable public contract.

The app shell status indicator uses the documented public `GET /health` endpoint at the backend root derived from `VITE_API_URL`. Frontend calls still go through the shared API client instance; Phase B1 does not introduce a separate fetch or Axios client.

## Phase B1 Dashboard Portfolio Contract

Status: gap confirmed.

The frontend dashboard displays empty/unavailable warnings ("Portfolio backend contract is not available for this screen") because the backend `/api/v1/monitor/status` endpoint conforms to the `MonitorStatusResponse` schema, which provides bot counts and component status but lacks any portfolio fields. No backend service or database schema currently computes or tracks historical portfolio values or user wallet balances.

Required backend contract before enabling:
- A database model to persist historical portfolio balances or assets.
- A service on the backend to query current exchange holdings, calculate overall portfolio value in base currency (e.g. USDT), and determine percent changes.
- Updates to the Pydantic `MonitorStatusResponse` model to include a `portfolio` field matching the frontend `PortfolioValueSummary` expectation (including value, change percentage, and trend line data points).

## Phase B2 OpenAI-Compatible Provider Configuration Contract

Status: gap confirmed.

The active backend documentation for LLM providers covers sanitized usage logging through `llm_token_logs` and `record_llm_usage(...)`. It does not document an authenticated provider-configuration endpoint, encrypted provider secret persistence, provider metadata listing, or a server-side test-connection endpoint. Phase B2 therefore keeps provider connection testing disabled and does not persist raw provider API keys in browser storage.

Required backend contract before enabling provider persistence or connection testing:

- Authenticated `GET /api/v1/llm/providers` endpoint returning provider metadata only, with masked key state and no raw API keys.
- Authenticated `POST /api/v1/llm/providers` or `PATCH /api/v1/llm/providers/{id}` endpoint that accepts OpenAI-compatible provider name, base URL, model id, max tokens, optional temperature, and raw API key over HTTPS, then stores the key encrypted server-side.
- Authenticated `POST /api/v1/llm/providers/test` endpoint that performs the OpenAI-compatible connectivity check server-side and returns connected, invalid, timeout, or backend error states without exposing provider request payloads or secrets.
- Explicit error model for invalid URL, invalid key, unsupported API type, model unavailable, timeout, unauthorized, and rate-limited provider responses.
- Audit logging that records sanitized provider state changes without prompt text, completion text, raw API keys, auth tokens, reset links, or provider response bodies.

Security note: Phase B2 does not call third-party provider endpoints from the browser and does not store provider API keys in `localStorage`, `sessionStorage`, source code, docs, screenshots, or test fixtures.

## Phase C Journal Creation Contract

Status: gap confirmed with approved frontend fallback.

The active frontend supports journal creation through the explicit browser-safe `tradingclaw-journal-entries` localStorage fallback. Active backend API contracts do not include a journal creation endpoint, and backend documentation classifies `trade_journals`, `user_psychology_logs`, and `tutor_reports` as future tutor/coaching scope rather than active persistence.

Phase C therefore keeps journal creation local-only, opens the existing form in a modal, and does not remove the fallback or introduce ad hoc HTTP clients.

Required backend contract before replacing the fallback:

- Authenticated `GET /api/v1/journal/entries` endpoint returning only the current user's entries.
- Authenticated `POST /api/v1/journal/entries` endpoint accepting date, symbol, trade type, prices, PnL, emotion, outcome, notes, tags, and attachments metadata.
- Authenticated `PATCH /api/v1/journal/entries/{id}` and `DELETE /api/v1/journal/entries/{id}` endpoints with ownership enforcement.
- Storage contract for attachments, if enabled, including file size, MIME allowlist, signed URL behavior, and retention.
- Sanitized tutor/coaching integration that never persists provider secrets, prompt payloads, auth tokens, or exchange credentials in journal records.

Security note: Phase C does not store secrets in journal localStorage. The fallback is limited to user-entered journal content and existing browser-safe UI data.

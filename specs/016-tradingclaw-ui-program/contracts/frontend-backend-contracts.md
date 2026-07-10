# Frontend and Backend Contract Assumptions

This contract file records assumptions for future implementation phases. It does not change backend behavior.

## Existing Active Contracts

| Surface | Frontend use | Backend contract | Status |
| --- | --- | --- | --- |
| Profile | `src/web/src/features/profile/profile-api.ts` | `GET/POST/PATCH/DELETE /api/v1/profiles/me` | Active, but no durable `avatar_url` support in backend schema |
| Credentials | `src/web/src/features/settings/credentials-api.ts` | `GET /api/v1/credentials`, `GET/PUT/DELETE /api/v1/credentials/{exchange_name}` | Active |
| Credential namespace verify | Not currently used for connection status | `POST /api/v1/credentials/{exchange_name}/verify` | Active but namespace-only |
| Binance Testnet balances | `src/web/src/features/market/sandbox-api.ts` | `GET /api/v1/balances` | Active for `binance_testnet` validation path |
| Sandbox orders | `src/web/src/features/market/sandbox-api.ts` | `POST /api/v1/orders` | Active sandbox/Testnet only |
| Candles | `src/web/src/features/market/api.ts` | `GET /api/v1/market-data/binance/ohlcv/{symbol}` and `GET /api/v1/candles` | Active |
| Ticker | `src/web/src/features/market/api.ts` | `GET /api/v1/market-data/binance/ticker/{symbol}` | Active |
| Market stream | `src/web/src/features/market/market-stream.ts` | `WS /ws/market/{symbol}` | Active |
| Bot simulations | `src/web/src/features/bots/bot-simulations-api.ts` | `/api/v1/bots/simulations` routes | Active in-memory simulation |
| Monitor status | `src/web/src/features/dashboard/dashboard-api.ts` | `GET /api/v1/monitor/status` | Active for simulation status and components |
| Monitor alerts | `src/web/src/features/dashboard/dashboard-api.ts` | `GET /api/v1/monitor/alerts` | Active |
| Tutor explain | `src/web/src/features/market/components/tutor-panel.tsx` | `POST /api/v1/tutor/explain` | Active deterministic tutor, but request shape must be verified |

## Contract Gaps To Resolve

| Requested behavior | Gap | Required decision |
| --- | --- | --- |
| Avatar upload/update reflected in header | Backend schema/database do not store `avatar_url` | Choose profile field migration, Supabase Storage, or documented non-goal |
| Change password with old password | Current frontend only supports reset/update password | Choose Supabase reauth flow or backend endpoint |
| Terms/docs/tutorial route | No app docs route exists | Add static frontend docs route and markdown docs |
| Real backend status indicator | Topbar only checks mock mode | Choose `/health` and/or typed status endpoint with timeout semantics |
| Credential Connected status | Backend verify is namespace-only | Use balance/permission validation or add verified status contract |
| Periodic credential status | No polling contract defined | Define status check frequency and endpoint |
| OpenAI-compatible providers | Current LLM config is mock/unsupported | Add backend encrypted provider credential contract or explicit browser-storage design |
| Journal backend persistence | Current journal is localStorage only | Preserve fallback or design authenticated backend contract |
| Dashboard portfolio value | Monitor status docs do not guarantee portfolio | Add portfolio endpoint or document unavailable state |
| Funding rate | No verified spot/Testnet endpoint | Add endpoint or display unavailable |
| ML outputs | ML service exists outside main backend | Add backend-mediated endpoints and server-side client |

## Error and State Requirements

Every future contract must define:

- Auth requirement and unauthorized response.
- Loading, empty, unavailable, stale, retry, and error state mapping.
- Secret redaction rules.
- OpenAPI request and response models for HTTP behavior.
- Unit and route tests.
- Frontend tests with shared API client mocks.

## Safety Rules

- No live trading behavior is included in these contracts.
- Sandbox orders remain Testnet or dry-run.
- Frontend must not send or store raw provider/ML secrets outside approved forms.
- Raw secrets must not appear in responses, toasts, logs, screenshots, docs, demos, or tests.

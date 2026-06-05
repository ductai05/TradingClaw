# Contract: Frontend Correction Scope

**Feature**: 011-frontend-polish-and-api-integration

**Created**: 2026-06-02

## API Contract

| Contract | Required Value |
| --- | --- |
| Current-user profile endpoint | `/profiles/me` |
| Endpoint source of truth | `src/web/src/lib/api-contracts.ts` |
| Profile read method | `GET` through `api.get(API_ENDPOINTS.profile)` |
| Profile update method | `PATCH` through `api.patch(API_ENDPOINTS.profile, payload)` |
| Disallowed current-user profile API path | `/profile` |
| Frontend route exception | `/profile` remains a valid app route |

Acceptance requirements:

- `API_ENDPOINTS.profile` equals `/profiles/me`.
- Profile feature code does not hardcode either `/profiles/me` or `/profile`.
- Tests distinguish API path from frontend route path.

## Market Workspace UI Contract

| Region | Contract |
| --- | --- |
| WatchlistSidebar | Must not render in `MarketWorkspace`. |
| CandlestickChart | Must be visible as primary workspace region. |
| AiSignalPanel | Must be visible as chart-adjacent or stacked secondary region. |
| PriceTickerBar | Remains above the primary workspace. |
| SymbolSearch | Remains available for symbol selection. |
| TimeframeSelector | Remains available for chart timeframe selection. |

Responsive contract:

- 360 px: chart and AI Signal Panel stack without horizontal scroll.
- 768 px: chart and AI Signal Panel remain readable without reintroducing sidebar.
- 1440 px: chart occupies the dominant grid area, with AI Signal Panel as secondary grid area.

## WebSocket Stale Contract

| Event | Status Change | Toast |
| --- | --- | --- |
| Stale timer expires | `stale` | none |
| Message received | `open` | only `notifyRealtimeAlert` when message maps to alert |
| Socket error | `error` | `Market stream connection failed.` |
| Reconnect attempts exhausted | `closed` | `Market stream closed after reconnect attempts.` |
| Unauthorized close code | `unauthorized` | none required by this correction |

Disallowed toast:

```text
Market stream is stale.
```

The string may appear in spec or tests only as a forbidden assertion, not as a runtime toast emission.

## Notification Preference Storage Contract

| Contract | Required Value |
| --- | --- |
| Storage key | `tradingclaw-notification-preferences` |
| Storage medium | `localStorage` |
| Value format | JSON object |
| Allowed fields | `emailAlerts`, `pushAlerts`, `tradeConfirmations` |
| Allowed stored values | booleans |
| Missing or malformed stored value | fallback to defaults |

Default values:

```json
{
  "emailAlerts": true,
  "pushAlerts": false,
  "tradeConfirmations": true
}
```

Disallowed storage:

- Auth tokens
- Refresh tokens
- Supabase session data
- Raw exchange credentials
- Backend profile payloads

## Settings Naming Contract

| UI Surface | Required Text |
| --- | --- |
| Settings tab label | `API Credentials` |
| Credentials section heading | `API Credentials` |
| Credential management heading | `API Credentials` |
| Empty-state title | `No exchange credentials connected` |
| Add action label | `Add Credential` |

Add action behavior:

- Button appears in the credential header for empty lists.
- Button appears in the credential header for populated lists.
- Button triggers an informational toast.
- Button does not create, rotate, or delete a credential.
- Button does not render fake success.

## Test Contract

Required test updates:

- Profile API tests assert `/profiles/me`.
- Market workspace tests assert absence of `WatchlistSidebar`.
- WebSocket client tests assert stale status without stale toast.
- Notification preference tests assert storage key, load, save, and malformed fallback.
- Credential UI tests assert `API Credentials`, `Add Credential`, info toast, and preserved empty-state title.

Required validation commands:

```powershell
Set-Location src/web
npm test
npm run build
```

Recommended static scans:

```powershell
rg -n 'profile:\s*"/profile"' src/web/src/lib/api-contracts.ts
rg -n "Exchange API Credentials" src/web/src
rg -n "WatchlistSidebar" src/web/src/features/market
rg -n "notifyStreamWarning\\(\"Market stream is stale\\.\"\\)" src/web/src
```

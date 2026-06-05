# Data Model: Frontend Correction Contracts

**Feature**: 011-frontend-polish-and-api-integration

**Created**: 2026-06-02

## Entities

### ProfileEndpointContract

Represents the frontend contract for current-user profile reads and updates.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| endpoint | string | Yes | Must be `/profiles/me`. |
| methods | list | Yes | `GET` for read, `PATCH` for update. |
| owner | string | Yes | `src/web/src/lib/api-contracts.ts`. |
| consumers | list | Yes | Profile page and settings profile tab through `profile-api.ts`. |

Validation rules:

- Current-user profile API calls must not target `/profile`.
- `/profile` remains valid only as a frontend route.

### NotificationPreferenceValues

Represents user-facing notification toggles stored locally in the browser.

| Field | Type | Required | Default |
| --- | --- | --- | --- |
| emailAlerts | boolean | Yes | `true` |
| pushAlerts | boolean | Yes | `false` |
| tradeConfirmations | boolean | Yes | `true` |

Storage rules:

- Storage key: `tradingclaw-notification-preferences`.
- Storage medium: browser `localStorage`.
- Stored shape: JSON object containing boolean values.
- Missing fields are filled from defaults.
- Malformed JSON or non-object values fall back to defaults.
- No tokens, credentials, user IDs, or backend payloads are stored in this key.

State transitions:

| Current State | Event | Next State |
| --- | --- | --- |
| defaults | no stored value | defaults |
| defaults or stored | preference toggle | updated local state and persisted value |
| any | malformed stored value | defaults |

### MarketWorkspaceLayout

Represents the rendered market workspace composition after sidebar removal.

| Region | Required | Notes |
| --- | --- | --- |
| PriceTickerBar | Yes | Uses existing symbol list behavior. |
| Symbol header | Yes | Includes selected symbol, info, search, and timeframe controls. |
| CandlestickChart | Yes | Primary grid region. |
| AiSignalPanel | Yes | Secondary grid region, stacked on narrow viewports. |
| WatchlistSidebar | No | Must not render as panel, drawer, or stacked mobile section. |

Validation rules:

- Desktop layout must allocate the removed sidebar space to chart and signal regions.
- Mobile layout must stack chart and signal regions without horizontal scroll.
- Search and timeframe controls must not obscure chart controls.

### WebSocketStaleState

Represents market stream stale handling.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| status | enum | Yes | Includes `stale`, `open`, `connecting`, `closed`, `error`, `unauthorized`. |
| staleAfterMs | number | Yes | Existing client option controls stale threshold. |
| staleToast | boolean | Yes | Must be `false` for `Market stream is stale.` timeout. |
| inlineState | boolean | Yes | Stale status remains visible through stream status consumers. |

State transitions:

| Current State | Event | Next State | Toast |
| --- | --- | --- | --- |
| open | stale timer expires | stale | none |
| open or stale | message received | open | optional real-time alert only if message maps to alert |
| any | socket error | error | connection failure warning |
| reconnecting | reconnect limit exhausted | closed | closed-after-reconnect warning |

### CredentialUiContract

Represents the settings credential UI state and labels.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| sectionLabel | string | Yes | `API Credentials`. |
| emptyStateTitle | string | Yes | `No exchange credentials connected`. |
| addActionVisible | boolean | Yes | True for empty and populated lists. |
| addActionToast | string | Yes | Informational toast, no fake success. |
| credentialRows | list | Yes | Masked credential metadata only. |

Validation rules:

- Raw `apiKey`, `secretKey`, JWT, bearer token, or exchange secret values must not render.
- Rotate and delete remain confirmation-backed mutations.
- Add Credential does not call a backend creation endpoint in this correction slice.

### TestCoveragePlan

Represents targeted tests required for the correction.

| Area | Test Files |
| --- | --- |
| Profile endpoint | `profile-api.test.ts`, optional `api-client.test.ts` |
| Market layout | `market-workspace.test.tsx`, optional visual review |
| WebSocket stale behavior | `websocket-client.test.ts` |
| Notification persistence | `settings-preferences.test.ts`, `settings-page.test.tsx` |
| Credential labels and add action | `credential-management.test.tsx`, `credentials-settings-tab.test.tsx`, `settings-page.test.tsx` |

Offline rule:

- HTTP, WebSocket, and toast dependencies must remain mocked or faked in unit and component tests.

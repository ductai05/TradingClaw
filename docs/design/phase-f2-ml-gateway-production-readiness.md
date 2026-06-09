# Phase F2 ML Gateway Production-Readiness QA

Date: 2026-06-08

## Scope

Phase F2 is a QA and planning slice for the Phase F0 backend-mediated ML gateway
and Phase F1 frontend integration. It does not implement new backend routes,
frontend ML persistence, database migrations, provider backend, Supabase Auth
changes, broad report mock removal, or live trading.

## Verified Frontend Data Path

The approved frontend ML path is:

1. Browser surface calls the shared API client.
2. Shared API client calls the main backend routes under `/api/v1/ml`.
3. Main backend mediates the external ML service with server-side configuration.
4. Frontend renders sanitized typed responses or explicit unavailable/error
   states.

Approved frontend routes and surfaces:

- Dashboard: ML gateway status only.
- Market: Signal tab Kronos forecast and Isolation Forest anomaly states.
- Reports: Kronos forecast and Isolation Forest anomaly panels when backend
  responses are available.

FinBERT remains unavailable in Reports until a backend-approved sanitized text
or news input source exists. Phase F2 does not approve browser-supplied news
ingestion, direct provider calls, or raw text persistence.

## Production Readiness Findings

| Area | Phase F2 finding | Decision |
| --- | --- | --- |
| Main-backend mediation | Frontend ML wrappers use the shared API client and `/api/v1/ml/*` contracts only. | Ready for frontend use. |
| External ML service exposure | No frontend ML service base URL, service key, protected header, or direct external client is required. | Server-side only. |
| Unavailable and error states | Frontend surfaces preserve unavailable, timeout, invalid request, model error, upstream error, and degraded states. | Ready for QA closure. |
| Trading safety | ML output is labeled informational only and not trading advice. No order placement is enabled from ML output. | Safe for sandbox UI scope. |
| Result persistence | No ML result persistence exists or is approved. | Blocker for historical ML records. |
| FinBERT sourcing | No approved backend news/text source exists for Reports. | Keep unavailable. |
| Report mock data | Mock data remains gated by explicit mock mode. | Do not remove broadly in F2. |

## Validation Evidence

Commands run from `src/web`:

- `npm.cmd run lint`: passed.
- `npm.cmd test`: passed, 95 test files and 321 tests.
- `npm.cmd run build`: passed.

Repository-level checks:

- `git diff --check`: passed.
- Static scan found no frontend ML service key, no `VITE_*` ML service secret,
  no direct external ML client, no browser ML secret storage, no ad hoc HTTP
  client outside the shared API client, and no live-trading enablement.

Browser QA:

- Routes: `/`, `/market/BTCUSDT`, and `/reports`.
- Viewports: 375px, 768px, 1024px, and 1440px.
- Screenshots: `output/playwright/phase-f2-ml/`.
- Dashboard: authenticated route stayed on Dashboard, rendered the ML Gateway
  status surface, and had no horizontal overflow.
- Market: Signal tab rendered Kronos and Isolation Forest states, included
  not-trading-advice copy, and had no horizontal overflow.
- Reports: Kronos, Isolation Forest, and FinBERT surfaces rendered expected
  real-mode success/unavailable/error framing, included not-trading-advice copy,
  and had no horizontal overflow.
- Keyboard checks at 768px showed visible focus stops for Dashboard, Market,
  and Reports.
- Slow network checks found no failed HTTP requests and no console errors on the
  validated ML surfaces.

Residual observation:

- The Market route emitted one WebSocket warning during QA:
  `WebSocket is closed before the connection is established.` This is a Market
  stream warning, not an ML gateway failure. It remains outside Phase F2 scope
  unless a later Market-stream QA slice approves a fix.

## Controlled Report Mock Removal Plan

Report mock removal is controlled by `T091` and remains blocked until a later
approval explicitly targets it.

Current decision matrix:

| Report surface | Backend replacement status | F2 decision |
| --- | --- | --- |
| Kronos forecast chart | Backend-mediated route exists and frontend mapping exists. | Keep mock fallback for explicit mock mode only. Do not delete mock fixture in F2. |
| Isolation Forest anomaly panel | Backend-mediated route exists and frontend mapping exists. | Keep mock fallback for explicit mock mode only. Do not delete mock fixture in F2. |
| FinBERT sentiment timeline | Backend route exists, but Reports has no approved sanitized text/news source. | Keep real mode unavailable and keep mock fixture for explicit mock mode only. |
| Signal history | Uses bot simulation data in real mode, not ML result persistence. | Do not treat as ML output and do not remove mock fixture in F2. |

Removal gate for any future `T091` implementation:

- Real mode must load through the shared API client without using report mock
  fixtures.
- Browser QA must verify success, unavailable, and error states at required
  viewports.
- Tests must prove mock mode remains explicit and real mode does not silently
  fall back to demo data.
- FinBERT mock removal requires an approved sanitized backend text/news source.
- Any ML result history requires a separate database persistence phase with RLS,
  retention, and raw-input privacy decisions.

## Non-Goals Confirmed

- No backend route implementation.
- No database migration.
- No ML result persistence.
- No direct frontend call to the external ML service.
- No `VITE_*` ML service secret or base URL.
- No provider backend changes.
- No Supabase Auth changes.
- No live trading.

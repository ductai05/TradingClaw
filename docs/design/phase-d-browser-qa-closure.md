# Phase D Browser QA Closure

Date: 2026-06-07

Scope: T068 browser QA closure for `/market/BTCUSDT` only.

## Result

T068 is complete. Phase D browser QA passed for authenticated Market workspace access, responsive chart behavior, asset selection, side tabs, sandbox order blocking, order history empty state, order book and recent trades states, keyboard navigation, and console/network review.

No product code changes were made during this closure pass.

## Authentication

- Confirmed `E2E_LOGIN_EMAIL` and `E2E_LOGIN_PASSWORD` exist locally without recording their values.
- Opened `/login`, filled the login form from environment variables, and submitted it.
- Confirmed stored Supabase session evidence with booleans only: stored session present, access token present, user present, and not expired.
- Navigated to `/market/BTCUSDT`.
- Authenticated route did not redirect to `/login`.

## Screenshots

Screenshots are under `output/playwright/phase-d-t068/`:

- `market-375.png`
- `market-768.png`
- `market-1024.png`
- `market-1440.png`
- `market-1440-asset-selector.png`
- `market-1440-order-panel.png`
- `market-1440-context-menu.png`
- `market-1440-book-trades-empty.png`
- `market-1440-book-trades-error.png`
- `market-1440-keyboard-focus.png`

## Viewport Results

| Viewport | Route | Selected asset | Funding | Chart | Drag | Zoom | Timeframe |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 375px | `/market/BTCUSDT` | Pass | Unsupported | Nonblank | Changed and stable | Changed and stable | 1h to 5m pass |
| 768px | `/market/BTCUSDT` | Pass | Unsupported | Nonblank | Changed and stable | Changed and stable | 1h to 5m pass |
| 1024px | `/market/BTCUSDT` | Pass | Unsupported | Nonblank | Changed and stable | Changed and stable | 1h to 5m pass |
| 1440px | `/market/BTCUSDT` | Pass | Unsupported | Nonblank | Changed and stable | Changed and stable | 1h to 5m pass |

Canvas sampling confirmed nonblank chart content at all four widths. Hash comparisons changed after drag and wheel zoom, then stayed stable after waiting, so no snap-back was observed.

## Asset Selector

- Asset selector opens from the selected asset header.
- BTCUSDT is selected.
- Selector showed 10 supported assets from the local backend response.
- Every visible selector row showed funding unsupported for Spot Testnet.
- Escape closed the selector.

## Panels

- Signal tab renders the explicit unavailable backend-contract state.
- Order tab renders the sandbox/Testnet ticket.
- Tutor tab renders Tutor Coaching with the Analyze Market action.

## Order Panel

- Sandbox/Testnet-only copy is present.
- Live, margin, futures, leverage, stop, OCO, and withdrawals remain unavailable.
- Credential is masked.
- Current demo credential status is `unknown`, so Buy remains disabled.
- Valid amount and zero amount inputs both keep Buy disabled while credential status is not connected.
- USDT and BTC balances resolve after backend loading completes.
- Order history shows the explicit empty state: no persisted sandbox orders for BTCUSDT.
- No fills or status events were available because no persisted order records existed for this symbol.

## Order Book And Recent Trades

- Real backend success state passed for order book and recent trades with read-only data.
- Loading state was observed during initial request and retry windows.
- Empty state passed by browser request interception: no depth available and no trades available.
- Error state passed by browser request interception after React Query retries: order book unavailable and recent trades unavailable.

## Chart Context Menu

- Right-click on the chart opens the Chart actions menu.
- `Place sandbox order` is visible and disabled.
- `Add horizontal line` is visible.
- This confirms order-at-price remains intentionally disabled through the safe sandbox order action.

## Keyboard And Focus

- Tab navigation reached header actions, side navigation, breadcrumb links, favorite, and asset selector controls.
- Focus movement was visible in the captured keyboard screenshot.

## Console And Network

- Clean real-backend reload produced no console errors.
- One transient WebSocket warning appeared during page load: the socket closed before establishment.
- The inline stream state recovered to `stream open`, and the chart status recovered to connected.
- Real backend HTTP requests for profile, health, monitor status, candles, asset summaries, order book, and recent trades returned 200.
- Intentional 503 responses used for order book and recent trades error-state validation were excluded from the real-backend network finding.

## Static Scans

- No ad hoc `fetch` or `axios.create` outside the shared API client.
- No browser storage token pattern matches in runtime frontend files.
- No committed tracked-file occurrence of the local E2E login values after redacting one existing demo-guide occurrence.
- `SUPABASE_SERVICE_ROLE_KEY` appears only as a placeholder in `.env.example`.
- Live trading scan found only safety documentation references, not enablement.

## Validation Commands

- `npm.cmd run lint`
- `npm.cmd test`
- `npm.cmd test -- --reporter=dot`
- `npm.cmd run build`
- `git diff --check`

## Closure Decision

Phase D is ready to commit after T068 closure, subject to reviewer acceptance of the existing dirty worktree from the prior Phase D implementation session.

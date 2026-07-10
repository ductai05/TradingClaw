# Quickstart: Frontend Polish and API Integration

**Feature**: 011-frontend-polish-and-api-integration

**Created**: 2026-06-02

## Visual Direction Lock

The five high-fidelity mockups are approved and locked for implementation:

- `login_page_mockup`
- `dashboard_mockup`
- `market_workspace_mockup`
- `bot_wizard_mockup`
- `settings_credentials_mockup`

Saved design artifacts:

- `specs/011-frontend-polish-and-api-integration/designs/bot_wizard_mockup.png`
- `specs/011-frontend-polish-and-api-integration/designs/settings_credentials_mockup.png`

## Runtime Environment

Frontend runtime values must remain browser-safe and must use `VITE_*` names:

```env
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://127.0.0.1:8000/api/v1
VITE_WS_URL=ws://127.0.0.1:8000/ws/market
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Tests use `src/web/.env.test` and must stay offline. Supabase Auth, Axios HTTP, and WebSocket dependencies must be mocked or faked locally.

## Static Scans

Run from repo root:

```powershell
rg -n "SUPABASE_SERVICE_ROLE_KEY|service_role|Authorization: Bearer|console\\.(log|debug|info|warn|error).*token|console\\.(log|debug|info|warn|error).*session" src/web/src src/web/.env.development src/web/.env.mock src/web/.env.production src/web/.env.test src/web/.env.example .env.example
rg -n "(^|[^A-Za-z])fetch\\(|axios\\.create\\(" src/web/src --glob "!src/web/src/lib/api-client.ts"
rg -n "new WebSocket|WebSocket\\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts"
rg -n "LIVE_TRADING_ENABLED=false" .env.example docs src .specify specs
git status --short -- src/web/src backend/app backend/migrations
```

Correction-slice scans:

```powershell
rg -n 'profile:\s*"/profile"' src/web/src/lib/api-contracts.ts
rg -n "Market stream is stale\\." src/web/src
rg -n "Market stream is stale\\." src/web/src --glob "!**/*.test.*"
rg -n "Exchange API Credentials" src/web/src
rg -n "WatchlistSidebar" src/web/src/features/market
rg -n "new WebSocket|WebSocket\\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts" --glob "!src/web/src/test/**" --glob "!**/*.test.*"
rg -n "LIVE_TRADING_ENABLED\\s*=\\s*true|backend/app|backend/migrations" src/web/src src/web/vite.config.ts
```

## Validation Commands

Run from `src/web` after each major implementation phase:

```powershell
npm test
npm run lint
npm run build
```

## Visual Review

Capture Playwright screenshots at 360 px, 768 px, and 1440 px for:

- Auth screens
- Dashboard
- Market workspace
- Bot wizard
- Settings and profile

Save evidence under `output/playwright/011-*`.

### Phase 9 Close-out Evidence

Captured on 2026-06-02 with Vite mock mode, local Playwright storage state, a temporary local mock API at `127.0.0.1:8787`, and a temporary local mock market WebSocket at `127.0.0.1:8788`.

Evidence paths:

- Auth: `output/playwright/011-auth/login-360.png`, `login-768.png`, `login-1440.png`, `register-360.png`, `register-768.png`, `register-1440.png`
- Dashboard: `output/playwright/011-dashboard/dashboard-360.png`, `dashboard-768.png`, `dashboard-1440.png`
- Market workspace: `output/playwright/011-market/market-360.png`, `market-768.png`, `market-1440.png`
- Bot wizard: `output/playwright/011-bots/bots-360.png`, `bots-768.png`, `bots-1440.png`
- Settings and profile: `output/playwright/011-settings-profile/settings-360.png`, `settings-768.png`, `settings-1440.png`, `profile-360.png`, `profile-768.png`, `profile-1440.png`

Phase 9 validation:

- `npm test` from `src/web`: passed, 70 files and 166 tests.
- `npm run lint` from `src/web`: passed with the existing generated `public/mockServiceWorker.js` unused eslint-disable warning.

Visual review notes:

- Auth contrast was corrected after the first capture so dark glass surfaces remain readable outside app dark mode.
- Market screenshots use the shared WebSocket path with a temporary local WS server to avoid failure-toast overlays during evidence capture.

## Final Demo Steps

1. Start the backend with `LIVE_TRADING_ENABLED=false`.
2. Start the frontend from `src/web` with `npm run dev`.
3. Sign in through Supabase Auth.
4. Open `/`, `/market/BTCUSDT`, `/bots`, `/settings`, and `/profile`.
5. Confirm monitor data, bot simulations, credentials, profile save, and market streaming use the configured backend and WebSocket URLs from `VITE_*`.

For deterministic visual review without a backend, use explicit mock mode only:

```powershell
Set-Location src/web
npm run dev -- --mode mock
```

Mock mode is not a normal runtime substitute and does not bypass Supabase Auth.

## Backend Contract Gaps

- Credentials: backend docs may omit a dedicated `masked_value`; the frontend uses `masked_value` or `maskedValue` when present and otherwise renders a neutral masked placeholder.
- Bot simulations: allocation, timeframe, and risk are frontend validation/review metadata and are not sent to the Phase 3A simulation contract.
- Market signals: the active backend contract does not expose an AI signal endpoint, so the signal panel renders an unavailable contract state.
- Portfolio: dashboard portfolio values require the monitor status endpoint to include a `portfolio` object; absent data renders an unavailable state rather than a fabricated value.

## Final Quality Gate Results

Validation from `src/web`:

- `npm run build`: PASS. `tsc -b && vite build` completed successfully.
- `npm run lint`: PASS with one existing generated MSW warning in `public/mockServiceWorker.js`.
- `npm test`: PASS. 70 test files and 166 tests passed offline with `vitest run --environment jsdom --maxWorkers=2`.

Static scans from repo root:

- Secret/config scan: reviewed redacted matches. Results are expected `VITE_*` env entries, `.env.example` placeholders, required env accessors, test-only fake tokens, redaction tests, and credential payload field names. No service-role key, raw credential, token logging, or hardcoded API/WebSocket runtime fallback remains in source.
- Ad hoc HTTP scan: PASS, no `fetch(` or `axios.create(` outside `src/web/src/lib/api-client.ts`.
- Raw WebSocket scan: PASS for runtime code. The only non-client socket helper is `src/web/src/test/websocket-test-utils.ts`, the offline fake installer.
- Path scope scan: PASS, frontend feature code remains under `src/web/src`; no `backend/app` or `backend/migrations` paths were created.
- Trading safety scan: PASS, `LIVE_TRADING_ENABLED=false` remains in `.env.example` and backend documentation references.
- Normal runtime fixture scan: PASS. Outside tests and `src/web/src/mocks`, matches are mock-mode wiring or ordinary state labels, not hardcoded dashboard, bot, credential, profile, or market success fixtures.

## Correction Slice Close-out Evidence

Implemented on 2026-06-02 for the narrowed correction scope:

- Profile current-user API endpoint changed to `/profiles/me` in `src/web/src/lib/api-contracts.ts`; `/profile` remains a protected frontend route.
- `WatchlistSidebar` runtime component and sidebar-specific test were removed; the Market workspace now renders ticker, symbol controls, Candlestick Chart, and AI Signal Panel in the primary grid.
- `Market stream is stale.` no longer emits a runtime toast. The wording remains only in regression tests that prove the stale toast is not emitted.
- Notification preferences persist to `localStorage` under `tradingclaw-notification-preferences`, with default merge and malformed storage fallback.
- Settings use `API Credentials` terminology, keep `No exchange credentials connected`, and expose `Add Credential` for empty and populated lists with an informational toast.
- `vite.config.ts` avoids import-time TailwindCSS plugin crashes during Vitest by dynamically importing the Tailwind plugin only outside `process.env.VITEST`.

Targeted validation from `src/web`:

- `npm test -- --run src/components/shared/toast-events.test.tsx src/features/profile/profile-api.test.ts src/App.test.tsx src/lib/websocket-client.test.ts src/features/market/components/market-workspace.test.tsx src/features/settings/settings-preferences.test.ts src/features/settings/settings-page.test.tsx src/features/settings/components/credential-management.test.tsx src/features/settings/components/credentials-settings-tab.test.tsx`: PASS, 9 files and 35 tests.
- `npm test`: PASS, 69 files and 175 tests.
- `npm run lint`: PASS with the existing generated `public/mockServiceWorker.js` unused eslint-disable warning.
- `npm run build`: PASS.

Correction static scans from repo root:

- Obsolete profile endpoint contract scan: PASS, no matches.
- Old credential UI label scan in `src/web/src`: PASS, no matches.
- `WatchlistSidebar` scan in market runtime/tests: PASS, no matches.
- Raw runtime WebSocket construction scan outside the shared client: PASS, no matches.
- Stale stream wording runtime scan excluding tests: PASS, no matches.
- Scope audit for `LIVE_TRADING_ENABLED=true`, `backend/app`, and `backend/migrations` in touched frontend runtime files: PASS, no matches.
- Raw credential UI audit: PASS. Credential display components render masked metadata only; regression tests inject raw credential fields and assert `SHOULD_NOT_RENDER` is absent.

Responsive market workspace validation:

- Previewed the production build at `/market/BTCUSDT` with seeded local test auth storage.
- 360 px: no horizontal overflow, no Watchlist text, symbol, chart, and AI signal content present.
- 768 px: no horizontal overflow, no Watchlist text, symbol, chart, and AI signal content present.
- 1440 px: no horizontal overflow, no Watchlist text, symbol, chart, and AI signal content present.
- Console errors during preview were expected backend/WebSocket connection failures in a frontend-only validation run, not layout failures.

## Final Summary

Changed areas:

- API and WebSocket runtime config now fails fast on missing `VITE_*` values.
- Premium theme tests, responsive shell tests, skeleton/glass tests, and visual screenshots were added.
- Auth, dashboard, market, bot wizard, settings, profile, card, page header, sidebar, topbar, and bottom navigation styling were polished.
- Documentation was updated in `src/web/README.md`, root `README.md`, this quickstart, and the task checklist.
- Temporary Playwright evidence helpers live under `output/playwright/` for local visual capture only.

No dependencies were added.

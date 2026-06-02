# Quickstart: Authentication Flow and UI Enhancements

**Feature**: 010-auth-ui-enhancements  
**Date**: 2026-06-01

## Prerequisites

- Backend can run locally if protected API smoke checks are needed.
- Frontend dependencies are installed under `src/web`.
- Supabase project has email/password auth enabled.
- Supabase redirect URLs include the local reset route, for example
  `http://localhost:5173/reset-password`.
- `LIVE_TRADING_ENABLED=false` remains the backend default.

## Environment Setup

Update frontend env files with browser-safe values only:

```bash
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/market
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Rules:

- Do not place `SUPABASE_SERVICE_ROLE_KEY` in any frontend env file.
- Do not commit real `.env` files.
- Keep `.env.example` placeholder-only for real keys.
- Do not log access tokens, refresh tokens, or full session payloads.

## Dependency Setup

From `src/web`:

```bash
npm install
npm install @supabase/supabase-js react-hook-form @hookform/resolvers sonner @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

Add missing shadcn/ui components through the project-local shadcn workflow or by
committing generated component files under `src/web/src/components/ui`:

```bash
npx shadcn add input checkbox progress skeleton tabs select dropdown-menu command sonner avatar breadcrumb switch alert-dialog radio-group textarea popover
```

Review generated files before commit. Keep all frontend code under
`src/web/src`.

## Local Run

Backend, if needed:

```bash
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend:

```bash
cd src/web
npm run dev
```

Open:

- `http://localhost:5173/login`
- `http://localhost:5173/register`
- `http://localhost:5173/forgot-password`
- `http://localhost:5173/reset-password`
- `http://localhost:5173/`

## P1 Auth Smoke Checks

1. Anonymous protected-route redirect:
   - Open `/market/BTCUSDT` without a session.
   - Expected: redirect to `/login`; market content must not flash first.

2. Login:
   - Submit invalid credentials.
   - Expected: safe error message, no token in console, user remains on login.
   - Submit valid credentials.
   - Expected: user lands on intended protected route or `/`.

3. Remember-me:
   - Login with remember-me checked, refresh, verify session remains.
   - Login with remember-me unchecked in a clean browser session, close session,
     reopen, verify session is not retained.

4. Registration:
   - Submit mismatched passwords.
   - Expected: field-level error.
   - Submit valid data with terms accepted.
   - Expected: account is created or confirmation instructions are shown.

5. Forgot password:
   - Submit valid email.
   - Expected: confirmation that reset instructions were sent.

6. Reset password:
   - Open a valid recovery link.
   - Submit weak or mismatched password.
   - Expected: field-level error.
   - Submit valid password.
   - Expected: password update succeeds and user can sign in.

7. Expired token:
   - Force an expired or invalid session.
   - Expected: auth state clears and protected routes redirect to `/login`.

## P2 UI Smoke Checks

Dashboard:

- Portfolio card renders loading, empty, error, and ready states.
- Bot status grid shows running, triggered, stopped, and unavailable states.
- Alert timeline uses severity labels and colors.
- Quick actions navigate to target workflows.

Market:

- Chart area fills the available workspace without overlapping navigation.
- Timeframe selector changes selected timeframe state.
- Ticker bar shows live, stale, closed, reconnecting, and error states.
- Symbol autocomplete handles unavailable symbols.
- Watchlist reorder preserves or restores order after cancellation.

Bots:

- Wizard prevents moving forward with invalid strategy or parameters.
- Review step summarizes strategy, symbol, risk, and key parameters.
- Create outcome shows success or recoverable failure.
- Performance cards and simulation timeline render unavailable states when
  backend data is missing.

Global:

- Theme toggle persists dark, light, and system settings across refreshes.
- Toast notifications render for success, warning, info, and error.
- Command palette opens with keyboard shortcut and navigates to common pages.
- Mobile navigation works at 360px width without horizontal scrolling.
- Breadcrumbs render for nested routes.
- Error boundary shows retry and navigation actions.

Settings and profile:

- Full name, avatar, and risk level controls render.
- Credential values are masked only.
- Rotate and delete actions require confirmation.
- Notification preferences toggle locally or show unavailable state.
- Connected exchanges show connected, disconnected, error, and unavailable
  states.

## Validation Commands

Run from repo root unless noted:

```bash
git status --short
rg -n "SUPABASE_SERVICE_ROLE_KEY|service_role|eyJ|Authorization: Bearer|console\\.(log|debug|info|warn|error).*token|console\\.(log|debug|info|warn|error).*session" src/web/src src/web/.env.development src/web/.env.mock src/web/.env.production .env.example
rg -n "(^|[^A-Za-z])fetch\\(|axios\\.create\\(" src/web/src --glob "!src/web/src/lib/api-client.ts"
rg -n "new WebSocket|WebSocket\\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts"
rg -n "VITE_SUPABASE_URL|VITE_SUPABASE_ANON_KEY" src/web/src src/web/.env.development src/web/.env.mock .env.example
```

Run from `src/web`:

```bash
npm run build
npm run lint
```

If frontend tests are added:

```bash
npm run test
```

Backend validation is required only if backend routes are added:

```bash
python -m pytest src/apps/tests/ -v
python -c "from src.apps.main import app; print(len(app.routes))"
```

## Completion Evidence

Recorded on 2026-06-02.

Files changed:

- Frontend auth, route protection, dashboard, market, bot wizard, global shell,
  settings, profile, shared API/WebSocket, stores, providers, and UI primitives
  under `src/web/src`.
- Frontend dependency and runtime files: `src/web/package.json`,
  `src/web/package-lock.json`, `src/web/.env.development`, `src/web/.env.mock`,
  `src/web/.env.production`, `src/web/vite-env.d.ts`.
- Documentation and design evidence: `README.md`, `src/web/README.md`,
  `specs/010-auth-ui-enhancements/quickstart.md`, and
  `specs/010-auth-ui-enhancements/tasks.md`.

Dependencies added:

- Runtime: `@supabase/supabase-js`, `react-hook-form`,
  `@hookform/resolvers`, `sonner`, `@dnd-kit/core`, `@dnd-kit/sortable`,
  `@dnd-kit/utilities`.
- Test environment: `jsdom`.

Environment variables added:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Tests added:

- Frontend suite now passes with 38 test files and 72 tests.
- Coverage includes auth schemas, auth store/session migration, auth provider
  restore timeout, protected routes, public auth routes, auth pages, dashboard
  slices, market/watchlist/WebSocket behavior, bot wizard slices, toast/error
  boundary behavior, theme provider, settings, profile, and app routes.

Validation results:

- `npm run build` from `src/web`: PASS.
- `npm run lint` from `src/web`: PASS with one generated MSW worker warning,
  `src/web/public/mockServiceWorker.js` unused eslint-disable directive.
- `npm test` from `src/web`: PASS, 38 files and 72 tests.
- Secret/token scan: PASS for frontend source and frontend env files. Expected
  non-secret matches were the root `.env.example` service-role placeholder and
  token-redaction test/regex fixtures.
- Ad hoc HTTP scan: PASS, no `fetch(` or `axios.create(` usage outside the
  shared API client.
- Raw WebSocket scan: PASS, no `new WebSocket` or `WebSocket(` usage outside
  `src/web/src/lib/websocket-client.ts`.
- Frontend scope scan: PASS, no `backend/app` or `backend/migrations` changes
  were created by this feature.
- Trading safety scan: PASS, `LIVE_TRADING_ENABLED=false` remains documented
  and present in `.env.example`.

Visual review:

- Mock-mode Vite server ran at `http://127.0.0.1:5173`.
- Playwright screenshots were captured under `output/playwright` for login,
  register, forgot password, reset password, dashboard, market, bots, settings,
  profile, protected-route fallback states, and bounded protected-route loading.
- Widths reviewed: 360px, 768px, and 1440px.
- Representative findings: mobile auth forms fit without horizontal scroll;
  dashboard mobile bottom navigation fits; settings controls fit at tablet
  width; desktop market renders shared stream error/unavailable states without
  overlap.
- Expired/offline persisted auth now clears stale auth state after a bounded
  initial restore timeout and redirects to login instead of remaining on the
  loading skeleton.
- `output/playwright/protected-loading-360.png` captures the loading skeleton
  during bounded initial session restore.

Known unavailable backend-backed P2 states:

- Live market prices, real chart data, and AI signal content remain unavailable
  in offline mock-mode review unless the backend and streaming contracts are
  active.
- Bot creation and settings/profile persistence show frontend workflow states,
  but production persistence still depends on the existing backend contracts.

Strategy confirmation:

- Strategy A was followed. No backend auth proxy routes were added.

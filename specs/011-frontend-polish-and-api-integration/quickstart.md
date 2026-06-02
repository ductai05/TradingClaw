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

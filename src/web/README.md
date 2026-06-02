# TradingClaw Web

React, TypeScript, and Vite frontend for the local TradingClaw full-stack app.

## Normal Local Runtime

Normal development calls the real FastAPI backend. Start the backend first:

```powershell
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Then start the frontend:

```powershell
Set-Location src/web
npm install
npm run dev
```

Default local runtime values:

```env
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/market
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Authentication uses the browser-safe Supabase anon key through the frontend
client SDK. Never put a service-role key, JWT secret, exchange credential, or
raw token in any `VITE_*` value.

Auth persistence is controlled by the remember-me toggle. Remembered sessions
use the custom local-storage Supabase adapter; non-remembered sessions use the
custom session-storage adapter. Logout must prune both storage locations.

## Auth and Profile Workflows

Logout is available from the desktop sidebar, the topbar account area, and the
mobile bottom navigation. Each surface uses `LogoutControl`, which calls the
shared auth hook, triggers the Supabase `auth.signOut()` call, emits a Sonner
toast, and redirects to `/login`.

The auth hook always clears local auth state after the remote sign-out attempt.
Cleanup removes the active token from Zustand, clears the remember-me marker,
and prunes both the localStorage and sessionStorage Supabase session adapters.
If the remote sign-out call fails, the user is still signed out locally and sees
a warning toast.

Profile data is loaded and saved through the shared API client at the profile
endpoint defined in `src/web/src/lib/api-contracts.ts`. Both `/profile` and the
Settings profile tab use the same TanStack Query cache, so a successful save
updates the shared profile state without creating isolated frontend fixtures.
The profile UI renders explicit loading, empty, unauthorized, validation-error,
network-error, retry, and save-success states.

Market ticker and watchlist streaming must go through
`src/web/src/lib/websocket-client.ts`. Do not create raw component-level
`WebSocket` instances.

## Explicit Mock Mode

MSW handlers remain available for isolated visual or test-style runs only:

```powershell
Set-Location src/web
npm run dev -- --mode mock
```

`src/web/.env.mock` sets `VITE_ENABLE_MOCKS=true`. Backend outage in normal
development does not enable mocks automatically.

Mock mode does not replace the real authentication flow. UI sections without
backend data should render loading, empty, error, or unavailable states rather
than faking authenticated trading data.

Unit tests must remain offline and deterministic. Mock or fake the Supabase auth
client SDK, HTTP requests, and WebSocket connections. Do not let test execution
make real network calls.

## Validation

```powershell
Set-Location src/web
npm run build
npm run lint
npm test
```

Useful static checks from the repository root:

```powershell
rg -n "SUPABASE_SERVICE_ROLE_KEY|service_role|eyJ|Authorization: Bearer|console\\.(log|debug|info|warn|error).*token|console\\.(log|debug|info|warn|error).*session" src/web/src src/web/.env.development src/web/.env.mock src/web/.env.production .env.example
rg -n "(^|[^A-Za-z])fetch\\(|axios\\.create\\(" src/web/src --glob "!src/web/src/lib/api-client.ts"
rg -n "new WebSocket|WebSocket\\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts"
```

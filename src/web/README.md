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

These values are required at runtime. The source no longer falls back to
hardcoded API, WebSocket, or Supabase endpoints if a `VITE_*` value is missing.

Authentication uses the browser-safe Supabase anon key through the frontend
client SDK. Never put a service-role key, JWT secret, exchange credential, or
raw token in any `VITE_*` value.

Auth persistence is controlled by the remember-me toggle. Remembered sessions
use the custom local-storage Supabase adapter; non-remembered sessions use the
custom session-storage adapter. Logout must prune both storage locations.

Protected app routes wait for auth readiness before rendering child routes or
redirecting. `AuthProvider` publishes the current access token and readiness
state to the shared API client. If a request starts while auth is still
restoring and no token is available yet, the API client waits briefly, re-reads
the token, and only then dispatches the request. If a backend request returns
401 after Authorization was sent, `AuthProvider` performs one shared Supabase
session refresh for concurrent failures and the API client retries the original
request once with the refreshed token. Failed refresh cleanup signs out once and
settles on `/login`.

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

The public auth routes include `/login`, `/register`, `/forgot-password`,
`/reset-password`, and `/docs`. Register links the terms text to
`/docs#policy`, which renders markdown-backed policy and tutorial content from
`docs/tradingclaw-terms.md` and `docs/tradingclaw-tutorial.md`. The docs page
is public so users can review policy, credential setup, trading safety, and AI
usage notes before creating an account.

Forgot-password requests use Supabase Auth and redirect reset links back to
`/reset-password`. The reset route remains available during Supabase recovery
sessions instead of redirecting authenticated recovery users away from the form.
The reset form validates password strength and confirmation locally, then calls
Supabase `updateUser` without logging or storing tokens.

Settings profile now includes a change-password workflow. Users must enter the
current password, new password, and confirmation. The auth hook verifies the
current password by reauthenticating with the current user's email before calling
Supabase `updateUser` with the new password. Password values are not stored in
browser preferences, docs, toasts, or logs.

Profile data is loaded and saved through the shared API client at the profile
endpoint defined in `src/web/src/lib/api-contracts.ts`. The current-user
backend contract is `/profiles/me`; `/profile` remains a frontend route only.
Both `/profile` and the Settings profile tab use the same TanStack Query cache,
so a successful save updates the shared profile state without creating isolated
frontend fixtures. The profile UI renders explicit loading, empty,
unauthorized, validation-error, network-error, retry, and save-success states.

## Dashboard and Observability Workflows

The Dashboard reads monitor data through the shared API client instead of
static fixtures. Status widgets call `GET /monitor/status`; recent alerts call
`GET /monitor/alerts` with a `limit` query parameter. The two queries are kept
independent, so a status failure does not block recent alerts and an alert
failure does not block bot status counts.

Dashboard mappers validate backend payloads with the monitor zod contracts and
return only display-safe view models. Normal runtime does not fabricate market
symbols, bot counts, or portfolio values when backend data is absent. Widgets
render loading, empty, unauthorized, network-error, retry, or unavailable
states at component scope.

Centralized Sonner event helpers live in
`src/web/src/components/shared/toast-events.tsx`. Auth, profile/settings,
credential, dashboard alert, bot, market stream, and error-boundary workflows
should emit toasts through those helpers so each workflow has one observable
path. Dashboard alert toasts are deduplicated by alert id, and the shared
WebSocket client emits warnings for connection errors and exhausted reconnect
attempts. Stale market stream timeout is inline-only and does not emit the
`Market stream is stale.` toast.

## Bot Simulation Workflow

The Bots screen uses Phase 3A simulation endpoints through
`src/web/src/features/bots/bot-simulations-api.ts` and TanStack Query hooks in
`src/web/src/features/bots/use-bot-simulations.ts`. List and create operations
call `GET /bots/simulations` and `POST /bots/simulations`; status refresh and
retry read `GET /bots/simulations/{simulation_id}`. Manual tick and stop
controls remain scoped to `POST /bots/simulations/{simulation_id}/ticks` and
`POST /bots/simulations/{simulation_id}/stop`.

Wizard submissions create backend simulations only. The UI does not fabricate a
frontend-only success state: pending, persisted success, validation error,
network error, and retry states are derived from the mutation result. Retry
preserves the current draft values and resubmits the same supported backend
payload. Allocation, timeframe, and risk level are display and validation
metadata for the frontend review experience; unsupported values are not sent to
the Phase 3A backend contract.

Creating, retrying, or stopping simulations invalidates the bot simulation
query cache and related dashboard monitor state. Unit tests mock the shared API
client, so bot workflow tests remain offline and do not require a running
backend or Supabase project.

## Credential Workflow

The Settings `API Credentials` tab loads real credential metadata
through `src/web/src/features/settings/credentials-api.ts` and the shared API
client. The list call uses `GET /credentials`, delete uses
`DELETE /credentials/{exchange_name}`, and rotate uses the documented backend
`PUT /credentials/{exchange_name}` contract with replacement key values entered
inside the confirmation dialog.

Credential rows render provider labels, masked values, status pills,
permission badges, updated timestamps, and rotate/delete actions. Delete and
rotate both require a glass-styled confirmation dialog before the mutation is
sent. Mutation success invalidates the credential query cache and emits the
centralized Sonner credential toast helpers.

The credential management header always exposes `Add Credential` for empty and
populated lists. In this correction slice the action emits an informational
toast only; backend credential creation remains outside this workflow.

Secret safety rules:

- The mapper forwards only safe display fields into credential UI props.
- Unexpected raw fields from backend responses are ignored before rendering.
- Existing raw credentials are never displayed in the list or dialog summary.
- Replacement values typed during rotation are password fields and are not
  echoed into labels, toasts, docs, or logs.

Backend contract note: current backend documentation shows
`CredentialResponse` returning `exchange_name`, `key_label`, metadata, and
timestamps, but not a dedicated masked API-key value. The frontend supports
`masked_value` and `maskedValue` when the backend provides them; otherwise it
shows a neutral masked metadata placeholder rather than fabricating a real key
fragment.

Market ticker and watchlist streaming must go through
`src/web/src/lib/websocket-client.ts`. Do not create raw component-level
`WebSocket` instances.

Market stream parsing and endpoint construction live in
`src/web/src/features/market/market-stream.ts`. The feature wrapper builds
symbol-scoped URLs from `VITE_WS_URL`, ignores ping or malformed payloads,
normalizes ticker frames into numeric display values, and forwards stream alert
messages into the centralized toast path. Price ticker, watchlist, and selected
chart workflows consume `useMarketStream`, which exposes live, stale,
reconnecting, closed, unauthorized, error, and retry states.

Unit tests should fake the shared WebSocket client or the `useMarketStream`
hook. Component tests must not construct raw `WebSocket` instances; static
checks should continue to allow socket construction only inside
`src/web/src/lib/websocket-client.ts`.

The Market workspace no longer renders `WatchlistSidebar`. The active workspace
uses the ticker, symbol controls, Candlestick Chart, and AI Signal Panel in a
full-width responsive grid.

## Notification Preferences

Notification toggles persist in browser `localStorage` under
`tradingclaw-notification-preferences`. Settings load merges stored boolean
values with defaults and falls back to defaults when storage is missing,
partial, or malformed. Notification storage must contain only UI preferences,
never auth tokens, profile payloads, user ids, raw credentials, or exchange
secrets.

## Backend LLM Configuration

Settings no longer exposes an AI / LLM provider page or any browser-side LLM key
entry. Tutor feedback, news summarization, and optional composite signal
narration use backend-managed Gemini configuration only. Do not add
`VITE_GEMINI_*` variables or direct browser calls to Gemini.

## Premium Responsive UI

The auth, dashboard, market, bot wizard, settings, and profile screens use the
shared HSL token set, glass utilities, reduced-motion guards, stable shell
spacing, and icon-led navigation controls. Theme token, responsive shell, and
skeleton/glass visual-state tests live in:

- `src/web/src/providers/theme-provider.test.tsx`
- `src/web/src/layouts/root-layout.test.tsx`
- `src/web/src/components/shared/skeletons.test.tsx`

Playwright evidence for the approved responsive close-out is saved under:

- `output/playwright/011-auth/`
- `output/playwright/011-dashboard/`
- `output/playwright/011-market/`
- `output/playwright/011-bots/`
- `output/playwright/011-settings-profile/`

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

For the final quality gate, treat `src/web/src/test/websocket-test-utils.ts` as
the allowed fake socket installer for offline tests. Runtime feature code must
still be clean.

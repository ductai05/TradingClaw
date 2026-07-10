# Implementation Plan: Authentication Flow and UI Enhancements

**Branch**: `010-auth-ui-enhancements` | **Date**: 2026-06-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/010-auth-ui-enhancements/spec.md`

## Summary

Implement a complete frontend authentication flow and P2 UI enhancements for the
TradingClaw Vite frontend. Strategy A is selected: the frontend uses the
Supabase client SDK directly for email/password login, registration, password
reset, session refresh, and current-user state. The existing backend continues
to verify Supabase JWTs on protected API calls, so no backend auth proxy routes
are planned.

The first delivery slice builds auth pages, auth provider/store/hooks, protected
routes, Supabase runtime configuration, and JWT attachment through the existing
shared Axios client. The second delivery slice improves dashboard, market, bot,
settings/profile, navigation, theme, toast, mobile, loading, and error states
using the established shadcn/ui, Radix UI, and TailwindCSS stack.

## Technical Context

**Language/Version**: TypeScript with React 19.2, Vite 8, and TailwindCSS 4 for
the frontend. Python 3.12+ and FastAPI remain backend runtime context only if
Strategy B is reopened.

**Primary Dependencies**: Existing frontend dependencies include React Router
6.30.3, TanStack Query 5, Zustand 5, Axios, Zod 4, lightweight-charts,
shadcn/ui, Radix UI, TailwindCSS 4, and lucide-react. Add
`@supabase/supabase-js`, `react-hook-form`, `@hookform/resolvers`, `sonner`, and
sortable drag support for the watchlist, preferably `@dnd-kit/core`,
`@dnd-kit/sortable`, and `@dnd-kit/utilities`.

**Storage**: Supabase Auth manages the browser auth session. Zustand stores auth
view state, user metadata, loading/error state, and remember-me preference.
Remembered sessions use local storage; non-remembered sessions use session
storage through custom Supabase storage adapters. When remember-me changes for
an active session, the auth layer migrates the current session between the two
adapters and removes the stale copy. Full logout clears both local storage and
session storage auth records. UI preferences such as theme, watchlist order, and
notification preferences use local storage until backend profile or preference
endpoints are available.

**Testing**: Frontend TypeScript production build, component or hook tests for
auth provider/store/protected routes/forms, explicit password-policy fixtures,
remember-me storage migration, manual responsive smoke checks, and static scans
for hardcoded Vite config, Supabase keys, API URLs, unauthorized raw WebSocket
construction, and production token logging. All frontend unit tests must remain
offline and deterministic with zero real network calls. Supabase auth client SDK
behavior, HTTP requests, and WebSocket connections must be 100% mocked or
replaced by local fakes. Backend pytest is required only if Strategy B or
unrelated backend routes are added later.

**Target Platform**: Vite frontend served locally on port 5173 and deployed as a
browser SPA that calls the existing FastAPI backend and Supabase Auth.

**Project Type**: Frontend app with existing backend integration.

**Performance Goals**:

- Auth initialization resolves to authenticated, unauthenticated, or error state
  within 2 seconds after app load in normal local conditions.
- Anonymous users are redirected away from protected routes within 2 seconds
  without protected content flashing first.
- Auth form validation feedback appears during input changes.
- Dashboard, market, bots, alerts, settings, and auth pages remain usable at
  360px mobile width and desktop widths without horizontal scrolling.
- `npm run build` completes without TypeScript or Vite errors.

**Constraints**:

- Strategy A is selected. Backend proxy auth endpoints are out of scope.
- Frontend application code must stay under `src/web/src`.
- Supabase URL, Supabase anon key, API URL, WebSocket URL, and mock-mode flags
  must come from `VITE_*` variables. Do not hardcode Supabase keys, API URLs, or
  secrets.
- Auth tokens must not be logged in production builds or surfaced in UI, error
  messages, dev debug panels, demo docs, or screenshots.
- All protected backend API calls must use `src/web/src/lib/api-client.ts` or
  shared wrappers that delegate to it.
- Browser WebSocket calls must use `src/web/src/lib/websocket-client.ts` or
  shared wrappers that delegate to it; feature components must not construct
  raw `WebSocket` instances.
- UI must use shadcn/ui, Radix UI primitives, TailwindCSS 4, and existing shared
  component conventions.
- Public social login controls are placeholders only and must not start OAuth.
- Real trading remains disabled. This feature must not enable live trading.
- Backend principles apply if Strategy B is later selected or if backend routes
  are added for settings/profile persistence.

**Scale/Scope**:

- P1: auth pages, Supabase client, auth provider, auth hook, Zustand auth store,
  protected route wrapper, App routing, token attachment, reset-password flow,
  env typings, env examples, and auth validation.
- P2: auth page visual system, dashboard overhaul, market workspace, bot wizard,
  global theme/toast/command/breadcrumb/mobile/error-boundary improvements, and
  settings/profile UI.
- Existing protected routes: `/`, `/market/*`, `/bots`, `/alerts`, `/journal`,
  `/reports`.
- New protected routes planned for settings/profile: `/settings`, `/profile`.
- Public routes: `/login`, `/register`, `/forgot-password`, `/reset-password`.

**Trading Safety**: This is not a trading execution feature.
`LIVE_TRADING_ENABLED=false` remains the default. Bot UI changes must not create
or imply live trading permission beyond existing backend contracts.

**Secret Handling**: No raw API keys, secret keys, JWT secrets, Fernet keys,
exchange credentials, Supabase service-role keys, or auth tokens may be exposed
in source, logs, responses, docs, demos, collections, screenshots, or UI.
Frontend uses `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`,
`VITE_WS_URL`, and `VITE_ENABLE_MOCKS`.

**FastAPI/OpenAPI Contract**: N/A for Strategy A. No backend routes are planned.
If Strategy B is reopened, add FastAPI route models, auth response models, error
models, OpenAPI contract tests, backend docs, and demo updates for
`POST /api/v1/auth/login`, `POST /api/v1/auth/register`,
`POST /api/v1/auth/forgot-password`, and `POST /api/v1/auth/refresh`.

**Frontend Discipline**: PASS. Application code stays under `src/web/src`, all
frontend config comes from `VITE_*` variables, auth tokens are not logged in
production, all backend API calls go through the shared API client, all
browser WebSocket calls go through the shared WebSocket client, and UI uses the
established shadcn/ui, Radix UI, and TailwindCSS component stack.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | Strategy A avoids backend routes. If Strategy B is reopened, backend work must use `src/apps`. |
| Database scripts under `src/db` | N/A | No database migration is planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | Feature does not enable live trading. |
| No raw secrets exposed | PASS | Supabase config uses Vite env variables; tokens are not logged or rendered. |
| Frontend code under `src/web/src` | PASS | All planned frontend code belongs under the approved frontend root. |
| Frontend config from `VITE_*` env vars | PASS | Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; keep existing API, WS, and mock vars. |
| No production auth token logging | PASS | Auth provider, store, API interceptors, and errors must redact tokens. |
| Frontend uses shared API client | PASS | Existing `api-client.ts` is the backend request boundary and already supports a token provider; planned real-time browser connections use shared `websocket-client.ts`. |
| Frontend uses established UI library | PASS | New UI uses shadcn/ui, Radix UI, TailwindCSS, lucide-react, and existing shared components. |
| Unit tests planned | PASS | Plan includes auth provider/store/route/form tests plus build validation. |
| FastAPI OpenAPI docs planned | N/A | No backend HTTP contract changes under Strategy A. |
| Docs update planned | PASS | Update feature quickstart and frontend README or env docs for auth setup. |
| Demo or minimal runnable example planned | PASS | Quickstart covers local Supabase env, auth routes, protected routes, and UI smoke checks. |

No gate fails. Backend gates become active if Strategy B or backend settings
routes are introduced later.

## Phase 0 Research

Phase 0 resolves the requested research areas and records decisions in
[research.md](research.md).

Required research areas:

1. Supabase client SDK integration patterns for email/password sign-in,
   registration, password reset, auth events, session persistence, and JWT
   attachment.
2. shadcn/ui auth page examples, accessible form validation with Zod, and Vite
   dark-mode theme persistence.
3. React Router protected route patterns using layout routes, current location
   state, redirects, and nested protected route rendering.
4. Local frontend inventory for current routing, shared API client, missing auth
   provider/store, available shadcn/ui components, and missing dependencies.

Research commands:

```powershell
Get-Content -LiteralPath src/web/package.json
Get-Content -LiteralPath src/web/src/App.tsx
Get-Content -LiteralPath src/web/src/lib/api-client.ts
Get-Content -LiteralPath src/web/src/vite-env.d.ts
Get-ChildItem -LiteralPath src/web/src/components -Recurse -Depth 2
Get-ChildItem -LiteralPath src/web/src/lib -Recurse -Depth 2
```

Official sources:

- Supabase password auth and reset flow: https://supabase.com/docs/guides/auth/passwords
- Supabase JS auth overview: https://supabase.com/docs/reference/javascript/auth-api
- Supabase auth state changes: https://supabase.com/docs/reference/javascript/auth-onauthstatechange
- shadcn/ui login blocks: https://ui.shadcn.com/blocks/login
- shadcn/ui forms with React Hook Form and Zod: https://ui.shadcn.com/docs/forms/react-hook-form
- shadcn/ui dark mode for Vite: https://ui.shadcn.com/docs/dark-mode/vite
- React Router Outlet: https://reactrouter.com/api/components/Outlet
- React Router Navigate: https://reactrouter.com/api/components/Navigate
- React Router useLocation: https://reactrouter.com/api/hooks/useLocation

## Phase 1 Design

Phase 1 outputs:

- [data-model.md](data-model.md): auth, UI preference, dashboard, market,
  watchlist, bot, settings, toast, route-access, and command-palette entities.
- [contracts/frontend-auth-ui-contract.md](contracts/frontend-auth-ui-contract.md):
  public/protected route contract, auth method contract, env contract, shared
  API client contract, and UI state contract.
- [quickstart.md](quickstart.md): local env setup, dependency install, auth flow
  smoke checks, P2 UI smoke checks, build validation, and static scans.
- Updated `AGENTS.md` plan pointer to this plan.

### Auth Architecture

Use Strategy A with these frontend modules:

```text
src/web/src/lib/supabase.ts
src/web/src/stores/auth-store.ts
src/web/src/providers/auth-provider.tsx
src/web/src/hooks/use-auth.ts
src/web/src/components/shared/protected-route.tsx
src/web/src/features/auth/pages/login-page.tsx
src/web/src/features/auth/pages/register-page.tsx
src/web/src/features/auth/pages/forgot-password-page.tsx
src/web/src/features/auth/pages/reset-password-page.tsx
src/web/src/features/auth/components/
src/web/src/features/auth/schemas.ts
src/web/src/features/auth/types.ts
```

Auth flow:

1. `supabase.ts` initializes the client from `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`.
2. A custom Supabase storage adapter writes sessions to local storage for
   remember-me and session storage for browser-session-only mode. If the
   remember-me selection changes while a session is active, the auth layer
   copies the current session into the newly selected adapter, removes the stale
   copy from the previous adapter, updates Zustand state, and keeps the API
   token provider pointed at the active session.
3. `auth-store.ts` tracks `user`, `session`, `accessToken`, `rememberMe`,
   `loading`, `error`, and `lastAuthEvent` without logging token values.
4. `auth-provider.tsx` initializes the current session, subscribes to Supabase
   auth state changes, updates the store, and calls `setApiAuthTokenProvider`.
5. `use-auth.ts` exposes `login`, `logout`, `register`, `forgotPassword`,
   `resetPassword`, `getCurrentUser`, `isAuthenticated`, `loading`, and `error`.
6. `protected-route.tsx` renders loading skeletons while auth initializes,
   renders nested routes through `<Outlet />` when authenticated, and redirects
   to `/login` with previous location state when unauthenticated or expired.
7. Axios request interception reuses the existing shared API client token
   provider and never reads tokens from ad hoc feature code.
8. Logout signs out of Supabase, clears auth state, removes the API token
   provider value, and prunes both local storage and session storage auth
   records.

### Password Policy

Auth form schemas and password strength helpers enforce the project password
policy: at least 8 characters with at least one uppercase letter, one lowercase
letter, one number, and one special character. Tests use mocked policy fixtures
for failing and passing examples so the validation behavior remains stable even
if the managed auth provider later tightens its own server-side policy.

### Routing Design

Update `src/web/src/App.tsx` to separate public auth routes from protected app
routes:

```text
/login
/register
/forgot-password
/reset-password
/
/market
/market/:symbol
/bots
/alerts
/journal
/reports
/settings
/profile
```

Public auth pages use an `AuthLayout`. Protected pages use `ProtectedRoute` as
a layout wrapper around `RootLayout`. Authenticated users visiting `/login`,
`/register`, or `/forgot-password` should be redirected to the previous
protected destination or `/`.

### UI Component Hierarchy

Use shadcn/ui primitives and existing shared components. Add missing primitives
as local components under `src/web/src/components/ui` rather than importing
unowned UI code from outside the app.

Planned shared components:

```text
src/web/src/components/shared/protected-route.tsx
src/web/src/components/shared/theme-toggle.tsx
src/web/src/components/shared/app-breadcrumbs.tsx
src/web/src/components/shared/error-boundary.tsx
src/web/src/components/shared/skeletons.tsx
src/web/src/components/shared/command-palette.tsx
src/web/src/components/shared/bottom-nav.tsx
src/web/src/components/shared/toast-events.tsx
```

Planned UI primitives to add if absent:

```text
input, label, checkbox, field, form helpers, progress, skeleton, tabs, select,
dropdown-menu, command, sonner, avatar, breadcrumb, switch, alert-dialog,
radio-group, textarea, popover
```

P2 feature hierarchy:

```text
src/web/src/features/dashboard/components/
src/web/src/features/market/components/
src/web/src/features/bots/components/
src/web/src/features/alerts/
src/web/src/features/settings/
src/web/src/features/profile/
```

### Realtime Data Access

Add `src/web/src/lib/websocket-client.ts` as the only browser WebSocket
construction boundary for this feature. The shared client reads `VITE_WS_URL`,
uses the auth token provider when a protected connection requires a session,
normalizes connection states such as live, stale, reconnecting, closed, and
error, redacts token-bearing details from errors, and exposes subscribe or
unsubscribe helpers for ticker, alert, and watchlist consumers.

Market ticker and watchlist real-time components must use this shared client or
feature-level wrappers that delegate to it. They must not call `new WebSocket`,
`WebSocket(...)`, or ad hoc socket helpers inside feature components.

### Global Feedback and Error Recovery

Toast events are centralized in `src/web/src/components/shared/toast-events.tsx`
and mounted once by the root application provider tree. Workflow components
emit success, validation, and recoverable failure notifications through these
helpers.

The global React error boundary must also emit an unexpected-error toast through
`toast-events.tsx` when it catches an unhandled application error. The toast is
shown before the fallback boundary UI so users receive immediate warning
feedback and still retain retry or navigation actions.

### Theme System

FR-025 is the global application layer. Add
`src/web/src/providers/theme-provider.tsx` using the shadcn Vite pattern: theme
values `dark`, `light`, and `system`; default `dark`; storage key
`tradingclaw-ui-theme`; apply theme classes to `document.documentElement`.
FR-035 is the settings control that invokes this provider to change the saved
preference. Expose a mode toggle through shared navigation and settings. Store
feature preferences separately from auth tokens.

### Validation Strategy

- Add frontend tests for auth store persistence mode, remember-me migration and
  full logout cleanup, auth provider session initialization,
  login/register/forgot/reset form validation with mocked password-policy
  fixtures, protected-route redirects, token-expiry handling, and unexpected
  error boundary toast behavior.
- Enforce that Supabase auth SDK behavior, HTTP calls, and WebSocket
  connections are mocked or faked locally in unit tests. Unit tests must remain
  offline and deterministic with zero real network calls.
- Run `npm run build` from `src/web`.
- Run static scans for hardcoded Supabase keys, hardcoded API URLs outside env
  files, `console.log` token logging, ad hoc `fetch` or Axios usage outside the
  shared client, unauthorized raw `WebSocket` construction outside
  `src/web/src/lib/websocket-client.ts`, and frontend code outside
  `src/web/src`.
- Run manual smoke checks for public auth pages, protected route redirects,
  dashboard, market, bot wizard, settings/profile, theme persistence, toast,
  command palette, mobile navigation, and error boundary retry.

## Project Structure

### Documentation (this feature)

```text
specs/010-auth-ui-enhancements/
|-- spec.md
|-- plan.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- frontend-auth-ui-contract.md
`-- checklists/
    `-- requirements.md
```

### Source Code (repository root)

```text
src/web/
|-- package.json
|-- .env.development
|-- .env.mock
|-- src/
|   |-- App.tsx
|   |-- main.tsx
|   |-- vite-env.d.ts
|   |-- lib/
|   |   |-- supabase.ts
|   |   |-- api-client.ts
|   |   |-- websocket-client.ts
|   |   `-- api-errors.ts
|   |-- stores/
|   |   `-- auth-store.ts
|   |-- providers/
|   |   |-- auth-provider.tsx
|   |   `-- theme-provider.tsx
|   |-- hooks/
|   |   |-- use-auth.ts
|   |   `-- use-theme.ts
|   |-- components/
|   |   |-- shared/
|   |   `-- ui/
|   |-- features/
|   |   |-- auth/
|   |   |-- dashboard/
|   |   |-- market/
|   |   |-- bots/
|   |   |-- alerts/
|   |   |-- settings/
|   |   `-- profile/
|   `-- types/

src/apps/                         # No planned changes under Strategy A
src/db/                           # No planned changes
docs/backend/                     # Update only if backend behavior changes
```

**Structure Decision**: This is a frontend-first feature under `src/web/src`.
No backend or database files are planned. Strategy B would reopen planning and
add backend routes under `src/apps` plus docs under `docs/backend`.

## Post-Design Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Backend code under `src/apps` | N/A | Strategy A has no backend auth proxy routes. |
| Database scripts under `src/db` | N/A | No schema change is planned. |
| `LIVE_TRADING_ENABLED=false` default preserved | PASS | No live trading behavior is introduced. |
| No raw secrets exposed | PASS | Vite env vars hold frontend public config; service-role and backend secrets stay server-only. |
| Frontend code under `src/web/src` | PASS | All planned frontend modules stay under `src/web/src`. |
| Frontend config from `VITE_*` env vars | PASS | Add Supabase Vite vars and keep existing API, WS, and mock vars. |
| No production auth token logging | PASS | Token logging is explicitly forbidden and validated by static scan. |
| Frontend uses shared API client | PASS | Existing `api-client.ts` remains the only backend HTTP boundary, and planned browser WebSocket access is centralized in `websocket-client.ts`. |
| Frontend uses established UI library | PASS | New UI uses shadcn/ui, Radix UI, TailwindCSS, and local shared components. |
| Unit tests planned | PASS | Auth and route tests plus frontend build validation are planned. |
| FastAPI OpenAPI docs planned | N/A | No backend API change in Strategy A. |
| Docs update planned | PASS | Quickstart and frontend env docs must be updated. |
| Demo or minimal runnable example planned | PASS | Quickstart defines local auth and UI smoke checks. |

## Complexity Tracking

No constitution violations require justification.

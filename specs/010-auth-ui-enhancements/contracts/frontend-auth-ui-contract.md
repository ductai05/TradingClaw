# Frontend Auth and UI Contract

**Feature**: 010-auth-ui-enhancements  
**Date**: 2026-06-01  
**Scope**: Browser frontend contract for authentication, route access, shared
API authorization, and UI state behavior.

## Strategy Contract

Strategy A is authoritative for this feature.

- Frontend authenticates directly with Supabase Auth.
- Backend proxy auth routes are not part of this contract.
- The backend receives Supabase JWTs through the existing shared API client.
- If Strategy B is reopened, this contract must be replaced or extended with
  FastAPI endpoint contracts and OpenAPI tests.

## Environment Contract

Required frontend environment variables:

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | `https://project-ref.supabase.co` | Supabase project URL. |
| `VITE_SUPABASE_ANON_KEY` | Yes | `<anon-public-key>` | Browser-safe anon key only, never service-role key. |
| `VITE_API_URL` | Yes | `http://localhost:8000/api/v1` | Existing backend API root. |
| `VITE_WS_URL` | Yes | `ws://localhost:8000/ws/market` | Existing market WebSocket root. |
| `VITE_ENABLE_MOCKS` | Yes | `false` | `true` only for explicit mock mode. |

Rules:

- Source code must not contain literal Supabase project URLs, anon keys, service
  role keys, API URLs, WebSocket URLs, JWTs, or exchange credentials.
- `src/web/src/vite-env.d.ts` must declare all Vite variables used by this
  feature.
- `.env.development`, `.env.mock`, and `.env.example` must use placeholders or
  local defaults only.

## Public Route Contract

| Route | Purpose | Access | Expected Behavior |
| --- | --- | --- | --- |
| `/login` | Sign in | Public | Shows email/password form, remember-me checkbox, register link, forgot-password link, disabled social placeholders. |
| `/register` | Create account | Public | Shows email, full name, password, confirm password, terms acceptance, disabled social placeholders. |
| `/forgot-password` | Request reset link | Public | Accepts email and confirms reset request without account enumeration. |
| `/reset-password` | Set new password | Public recovery route | Handles Supabase recovery callback and updates password when recovery session is valid. |

Authenticated users visiting public auth pages should be redirected to the
saved return destination or `/`.

## Protected Route Contract

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Dashboard | Protected |
| `/market` | Market default route | Protected |
| `/market/:symbol` | Market symbol route | Protected |
| `/bots` | Bot management | Protected |
| `/alerts` | Alerts | Protected |
| `/journal` | Journal | Protected |
| `/reports` | Reports | Protected |
| `/settings` | Settings | Protected |
| `/profile` | Profile editor | Protected |

Protected route behavior:

- `initializing`: render a full-page skeleton and do not render protected page
  content.
- `authenticated`: render the protected layout and matching child route.
- `unauthenticated` or `expired`: redirect to `/login` with `replace=true` and
  safe return state.
- `error`: show a recoverable auth error with retry and sign-in action.

## Auth Hook Contract

`useAuth()` returns:

| Field or Method | Type | Behavior |
| --- | --- | --- |
| `user` | `AuthUser | null` | Current authenticated user metadata. |
| `session` | `AuthSession | null` | Current session metadata, with token fields internal only. |
| `loading` | `boolean` | True during initialization or active auth request. |
| `error` | `AuthError | null` | Normalized safe error. |
| `isAuthenticated` | `boolean` | True only when a valid session and user exist. |
| `login(input)` | async function | Signs in with email/password and applies remember-me storage mode. |
| `register(input)` | async function | Creates account with email/password and full-name metadata. |
| `logout()` | async function | Signs out, clears store, clears API token provider. |
| `forgotPassword(email)` | async function | Sends password reset link to configured reset route. |
| `resetPassword(input)` | async function | Updates password during recovery session. |
| `getCurrentUser()` | async function | Refreshes current user and session state. |

Token rules:

- Hook consumers must not receive raw refresh token values.
- Access token may be provided only through the shared API client token provider.
- No hook method may log Supabase session objects in production.

## Auth Store Contract

`auth-store.ts` persists:

| Field | Persistence | Notes |
| --- | --- | --- |
| `user` | Local state and optional local storage metadata | No token-bearing payloads. |
| `rememberMe` | Local storage | Controls Supabase auth storage mode. |
| `loading` | Memory | Request and initialization state. |
| `error` | Memory | Redacted safe error only. |
| `lastAuthEvent` | Memory | Useful for password recovery and refresh handling. |

The store may keep `accessToken` internally for API client integration if
needed, but it must not expose token values to UI components or logs.

## Shared API Client Contract

The existing `src/web/src/lib/api-client.ts` remains the only backend HTTP
request boundary.

Rules:

- Auth provider calls `setApiAuthTokenProvider()` with a function that returns
  the current Supabase access token or null.
- Request interceptor attaches `Authorization: Bearer <token>` only when a
  valid token exists.
- Response interceptor normalizes 401 and 403 into recoverable unauthorized
  states.
- On expired or invalid token, auth state is cleared and protected routes
  redirect to `/login`.
- Feature components must call shared API wrappers, not raw `fetch` or new
  Axios instances.

## Form Validation Contract

| Form | Required Fields | Key Validation |
| --- | --- | --- |
| Login | email, password, rememberMe | Valid email and present password. |
| Register | email, fullName, password, confirmPassword, acceptedTerms | Valid email, full name present, password policy met, passwords match, terms accepted. |
| Forgot Password | email | Valid email and non-enumerating success response. |
| Reset Password | password, confirmPassword | Password policy met, passwords match, recovery session valid. |

Validation behavior:

- Validation runs during input changes and on submit.
- Field errors are associated with controls through accessible invalid states.
- Submit buttons show pending state and prevent duplicate submission.
- Failed auth requests preserve user input except password fields when security
  handling requires clearing them.

## UI State Contract

Every protected data region must support:

- `loading`: skeleton state, no spinner-only region.
- `ready`: populated state.
- `empty`: no user data available.
- `partial`: some sections available and others unavailable.
- `unauthorized`: session expired or user lacks access.
- `error`: recoverable failure with retry action.
- `unavailable`: backend source is not available in this feature.

## P2 UI Contract

Dashboard:

- Portfolio value card with compact trend visualization.
- Active bots status grid with running, triggered, stopped, and unavailable
  states.
- Recent alerts timeline with severity cues.
- Market overview cards with compact chart previews.
- Quick actions for create bot, view market, and check alerts.

Market:

- Large chart workspace with timeframe selector.
- Ticker bar with live, stale, closed, reconnecting, and error states.
- Symbol search with autocomplete.
- Watchlist sidebar with reorder behavior and persistence fallback.

Bots:

- Wizard steps: strategy, parameters, review, create result.
- Price level visualization for trailing stop and OCO when available.
- Performance summary cards.
- Simulation history timeline.

Global:

- Dark/light/system theme selector with persistence.
- Toast notifications for auth, alerts, bot events, and errors.
- Command palette available through keyboard shortcut.
- Mobile bottom navigation when sidebar collapses.
- Breadcrumb navigation.
- Error boundary with retry and navigation actions.

Settings and profile:

- Profile editor for full name, avatar, and risk level where supported.
- Masked credential management with rotate and delete confirmations.
- Notification preference toggles.
- Theme preference selector.
- Connected exchanges status dashboard.

## Accessibility and Responsive Contract

- Auth forms must have labels, accessible error messages, keyboard focus order,
  and disabled states.
- Social login placeholders must be disabled or clearly marked as future
  availability.
- Mobile layout must remain usable at 360px width without horizontal scrolling.
- Icon-only buttons must have accessible labels or tooltips.
- Color-coded status indicators must also include non-color labels or icons.

## Validation Contract

Required validation before implementation is complete:

- Frontend build succeeds.
- Auth provider initializes and tears down subscriptions without leaking state.
- Protected routes redirect unauthenticated and expired sessions to `/login`.
- Login, registration, forgot-password, and reset-password forms validate
  required fields and display safe errors.
- API client attaches bearer token only through the shared token provider.
- Static scan finds no hardcoded Supabase keys, service-role keys, API URLs
  outside approved env examples, raw token logging, or frontend app code outside
  `src/web/src`.
- Responsive smoke checks cover auth pages, dashboard, market, bots, settings,
  profile, and mobile navigation.

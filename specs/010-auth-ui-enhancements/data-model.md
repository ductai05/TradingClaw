# Data Model: Authentication Flow and UI Enhancements

**Feature**: 010-auth-ui-enhancements  
**Date**: 2026-06-01

## Entity: Anonymous Visitor

**Purpose**: Represents a browser user without a valid authenticated session.

**Fields**:

- `intendedPath`: string, optional, protected route requested before redirect
- `authPage`: `login | register | forgot-password | reset-password`
- `formState`: current public form input and validation state

**Validation Rules**:

- Anonymous visitors must not see protected route content.
- Public auth routes remain accessible without a session.

**State Transitions**:

- `anonymous -> authenticating`: user submits login or register form.
- `anonymous -> reset-requested`: user submits forgot-password form.
- `anonymous -> authenticated`: valid session is established through login,
  registration with session, or reset callback.

## Entity: Authenticated User

**Purpose**: Represents the signed-in user available to protected UI and API
calls.

**Fields**:

- `id`: string, required
- `email`: string, required
- `fullName`: string, optional
- `avatarUrl`: string, optional
- `riskLevel`: `low | medium | high`, optional
- `createdAt`: ISO datetime, optional
- `updatedAt`: ISO datetime, optional

**Relationships**:

- Has one active `Authentication Session`.
- Has one `User Preference` set.
- May have many `Credential Display` records.
- May own many `Watchlist Item` records and `Bot Draft` records.

**Validation Rules**:

- Email must be normalized for display and comparison.
- Full name must be trimmed before persistence.
- Avatar URL must be safe to render and must not expose tokens.

## Entity: Authentication Session

**Purpose**: Tracks Supabase-backed session state used by UI guards and API
authorization.

**Fields**:

- `accessToken`: string, optional, never logged or rendered
- `refreshToken`: string, optional, never logged or rendered
- `expiresAt`: Unix timestamp or ISO datetime, optional
- `user`: `Authenticated User`, optional
- `rememberMe`: boolean
- `storageMode`: `local | session`
- `status`: `initializing | authenticated | unauthenticated | expired | error`
- `lastAuthEvent`: `initial_session | signed_in | signed_out | token_refreshed | user_updated | password_recovery`, optional
- `error`: `Auth Error`, optional

**Validation Rules**:

- Tokens must remain internal to the auth provider, store, and shared API client.
- Expired or invalid sessions must transition to unauthenticated or expired
  before protected route content renders.
- `rememberMe=true` maps to local storage.
- `rememberMe=false` maps to session storage.

**State Transitions**:

- `initializing -> authenticated`: valid current session found.
- `initializing -> unauthenticated`: no session found.
- `authenticated -> expired`: token refresh fails or backend returns
  unauthorized.
- `authenticated -> unauthenticated`: user logs out.
- `expired -> unauthenticated`: stale session is cleared.
- `password_recovery -> authenticated`: reset callback establishes temporary
  session for password update.

## Entity: Auth Error

**Purpose**: Normalized authentication error for form and route feedback.

**Fields**:

- `code`: string
- `message`: string
- `source`: `supabase | network | validation | route | unknown`
- `recoverable`: boolean
- `field`: string, optional

**Validation Rules**:

- Must not include tokens, refresh tokens, authorization headers, raw provider
  payloads, or secret-bearing URLs.
- User-facing messages should be safe and non-enumerating for login and
  registration failures.

## Entity: Login Form

**Fields**:

- `email`: string, required
- `password`: string, required
- `rememberMe`: boolean

**Validation Rules**:

- Email must be syntactically valid.
- Password must be present.
- Remember-me selection must be applied before session persistence is written.

## Entity: Registration Form

**Fields**:

- `email`: string, required
- `password`: string, required
- `confirmPassword`: string, required
- `fullName`: string, required
- `acceptedTerms`: boolean, required

**Validation Rules**:

- Email must be syntactically valid.
- Full name must meet minimum length and trim whitespace.
- Password must meet project strength policy.
- Confirm password must match password.
- Terms must be accepted before submission.

## Entity: Password Reset Request

**Fields**:

- `email`: string, required
- `redirectTo`: string, required
- `status`: `idle | submitting | sent | error`

**Validation Rules**:

- Email must be syntactically valid.
- Redirect URL must point to the configured reset-password page.
- Success messaging must not expose whether an account exists.

## Entity: Password Update Form

**Fields**:

- `password`: string, required
- `confirmPassword`: string, required
- `recoverySessionStatus`: `pending | valid | expired | invalid`

**Validation Rules**:

- Password must meet project strength policy.
- Confirm password must match password.
- A valid recovery session is required to update the password.

## Entity: User Preference

**Fields**:

- `theme`: `dark | light | system`
- `notificationChannels`: object with email, in-app, and push booleans
- `riskLevel`: `low | medium | high`, optional
- `watchlistOrder`: string array
- `commandPaletteRecents`: string array

**Validation Rules**:

- Theme must default to `dark`.
- Preferences persist locally until backend persistence is available.
- Preference values must be resilient to missing or malformed local storage.

## Entity: Credential Display

**Fields**:

- `id`: string
- `provider`: string
- `label`: string
- `maskedKey`: string
- `status`: `connected | disconnected | error | unavailable`
- `lastRotatedAt`: ISO datetime, optional
- `permissions`: string array

**Validation Rules**:

- Raw key, secret, and token values must never be stored in this entity.
- Rotate and delete actions require confirmation.
- Unsupported actions render unavailable state rather than fake success.

## Entity: Exchange Connection Status

**Fields**:

- `provider`: string
- `status`: `connected | disconnected | error | unavailable`
- `lastCheckedAt`: ISO datetime, optional
- `message`: string, optional

**Validation Rules**:

- Error messages must not include credentials or provider signatures.
- Unknown providers render unavailable state.

## Entity: Dashboard Summary

**Fields**:

- `portfolioValue`: number, optional
- `portfolioTrend`: array of `{ timestamp, value }`
- `activeBots`: `Bot Status Summary[]`
- `recentAlerts`: `Alert Summary[]`
- `marketCards`: `Market Overview Card[]`
- `quickActions`: `Quick Action[]`
- `status`: `loading | ready | empty | partial | error | unauthorized`

**Validation Rules**:

- Partial data must render section-level fallbacks.
- Currency and price values must use consistent formatting.

## Entity: Bot Status Summary

**Fields**:

- `id`: string
- `name`: string
- `status`: `running | triggered | stopped | unavailable`
- `strategy`: string
- `symbol`: string, optional
- `updatedAt`: ISO datetime, optional

**Validation Rules**:

- Running, triggered, stopped, and unavailable statuses require distinct visual
  treatment.

## Entity: Alert Summary

**Fields**:

- `id`: string
- `title`: string
- `severity`: `info | warning | critical`
- `createdAt`: ISO datetime
- `message`: string, optional

**Validation Rules**:

- Severity must map to consistent colors and icons.

## Entity: Market Overview Card

**Fields**:

- `symbol`: string
- `lastPrice`: number, optional
- `changePercent`: number, optional
- `sparkline`: array of `{ timestamp, value }`
- `status`: `loading | ready | stale | error | unavailable`

**Validation Rules**:

- Missing market data must render unavailable or empty state.
- Sparkline data must not resize its parent layout unexpectedly.

## Entity: Watchlist Item

**Fields**:

- `symbol`: string
- `displayName`: string, optional
- `order`: number
- `provider`: string
- `lastPrice`: number, optional
- `status`: `ready | stale | error | unavailable`

**Validation Rules**:

- Symbols must be unique within a watchlist.
- Drag cancellation must preserve the previous order.
- Persistence failures must not corrupt visible state.

## Entity: Bot Draft

**Fields**:

- `draftId`: string
- `step`: `strategy | parameters | review | creating | created | error`
- `strategy`: string, optional
- `symbol`: string, optional
- `parameters`: object
- `reviewAccepted`: boolean
- `validationErrors`: `Record<string, string>`

**Validation Rules**:

- Strategy is required before parameter configuration.
- Required strategy parameters must be complete before review.
- Review must be accepted before create.
- Mutating actions must not use unsafe automatic retry.

**State Transitions**:

- `strategy -> parameters`: strategy selected.
- `parameters -> review`: parameters validate.
- `review -> creating`: user submits create.
- `creating -> created`: backend or simulation create succeeds.
- `creating -> error`: create fails with recoverable error.

## Entity: Bot Performance Summary

**Fields**:

- `botId`: string
- `profitLoss`: number, optional
- `winRate`: number, optional
- `drawdown`: number, optional
- `tradesCount`: number, optional
- `timeline`: `Simulation Event[]`
- `status`: `ready | empty | error | unavailable`

**Validation Rules**:

- Missing metrics render unavailable state.
- Timeline events must be ordered newest or oldest consistently by UI section.

## Entity: Toast Event

**Fields**:

- `id`: string
- `type`: `success | info | warning | error`
- `title`: string
- `description`: string, optional
- `source`: `auth | bot | alert | market | settings | system`

**Validation Rules**:

- Toast descriptions must not include raw tokens, credentials, or secrets.
- Errors that require action should include a retry or navigation affordance.

## Entity: Command Palette Action

**Fields**:

- `id`: string
- `label`: string
- `keywords`: string array
- `route`: string, optional
- `requiresAuth`: boolean
- `disabledReason`: string, optional

**Validation Rules**:

- Anonymous users can only see public auth-safe actions.
- Disabled future actions must be visibly disabled and non-executing.

## Entity: Route Access State

**Fields**:

- `route`: string
- `access`: `public | protected`
- `authStatus`: `initializing | authenticated | unauthenticated | expired`
- `redirectTo`: string, optional
- `returnTo`: string, optional

**Validation Rules**:

- Protected route content renders only when `authStatus=authenticated`.
- Redirects to `/login` preserve intended route in safe location state.

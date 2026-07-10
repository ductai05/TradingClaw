# Research: Authentication Flow and UI Enhancements

**Feature**: 010-auth-ui-enhancements  
**Date**: 2026-06-01

## Decision 1: Use Supabase Client SDK in the frontend

**Decision**: Use Strategy A. Add `@supabase/supabase-js` to `src/web` and
create `src/web/src/lib/supabase.ts` initialized from `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY`.

**Rationale**:

- The backend already verifies Supabase JWTs, so adding proxy auth endpoints
  would duplicate auth behavior and expand backend surface area without current
  user value.
- Supabase password auth supports email registration, email/password sign-in,
  reset email requests, and password updates through the client SDK.
- Supabase auth state events provide the right integration point for
  initializing auth state, reacting to sign-in, sign-out, token refresh, user
  update, and password recovery events.

**Alternatives considered**:

- Backend proxy auth endpoints. Rejected for this feature because it requires
  new backend routes, OpenAPI docs, backend tests, and server-side token
  handling while the backend can already verify Supabase JWTs.
- Custom credential storage outside Supabase. Rejected because it would weaken
  alignment with the existing backend Supabase JWT verifier.

**Sources**:

- Supabase password auth: https://supabase.com/docs/guides/auth/passwords
- Supabase JS auth overview: https://supabase.com/docs/reference/javascript/auth-api
- Supabase auth state changes: https://supabase.com/docs/reference/javascript/auth-onauthstatechange

## Decision 2: Implement remember-me through a Supabase storage adapter

**Decision**: Use a custom browser storage adapter for Supabase Auth. When the
user selects remember-me, session data persists in local storage. Without
remember-me, session data persists in session storage and is cleared when the
browser session ends.

**Rationale**:

- Supabase Auth normally persists sessions in browser storage. The feature
  requires remembered and non-remembered behavior, so the storage layer must be
  explicit rather than relying blindly on the default.
- A custom adapter keeps Supabase as the session source of truth while allowing
  the app-level remember-me preference to control storage duration.

**Alternatives considered**:

- Always use local storage. Rejected because it ignores the remember-me
  requirement.
- Manually copy tokens into a Zustand-persist store only. Rejected because it
  risks fighting the Supabase client's refresh lifecycle.

**Sources**:

- Supabase JS auth overview: https://supabase.com/docs/reference/javascript/auth-api

## Decision 3: Use the existing shared API client for JWT attachment

**Decision**: Keep `src/web/src/lib/api-client.ts` as the backend request
boundary. The auth provider registers a token provider through the existing
`setApiAuthTokenProvider()` function, returning the current Supabase access
token when available.

**Rationale**:

- The current client already centralizes base URL, timeout, request
  interception, and normalized error handling.
- Constitution Principle VII requires all API calls to go through the shared API
  client.
- Centralizing token attachment avoids leaking JWT handling into feature pages.

**Alternatives considered**:

- Create a second authenticated Axios instance. Rejected because it creates
  duplicate request behavior and increases the chance of inconsistent error
  handling.
- Pass tokens manually in each feature API function. Rejected because it
  violates the shared-client gate and creates token exposure risk.

**Sources**:

- Local inventory: `src/web/src/lib/api-client.ts`
- Constitution Principle VII: `.specify/memory/constitution.md`

## Decision 4: Build auth forms with shadcn/ui field patterns, React Hook Form, and Zod

**Decision**: Add `react-hook-form` and `@hookform/resolvers`. Use Zod schemas
for login, register, forgot password, and reset password validation. Build form
controls with shadcn/ui compatible `Field`, `Input`, `Checkbox`, `Button`,
`Card`, `Progress`, and error components.

**Rationale**:

- The feature requires real-time validation with field-level errors.
- shadcn/ui documents React Hook Form plus Zod as a first-class form pattern,
  including validation modes, field errors, and accessible invalid states.
- The current project already depends on Zod and shadcn/ui, so the added
  dependency scope is narrow.

**Alternatives considered**:

- Hand-written controlled form validation. Rejected because it would duplicate
  state handling across four auth forms.
- A different form library. Rejected because shadcn/ui's React Hook Form guide
  directly matches the requested form behavior.

**Sources**:

- shadcn/ui forms with React Hook Form and Zod: https://ui.shadcn.com/docs/forms/react-hook-form

## Decision 5: Use shadcn/ui login blocks only as layout references

**Decision**: Use shadcn/ui login blocks as reference layouts, but implement
project-specific auth pages under `src/web/src/features/auth` using the existing
Vite and React Router structure.

**Rationale**:

- shadcn/ui blocks provide responsive authentication page patterns and local
  component composition, but their examples often show framework-specific app
  paths.
- TradingClaw needs dark-theme-first glass-style pages, social placeholders,
  password strength, and route transitions, so direct copy would be incomplete.

**Alternatives considered**:

- Copy a block unchanged. Rejected because it would not match the requested UI
  behavior, routes, or Vite app structure.
- Build auth pages with custom HTML only. Rejected because the constitution
  requires the established component library.

**Sources**:

- shadcn/ui login blocks: https://ui.shadcn.com/blocks/login

## Decision 6: Protect routes with a layout route using Outlet and Navigate

**Decision**: Create `ProtectedRoute` as a route layout. While auth is loading,
render a skeleton page. When authenticated, render child routes through
`<Outlet />`. When unauthenticated or expired, redirect with `<Navigate
to="/login" replace state={{ from: location }} />`.

**Rationale**:

- React Router's `Outlet` is designed to render matching child routes from a
  parent route.
- `Navigate` can redirect declaratively and replace the current history entry.
- `useLocation` gives the current route so the app can return the user to the
  originally requested protected page after login.

**Alternatives considered**:

- Wrap each protected page individually. Rejected because it spreads auth logic
  across every route.
- Redirect imperatively from each page. Rejected because it makes protected
  content more likely to flash before auth resolution.

**Sources**:

- React Router Outlet: https://reactrouter.com/api/components/Outlet
- React Router Navigate: https://reactrouter.com/api/components/Navigate
- React Router useLocation: https://reactrouter.com/api/hooks/useLocation

## Decision 7: Use a Vite theme provider with local storage persistence

**Decision**: Add a theme provider under `src/web/src/providers/theme-provider.tsx`
with `dark`, `light`, and `system` values. Default to dark. Persist the choice
with a project storage key and apply the selected class to the document root.

**Rationale**:

- The shadcn/ui Vite dark-mode guide uses this provider pattern and local
  storage persistence.
- The feature requires dark/light toggle persistence and a dark default for auth
  pages.

**Alternatives considered**:

- Store theme only in Zustand memory state. Rejected because refresh persistence
  is required.
- Use only system preference. Rejected because users need an explicit selector.

**Sources**:

- shadcn/ui dark mode for Vite: https://ui.shadcn.com/docs/dark-mode/vite

## Decision 8: Preserve mock mode but do not use mocked authentication

**Decision**: Keep the existing `VITE_ENABLE_MOCKS` behavior for feature data,
but do not add MSW-backed fake authentication as the default auth path.

**Rationale**:

- The spec requires real authentication against Supabase for JWT issuance.
- Mock auth could hide expired-token and backend authorization failures.
- UI sections with missing backend data should show unavailable states rather
  than inventing authenticated business data.

**Alternatives considered**:

- Full mock auth mode. Rejected for the default path because it undermines P1
  auth validation.
- Remove MSW. Rejected because existing explicit mock and story-style flows are
  still useful.

**Sources**:

- Local inventory: `src/web/src/main.tsx`, `src/web/.env.mock`

## Decision 9: Treat P2 UI enhancements as feature slices after P1 auth

**Decision**: Implement P1 auth first, then P2 UI enhancement slices in this
order: global shell/theme/toast/error states, dashboard, market, bots,
settings/profile.

**Rationale**:

- P2 pages depend on protected route behavior and authenticated API state.
- Global components such as skeletons, toasts, breadcrumbs, command palette,
  and mobile navigation support all P2 slices.
- This sequence allows useful validation after P1 before high-surface UI work.

**Alternatives considered**:

- Build all UI enhancements before auth. Rejected because protected workflows
  cannot be validated correctly without auth.
- Implement settings/profile first. Rejected because those screens depend on
  auth identity and theme/global primitives.

**Sources**:

- Feature spec: `specs/010-auth-ui-enhancements/spec.md`
- Local inventory: `src/web/src/App.tsx`, `src/web/src/features`

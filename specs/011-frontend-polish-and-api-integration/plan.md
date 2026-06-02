# Implementation Plan: Frontend Polish and API Integration

**Branch**: `011-frontend-polish-and-api-integration`

**Date**: 2026-06-02

**Spec**: `specs/011-frontend-polish-and-api-integration/spec.md`

**Status**: Draft

## Summary

This feature upgrades TradingClaw's web client from a polished prototype into a fully connected frontend product surface. The implementation will complete visible logout controls, backend-backed profile/settings and credentials operations, real dashboard monitor data, backend bot simulation creation, shared WebSocket market streaming, premium dark visual polish, and resilient toast/state observability.

The work is frontend-first. It must not create backend legacy paths, must not introduce live trading behavior, and must not replace failed backend integration with silent fake data in normal runtime.

## Phase 0.5: UI/UX Mockup and Visual Asset Generation

This phase must happen before task checklist generation and before implementation code. Its purpose is to convert the design requirements into reviewable high-fidelity visual artifacts so implementation tasks can target a concrete visual direction.

### Required Mockup Artifacts

Generate five high-fidelity mockups using the `generate_image` tool and save or reference them as design artifacts under `specs/011-frontend-polish-and-api-integration/designs/`:

1. **`login_page_mockup`**
   - High-fidelity glassmorphism dark-theme sign-in screen.
   - Centered glass auth card, ambient animated dark background concept, semantic form hierarchy, password strength meter, remember-me row, forgot-password link, placeholder OAuth buttons, and premium emerald primary action.

2. **`dashboard_mockup`**
   - High-fidelity modern trading dashboard layout.
   - Top portfolio trend summary bar, active bot status grid, compact market health cards, side alerts timeline, severity badges, glass panels, and responsive premium dark theme.

3. **`market_workspace_mockup`**
   - High-fidelity live trading chart and watchlist sidebar workspace.
   - Full-bleed chart area, live ticker bar, watchlist with drag handles, search autocomplete overlay, timeframe controls, stream status indicators, and glass chart overlays.

4. **`bot_wizard_mockup`**
   - High-fidelity 4-step guided Bot Creation Wizard.
   - Interactive strategy selection cards, stepper navigation, dark glassmorphic input panels for trailing stop distance and OCO take-profit/stop-loss fields, backend simulation readiness state, and polished preview/review sidebar.

5. **`settings_credentials_mockup`**
   - High-fidelity settings tabbed layout focused on Exchange API Credentials.
   - Masked credential rows, connected/disconnected/error status indicators, rotate/delete actions, and confirmation modal overlays for credential deletion or rotation.

### Design Prompt Constraints

- Use a dark-mode-first HSL palette with deep neutral surfaces, emerald primary accents, cyan data accents, amber warning states, and rose critical states.
- Use glassmorphism through backdrop blur, translucent borders, layered shadows, and readable contrast.
- Avoid generic flat colors, decorative gradient orbs, stock-photo hero imagery, and marketing landing-page composition.
- Screens should look like a premium operational trading product, not a decorative concept poster.
- Include concrete UI widgets and realistic state indicators that implementation can reproduce.
- Bot and credential mockups must show P1 workflow details clearly enough to guide task generation, including validation, destructive action confirmation, and mutation loading states.

### Review Gate

Before generating task lists, the design artifacts must be reviewed for:

- Visual hierarchy and density appropriate for a trading operations product.
- 360 px mobile and 1440 px desktop feasibility.
- No obvious text overlap, clipped controls, or unreadable glass surfaces.
- Consistency with the shared API, auth, toast, and protected-workflow requirements in the specification.

## Technical Context

**Language/Version**: TypeScript with React 19 and Vite.

**Primary Dependencies**: React Router, TanStack Query, Zustand, Axios through the shared API client, Supabase browser client SDK, Sonner, shadcn/ui, Radix UI, TailwindCSS v4, lightweight-charts, dnd-kit, Testing Library, Vitest, jsdom, Playwright for visual review.

**Frontend Root**: `src/web/src`.

**Runtime Configuration**: Browser-exposed values must come from `VITE_*` environment variables. Expected local defaults:

- `VITE_API_URL=http://localhost:8000/api/v1`
- `VITE_WS_URL=ws://localhost:8000/ws/market`
- `VITE_SUPABASE_URL=<public Supabase project URL>`
- `VITE_SUPABASE_ANON_KEY=<public Supabase anon key>`
- `VITE_ENABLE_MOCKS=false` for normal runtime

**Storage**: Existing custom Supabase auth storage adapters for localStorage and sessionStorage. Logout must prune both stores.

**Testing**: Vitest with jsdom and Testing Library for unit/integration tests. Playwright screenshots for responsive visual review. Unit tests must mock Supabase Auth, HTTP, and WebSocket locally with zero real network calls.

**Project Type**: Frontend application integration and visual system upgrade.

**Performance Goals**:

- No horizontal scroll at 360 px, 768 px, or 1440 px on target screens.
- Route transitions should show meaningful skeletons within 100 ms of navigation.
- Data-backed widgets should render cached or loading state immediately and refresh independently.
- Micro-animations should remain subtle and should not delay critical workflow completion.

**Constraints**:

- All frontend application code must live under `src/web/src`.
- All HTTP calls must go through the shared API client.
- All WebSocket connections must go through `src/web/src/lib/websocket-client.ts`.
- No hardcoded Supabase keys, API URLs, WebSocket URLs, service-role keys, tokens, exchange credentials, or raw secrets.
- Auth tokens must not be logged.
- Normal runtime must not use isolated frontend fakes for backend-backed workflows.
- `LIVE_TRADING_ENABLED=false` remains default and this feature does not enable live trading.
- Use existing shadcn/ui, Radix UI, and TailwindCSS stack.

## Constitution Check

| Constraint | Status | Plan Response |
|------------|--------|---------------|
| Frontend code under `src/web/src` | PASS | All implementation paths are scoped to `src/web/src`. |
| Runtime config through `VITE_*` | PASS | API, WebSocket, Supabase, and mock toggle values stay in frontend env files. |
| Shared API client for frontend API calls | PASS | Profile, settings, credentials, dashboard, alerts, and bots integrate through shared API client helpers. |
| Shared WebSocket client | PASS | Market ticker and watchlist streaming use `websocket-client.ts`. |
| Loading and error states | PASS | Every data-backed component receives loading, empty, unauthorized, validation-error, network-error, and retry states. |
| No raw secrets or token logging | PASS | Credential rendering uses masked values only; scans verify no frontend token logging. |
| `LIVE_TRADING_ENABLED=false` preserved | PASS | No live-trading behavior is introduced. |
| Backend code under `src/apps` only if backend work is later approved | PASS | This plan does not add backend implementation. |
| Tests and docs | PASS | Vitest, static scans, Playwright visual review, README updates, and quickstart evidence are planned. |

## Scope

### In Scope

- Visible logout controls in sidebar, topbar, and mobile navigation.
- Remote sign-out plus complete local/session auth storage cleanup.
- Backend-connected profile viewing and update for full name, avatar, and risk level.
- Backend-connected settings and masked credential management.
- Confirmation-backed credential rotate and delete operations.
- Backend-connected dashboard monitor status and alerts.
- Backend-connected bot simulation creation and management refresh.
- Shared WebSocket market ticker and watchlist streaming.
- Dark-mode-first premium visual token system.
- Glass-like treatment for auth forms, dashboard widgets, chart overlays, and workflow panels.
- Micro-animations for hover, active, focus, page transitions, alerts, and skeletons.
- Sonner toast coverage for all listed workflows.
- Independent protected workflow states.
- Responsive review at 360 px, 768 px, and 1440 px.

### Out of Scope

- Live trading enablement.
- New backend runtime implementation unless separately approved after contract gap discovery.
- Database migrations.
- Raw credential display.
- Replacing the existing frontend framework or component stack.
- Marketing landing pages.

## Architecture

### Integration Layers

1. **Environment Layer**
   - Continue reading API, WebSocket, Supabase, and mock-mode values from `VITE_*`.
   - Keep frontend env files placeholder-only for secrets.

2. **Shared Client Layer**
   - Extend shared API client domain helpers for profile, credentials, monitor, alerts, and bot simulations.
   - Use shared WebSocket client for market streams.
   - Keep auth token injection and unauthorized handling centralized.

3. **State and Query Layer**
   - Use TanStack Query for server-backed reads, mutation invalidation, retry, and cache state.
   - Use Zustand only for UI state, local auth state, watchlist UI preferences, command palette, and theme state.

4. **Feature Layer**
   - Profile/settings consume backend profile and credential operations.
   - Dashboard consumes monitor status and alert timeline operations.
   - Bots consume bot simulation create/list/status operations.
   - Market consumes shared WebSocket stream messages.

5. **Presentation Layer**
   - Apply premium theme variables and reusable glass/surface primitives.
   - Use shadcn/ui and Radix primitives for dialogs, menus, tabs, selects, switches, and confirmations.
   - Keep responsive shell behavior predictable across desktop and mobile.

6. **Observability Layer**
   - Centralize toast event helpers.
   - Normalize network, validation, unauthorized, and unexpected boundary errors.
   - Avoid duplicate toast provider mounting.

### Backend Contract Targets

| Workflow | Backend Contract | Frontend Consumer |
|----------|------------------|-------------------|
| Profile read/update | Existing profile/user API under `VITE_API_URL` | `/profile`, `/settings` account controls |
| Credential list/delete/rotate | `/api/v1/credentials` endpoints | Settings credential panel |
| Dashboard status | `/api/v1/monitor/status` | Dashboard portfolio and bot health widgets |
| Dashboard alerts | `/api/v1/monitor/alerts` | Dashboard recent alerts and global alert toasts |
| Bot simulation create/manage | `/api/v1/bots/simulations` | Bot wizard and management flows |
| Market stream | `VITE_WS_URL` | Market ticker and watchlist through shared WebSocket client |
| Auth signout | Supabase auth client plus backend/session cleanup if available | Sidebar, topbar, mobile logout |

If a listed contract is missing or returns a shape mismatch, the frontend must show an unavailable/contract-error state and document the gap. It must not fabricate normal-runtime success.

## Visual Design Plan

### Theme Tokens

- Define semantic HSL variables for background, foreground, muted, card, border, primary, secondary, accent, warning, danger, success, chart, and glass surfaces.
- Use deep neutral surfaces as the base, emerald as the primary action accent, cyan or blue for data affordances, amber for warning, rose for critical, and violet only as a limited secondary accent.
- Avoid a one-note dark slate palette by applying semantic accent colors to status, chart, stream, and workflow elements.
- Avoid decorative gradient orbs and purely ornamental bokeh. Gradients should support surface depth, active states, or data context.

### Glassmorphism

- Create reusable glass surface classes or component variants with controlled backdrop blur, transparent borders, shadow layers, and readable contrast.
- Apply glass treatment to auth forms, dashboard widgets, chart overlays, bot wizard panels, and settings/profile panels.
- Ensure glass surfaces remain legible on mobile and in high-density dashboard layouts.

### Micro-Animations

- Add motion tokens for fast hover/focus feedback, route fade/slide transitions, alert pulses, button press states, and skeleton shimmer.
- Respect users who prefer reduced motion.
- Avoid animations that shift layout or delay form submission, logout, bot creation, or retry flows.

### Responsive Layout

- Validate 360 px mobile, 768 px tablet, and 1440 px desktop.
- Sidebar/topbar/mobile nav must not compete for vertical space.
- Buttons and controls must preserve stable dimensions.
- Long labels and error messages must wrap without clipping.

## Feature Implementation Strategy

### Auth Lifecycle

- Add Logout control to sidebar, topbar account area, and mobile nav.
- Route all logout actions through the existing auth hook/store.
- Ensure remote sign-out runs first when available, but local cleanup always completes.
- Clear localStorage and sessionStorage auth entries, remember-me markers, and cached access token state.
- Trigger success or warning toast.
- Redirect to `/login`.

### Profile and Settings

- Replace normal-runtime profile/settings fixtures with backend reads and mutations.
- Keep form state local while editing.
- Use validation before mutation.
- Refetch profile after successful update.
- Render loading, empty, unauthorized, validation-error, network-error, and retry states.

### Credentials

- Load masked credential records from backend.
- Render status, provider, masked display label, timestamps, and action controls.
- Confirm delete and rotate before mutation.
- Refetch credential list after mutation.
- Redact or ignore raw secret fields if backend accidentally returns them.

### Dashboard

- Fetch monitor status and alerts independently.
- Keep portfolio, active bots, and recent alerts independently resilient.
- Avoid whole-page blocking when one widget fails.
- Trigger alert toast for new high-importance alert events while preventing duplicates.

### Bots

- Submit wizard payload to backend bot simulation endpoint.
- Preserve wizard inputs on validation or network failure.
- Show pending/evaluating state when backend evaluation is delayed.
- Refetch bot lists and status summaries after create/retry.

### Market Streaming

- Connect ticker/watchlist subscriptions through shared WebSocket client and `VITE_WS_URL`.
- Parse and validate incoming stream events.
- Render live, stale, reconnecting, error, closed, and unauthorized states.
- Retry without creating component-local socket clients.

### Toast and Boundary Observability

- Keep a single toast provider mount at app root.
- Use shared toast event helpers for workflow events.
- Ensure ErrorBoundary unexpected-error path triggers one warning toast before fallback UI.
- Add tests for duplicate-toast prevention where workflow events can refire.

## File Structure

```text
src/web/src/
  app-routes.tsx
  App.tsx
  components/
    shared/
      logout-control.tsx
      glass-surface.tsx
      skeletons.tsx
      toast-events.tsx
      error-boundary.tsx
    ui/
  features/
    auth/
    dashboard/
      api/
      components/
    bots/
      api/
      components/
    market/
      components/
      stores/
    profile/
      api/
      components/
    settings/
      api/
      components/
  hooks/
  lib/
    api-client.ts
    websocket-client.ts
    supabase.ts
  providers/
  stores/
```

This structure is indicative. Existing file names and local patterns should be reused where they already exist.

## Testing Strategy

### Unit and Integration Tests

- Auth logout cleanup from sidebar, topbar, and mobile controls.
- Profile read/update success, validation error, unauthorized, network error, and retry.
- Credential list, masked rendering, delete confirmation, rotate confirmation, and raw secret redaction.
- Dashboard monitor status and alerts with independent widget failures.
- Bot wizard backend simulation submission, pending result, validation error, network error, and retry.
- Shared WebSocket message parsing, stale detection, reconnect state, malformed payload handling, and no raw socket use outside shared client.
- Toast event coverage and duplicate-provider prevention.
- Theme token and reduced-motion behavior where practical.

### Offline Test Rule

All unit and integration tests must mock or fake:

- Supabase Auth SDK
- HTTP requests
- WebSocket connections

Tests must be deterministic and must not make real network calls.

### Static Scans

Run scans for:

- Hardcoded Supabase keys, service-role keys, bearer tokens, JWT-like strings, raw credentials, API URLs, WebSocket URLs, and token logging.
- Raw `fetch(` and `axios.create(` outside shared API client.
- Raw `new WebSocket` and `WebSocket(` outside shared WebSocket client.
- Frontend path scope and absence of `backend/app` or `backend/migrations`.
- `LIVE_TRADING_ENABLED=false`.

### Visual Validation

- Use Playwright screenshots for auth, dashboard, market, bots, settings, profile, and navigation at 360 px, 768 px, and 1440 px.
- Validate no horizontal scroll, no overlap, readable glass surfaces, stable control dimensions, and polished loading states.
- Capture protected states: unauthenticated, authenticated, expired/offline restore, loading, unauthorized, and network-error.

## Documentation Strategy

- Update `src/web/README.md` with normal backend runtime, mock-mode boundaries, env variables, logout/session cleanup, shared clients, and validation commands.
- Update root `README.md` frontend summary to reflect backend-connected runtime and premium UI system.
- Add quickstart evidence under this feature when implementation completes.
- If backend contract gaps are found, document them in the feature quickstart and do not mask them with normal-runtime fake data.

## Risk Register

| Risk | Impact | Mitigation |
|------|--------|------------|
| Backend contracts differ from expected endpoint shapes | High | Add typed mappers, contract tests, unavailable state, and document gaps. |
| Visual polish creates low contrast or mobile clipping | High | Use semantic tokens, Playwright screenshots, and responsive constraints. |
| Duplicate toasts appear from repeated query/mutation events | Medium | Centralize toast event helpers and test one-toast-per-event behavior. |
| WebSocket reconnect loops overload UI | Medium | Use shared client backoff, stale states, and bounded retries. |
| Credential responses accidentally include raw secrets | High | Redact/ignore raw fields and add static/test coverage. |
| Mock mode leaks into normal runtime | High | Gate mocks by `VITE_ENABLE_MOCKS=true` only and add tests/static checks. |

## Acceptance Gates

1. `npm run build` passes from `src/web`.
2. `npm run lint` passes from `src/web`.
3. `npm test` passes from `src/web`.
4. Static scans pass for secrets, shared API client usage, shared WebSocket usage, frontend path scope, and `LIVE_TRADING_ENABLED=false`.
5. Playwright visual review passes at 360 px, 768 px, and 1440 px.
6. Normal runtime with `VITE_ENABLE_MOCKS=false` does not use isolated frontend fakes for dashboard, profile/settings, credentials, bots, or market streams.
7. Feature quickstart records commands, screenshots, known backend contract gaps, files changed, dependencies, docs, tests, and demo evidence.

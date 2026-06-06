# TradingClaw UI Review

**Date**: 2026-06-06
**Scope**: Planning audit for TradingClaw UI, UX, frontend integration, backend contracts, ML service integration, mock-data policy, and database audit readiness.
**Status**: Planning only. No product code implemented.

## Sources Reviewed

- `AGENTS.md`
- `src/web/AGENTS.md`
- `docs/codex/frontend-ui-workflow.md`
- `docs/codex/frontend-worktree-workflow.md`
- `src/web/package.json`
- `src/web/README.md`
- `src/web/components.json`
- `src/web/src/index.css`
- `docs/backend/README.md`
- `docs/backend/getting-started.md`
- `docs/backend/architecture/overview.md`
- `docs/backend/architecture/database-design.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/services/auth-iam.md`
- `docs/backend/deployment/environment-variables.md`
- `docs/backend/deployment/ml-service-deployment.md`
- `docs/backend/testing/testing-strategy.md`
- `docs/backend/testing/demo-guide.md`
- Current frontend routes, layouts, auth pages, settings, market, bots, journal, dashboard, API client, WebSocket client, toast, profile, and credential files.

## Baseline Checks

- `scripts/codex/codex-preflight.ps1`: passed with one environment warning that Codex CLI service tier is configured as `default` while the local CLI expects `fast` or `flex`.
- `scripts/codex/changed-files.ps1`: clean before planning edits.
- `scripts/codex/codex-frontend-check.ps1`: passed.
  - `npm.cmd run lint`: passed.
  - `npm.cmd test`: 87 test files passed, 264 tests passed.
  - `npm.cmd run build`: passed.
- Browser fallback:
  - In-app Browser was unavailable.
  - Playwright fallback loaded `/login` and `/register` in mock mode.
  - Console warnings/errors on those loads: none.
  - Screenshots saved under `output/playwright/tradingclaw-ui-program/`.

## Executive Findings

TradingClaw has a working frontend shell and several partial structures for the requested program: auth pages exist, reset-password route exists, bot creation wizard exists, credential add dialog exists, LLM settings exist, dashboard reads monitor endpoints, market has Signal/Order/Tutor tabs, and chart code already avoids fitting content on every candle update. The program should not restart these surfaces from scratch.

The main problems are contract gaps, misleading status semantics, mock data that still appears in real-data surfaces, and UI placement/interaction mismatches:

- Header still has global symbol search and a static "Real backend mode" label.
- Avatar/profile display is a link with initials only and cannot reflect uploaded avatar data because the backend profile contract does not currently store `avatar_url`.
- Dashboard is partially real but still uses mock candles and derived market movement.
- Credential status is inferred from returned metadata. Backend credential verification currently validates namespace only, not real account connectivity.
- Provider Configuration is marked mock-only/unsupported and cannot safely store OpenAI-compatible provider secrets without a backend contract.
- Market workspace is promising but incomplete for Binance-like workflows: asset selector data, chart context actions, order logs, credential selection, and controlled stream status are missing.
- Journal still stores entries in localStorage and opens inline instead of in a modal. This should be preserved until a real backend source exists.
- ML integration docs exist, but frontend/backend integration must not expose the ML API key to the browser.

## Area Findings

### Auth, Terms, Passwords

**Current files**

- `src/web/src/features/auth/components/auth-layout.tsx`
- `src/web/src/features/auth/pages/login-page.tsx`
- `src/web/src/features/auth/pages/register-page.tsx`
- `src/web/src/features/auth/pages/forgot-password-page.tsx`
- `src/web/src/features/auth/pages/reset-password-page.tsx`
- `src/web/src/hooks/use-auth.ts`
- `src/web/src/app-routes.tsx`

**Findings**

- Login and register use a market-themed auth layout, but the left-side brand story remains generic. The right auth panel should remain mostly intact.
- Register text says "I accept the terms" and currently uses a checkbox label, not a route link to policy documentation.
- `/reset-password` exists and `forgotPassword` redirects there, but the route is under `PublicAuthRoute`. Supabase recovery flows can authenticate the browser after a reset link, so the public-route redirect logic can accidentally move users away from the reset screen before they submit a new password.
- Settings does not expose a change-password flow requiring old password, new password, and confirm new password.
- Supabase password update requires a valid recovery/session state; old-password validation for authenticated change password likely requires reauthentication or a backend-reviewed flow.

**Security notes**

- No reset URL, Supabase key, password, or token should be hardcoded.
- The reset page must not log Supabase hash fragments or auth sessions.

### Header, Backend Status, Avatar

**Current files**

- `src/web/src/layouts/topbar.tsx`
- `src/web/src/layouts/root-layout.tsx`
- `src/web/src/features/profile/profile-form.tsx`
- `src/web/src/features/profile/profile-api.ts`
- `src/apps/schemas/profiles.py`
- `src/db/001_backend_tables.sql`

**Findings**

- Header renders the global "Search symbol..." input. Request requires removing it.
- Backend status label is based on `VITE_ENABLE_MOCKS`, not a real connection check.
- Avatar is a static "TC" link to profile settings, with no hover/dropdown, upload action, or profile summary.
- Frontend maps `avatar_url`, but backend profile schema and `user_profiles` table do not include `avatar_url`. Avatar upload/update cannot be made durable without an API/schema plan.

**Security notes**

- Avatar storage must not expose profile-sensitive data or accept unsafe URLs without validation.
- Profile dropdown must not include auth tokens, raw profile payloads, or sensitive session data.

### Dashboard

**Current files**

- `src/web/src/features/dashboard/index.tsx`
- `src/web/src/features/dashboard/dashboard-api.ts`
- `src/web/src/features/dashboard/dashboard-summary.ts`
- `src/web/src/features/dashboard/components/dashboard-chart-card.tsx`
- `src/web/src/features/dashboard/dashboard-mock-candles.ts`

**Findings**

- Dashboard reads `GET /monitor/status` and `GET /monitor/alerts`.
- Portfolio value is supported only if monitor status includes a portfolio object. Backend docs currently describe monitor status as simulation counts and component health, so this is not a guaranteed contract.
- `BTCUSDT Market Trend` uses `DASHBOARD_MOCK_CANDLES`.
- Market overview cards derive change and sparkline points from alert order, not ticker/candle backend data.
- Bot status can use monitor status counts.

**Security notes**

- No real-money trading controls should be exposed from the dashboard.
- Portfolio fallbacks must distinguish unavailable data from mock data.

### Market Trading Workspace

**Current files**

- `src/web/src/features/market/components/market-workspace.tsx`
- `src/web/src/features/market/components/candlestick-chart.tsx`
- `src/web/src/features/market/components/symbol-search.tsx`
- `src/web/src/features/market/components/ai-signal-panel.tsx`
- `src/web/src/features/market/components/order-panel.tsx`
- `src/web/src/features/market/components/tutor-panel.tsx`
- `src/web/src/features/market/hooks/use-candles.ts`
- `src/web/src/features/market/hooks/use-market-stream.ts`
- `src/web/src/features/market/hooks/use-sandbox.ts`
- `src/web/src/features/market/sandbox-api.ts`
- `src/web/src/features/market/market-stream.ts`
- `src/web/src/lib/websocket-client.ts`

**Findings**

- The workspace already has Signal, Order, and Tutor tabs.
- `candlestick-chart.tsx` already avoids `fitContent()` after every data update by using an initial-load guard.
- The current selected asset layout still depends on a horizontal ticker strip and simple search. Request asks for a selected asset layout with icon and an asset selector popup showing last price, change, and funding rate.
- `defaultSymbols` are static and should be replaced only when a supported asset endpoint is verified.
- Order panel reads sandbox balances and posts sandbox orders, but it lacks selected credential, order log, trade log, and explicit sandbox/dry-run state labeling.
- Right-click chart actions are not implemented.
- Market stream warnings still emit toast warnings through `notifyStreamWarning` and `createMarketStreamClient`.

**Security notes**

- Order panel must remain sandbox/Testnet or dry-run unless a separate live-trading spec is approved.
- Chart context order placement must not submit orders directly without explicit confirmation.

### Bots

**Current files**

- `src/web/src/features/bots/index.tsx`
- `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- `src/web/src/features/bots/bot-simulations-api.ts`
- `src/web/src/features/bots/hooks/use-bots.ts`

**Findings**

- Bot creation wizard exists and uses backend simulation endpoints.
- The wizard is inline near the top of the page, not opened by a top-right "+ Create Bot" button.
- Existing wizard has step labels but no modal container. This can be adapted without replacing wizard internals.

**Security notes**

- Bot creation remains simulation-oriented by contract.
- Execution intent or sandbox order fields must not enable live trading.

### Journal

**Current files**

- `src/web/src/features/journal/index.tsx`
- `src/web/src/features/journal/components/journal-entry-form.tsx`
- `src/web/src/features/journal/journal-storage.ts`

**Findings**

- "+ New Entry" opens an inline form.
- Journal entries are stored in `localStorage`.
- No real backend journal API was identified in active backend docs.
- LocalStorage fallback should stay until a verified backend replacement exists.

**Security notes**

- Journal notes can contain sensitive trading psychology or strategy data. A backend persistence plan must address auth, ownership, retention, and deletion before replacing local fallback.

### Settings, Credentials, Provider Configuration

**Current files**

- `src/web/src/features/settings/settings-page.tsx`
- `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- `src/web/src/features/settings/components/add-credential-dialog.tsx`
- `src/web/src/features/settings/credentials-api.ts`
- `src/web/src/features/settings/use-credentials.ts`
- `src/web/src/features/settings/components/llm-provider-config.tsx`
- `src/web/src/features/settings/llm-api.ts`

**Findings**

- Credential add/rotate/delete use the shared API client and backend credential endpoint.
- Backend `POST /credentials/{exchange_name}/verify` exists but currently validates only provider namespace, not real balances or permissions.
- `/balances` can verify Binance Testnet credentials indirectly for `binance_testnet`, but there is no generic validation response contract for credential status.
- LLM provider settings are intentionally unsupported and mock-only. They need a backend contract for OpenAI-compatible providers before secrets can be safely persisted.
- Provider configuration lacks custom provider name, endpoint/base URL, API type, custom model id, and durable status.

**Security notes**

- Provider API keys must not be stored in browser storage unless explicitly designed, documented, and approved. Preferred plan is backend encrypted storage with masked metadata.

### Notifications and Toasts

**Current files**

- `src/web/src/components/shared/toast-provider.tsx`
- `src/web/src/components/ui/sonner.tsx`
- `src/web/src/components/shared/toast-events.tsx`

**Findings**

- Sonner Toaster is centralized.
- Toast actions do not currently expose a global close-all control.
- Market stream warnings are noisy because socket errors are emitted as warning toasts.

**Security notes**

- Toast descriptions must not contain raw API payloads, tokens, keys, credentials, or private profile data.

### ML Services

**Sources**

- `docs/backend/deployment/ml-service-deployment.md`
- `docs/backend/architecture/ml-models.md`
- `src/main.py`
- `src/Dockerfile.ml`
- Bruno ML collection files

**Findings**

- ML service endpoints documented: health, Kronos prediction, FinBERT sentiment, Isolation Forest anomaly, model switching, Isolation Forest upload.
- ML service is protected by a shared API key. The frontend must not call it directly.
- Main TradingClaw backend should integrate through server-side environment variables, timeout controls, and safe fallbacks.
- Source scan found ML service defaults in `src/main.py` and deployment examples. Do not propagate those values into frontend, docs, or generated examples.
- Reports UI already displays Kronos/FinBERT/Isolation Forest concepts, but current report data uses backend candles, simulations, alerts, and empty sentiment rather than deployed ML results.

**Security notes**

- ML API key belongs on the server only.
- ML failures should degrade to neutral/unavailable states, not fabricate trading recommendations.

### Mock Data Inventory

Current mock or fallback surfaces identified:

- `src/web/src/features/dashboard/dashboard-mock-candles.ts`
- `src/web/src/features/dashboard/dashboard-summary.ts`, for portfolio unavailable state and market cards derived from alerts
- `src/web/src/features/market/components/symbol-search.tsx`, static symbols
- `src/web/src/features/market/sandbox-api.ts`, explicit mock mode balances and orders
- `src/web/src/features/market/components/tutor-panel.tsx`, explicit mock mode tutor response
- `src/web/src/features/reports/reports-mock-data.ts`
- `src/web/src/features/reports/api/use-report-data.ts`, explicit `VITE_USE_MOCK_DATA`
- `src/web/src/features/settings/llm-api.ts`, mock LLM usage summary/logs
- `src/web/src/features/journal/journal-storage.ts`, localStorage persistence fallback
- `src/web/src/mocks/handlers/*` and fixtures for explicit mock mode

Policy:

- Remove mock data only when a verified real source exists.
- Keep explicit mock mode available for visual/test isolation.
- In normal runtime, show loading, empty, error, unavailable, or stale states instead of fabricated trading data.

## API and Database Gap Notes

The requested broad data integration changes require a formal Backend to Frontend API Gap Audit and Database Schema Audit before implementation:

- Avatar: frontend expects `avatar_url`; backend schema does not provide it.
- Password change: frontend needs old/new/confirm UI; Supabase/backend contract for old-password validation must be selected.
- Terms/docs: docs route and policy markdown do not exist.
- Backend status: no dedicated frontend status endpoint beyond `/health` and monitor status.
- Credential validation: namespace verification exists; real balance/permission validation contract is incomplete.
- Provider configuration: no OpenAI-compatible provider credential contract.
- Journal backend: no active backend persistence contract.
- Dashboard portfolio: no guaranteed backend portfolio contract in monitor status docs.
- ML integration: backend server-side ML client endpoints are not part of current active FastAPI app contract.
- Database: existing migrations contain future/planned smart-order, orders, LLM, and cache tables. Do not change schema until audit maps active, planned, and unused tables.

## Reference Screenshot Status

The prompt references current app and Binance screenshots from the conversation, but only repository-local screenshots were directly accessible:

- `output/playwright/016-frontend-workspace-security/register.png`
- `output/playwright/tradingclaw-ui-program/planning-audit-login.png`
- `output/playwright/tradingclaw-ui-program/planning-audit-register.png`

If additional Binance reference screenshots are required for implementation, place them under:

```text
docs/design/review-screenshots/
```

Implementation can proceed with markdown wireframes and scenarios until those images are available.

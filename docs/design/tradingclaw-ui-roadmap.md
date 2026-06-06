# TradingClaw UI Roadmap

**Date**: 2026-06-06
**Spec Kit feature**: `specs/016-tradingclaw-ui-program`
**Implementation gate**: Do not implement product code until Phase A is explicitly approved.

## Program Direction

Use a phased improvement program rather than a single redesign commit. The existing frontend already has useful structures, so the direction is to:

- Reuse shadcn/ui, Radix UI, Tailwind 4 tokens, shared API client, shared WebSocket client, shared toasts, and existing feature components.
- Replace misleading UI states with verifiable states.
- Treat secrets and live trading as hard safety boundaries.
- Keep explicit mock mode and development fallbacks until real backend, database, or API replacements exist.
- Perform backend/frontend and database audits before broad data integration work.
- Validate UI at 375px, 768px, 1024px, and 1440px in Browser or fallback Playwright.

## Global Gates

- No live trading. `LIVE_TRADING_ENABLED=false` remains the default.
- No hardcoded Supabase keys, API URLs, WebSocket URLs, ML keys, provider keys, credentials, JWTs, or passwords.
- Frontend runtime configuration uses `VITE_*`.
- Frontend API calls use `src/web/src/lib/api-client.ts`.
- WebSocket usage stays in `src/web/src/lib/websocket-client.ts`.
- Backend code, if approved later, stays under `src/apps`.
- Database scripts, if approved later, stay under `src/db`.
- API and DB audit work must be completed before Dashboard, ML, and mock-data phases make broad data-source changes.

## Phase A: Auth, Docs, Terms, Password Reset, Change Password

**Target files**

- `src/web/src/features/auth/components/auth-layout.tsx`
- `src/web/src/features/auth/pages/login-page.tsx`
- `src/web/src/features/auth/pages/register-page.tsx`
- `src/web/src/features/auth/pages/forgot-password-page.tsx`
- `src/web/src/features/auth/pages/reset-password-page.tsx`
- `src/web/src/features/auth/pages/*.test.tsx`
- `src/web/src/features/auth/schemas.ts`
- `src/web/src/hooks/use-auth.ts`
- `src/web/src/app-routes.tsx`
- `src/web/src/features/docs/index.tsx`
- `src/web/src/features/docs/docs-page.test.tsx`
- `docs/tradingclaw-terms.md`
- `docs/tradingclaw-tutorial.md`
- `src/web/README.md`

**Acceptance criteria**

- Auth layout has stronger TradingClaw/OpenClaw trading brand signal without heavily redesigning the right-side auth panel.
- Register checkbox text contains a keyboard-accessible hyperlink on "terms".
- Terms link opens application policy or tutorial documentation through an app route.
- Supabase reset links route reliably to a reset-password page and do not redirect away before the new password is submitted.
- Settings or account flow includes change-password with old password, new password, and confirm new password.
- Reset and change-password flows show loading, validation, success, unauthorized, and error states.

**Non-goals**

- No new auth provider.
- No Supabase secret or reset URL hardcoding.
- No backend security behavior change unless planned and reviewed.

**API contract assumptions**

- Supabase Auth remains the source for forgot/reset flows.
- Old-password validation uses either Supabase reauthentication or a documented backend endpoint chosen during Phase A planning.
- Docs/tutorial route is static frontend content backed by markdown docs.

**Tests required**

- Auth page tests for terms link, reset route behavior, form validation, and submit states.
- Hook tests for reset/change-password behavior with mocked Supabase.
- Route tests for docs/tutorial route availability.

**Browser validation checklist**

- `/login`, `/register`, `/forgot-password`, `/reset-password`, docs/tutorial route.
- Viewports: 375px, 768px, 1024px, 1440px.
- Keyboard tab order, visible focus, form errors, reduced motion, no text overflow.
- Console errors and failed network checks.

**Risk notes**

- Supabase recovery sessions can behave differently across hash/query formats. Tests must cover the recovery link shape.
- Change-password with old password may need reauthentication. Avoid inventing backend behavior.

## Phase B: Settings, Avatar, Provider Configuration, Notifications

**Target files**

- `src/web/src/layouts/topbar.tsx`
- `src/web/src/layouts/topbar.test.tsx`
- `src/web/src/features/profile/profile-api.ts`
- `src/web/src/features/profile/profile-form.tsx`
- `src/web/src/features/profile/use-profile.ts`
- `src/web/src/features/settings/settings-page.tsx`
- `src/web/src/features/settings/components/profile-settings-tab.tsx`
- `src/web/src/features/settings/components/llm-provider-config.tsx`
- `src/web/src/features/settings/llm-api.ts`
- `src/web/src/components/shared/toast-provider.tsx`
- `src/web/src/components/ui/sonner.tsx`
- `src/web/src/components/shared/toast-events.tsx`
- Backend files only if approved: `src/apps/schemas/profiles.py`, `src/apps/api/routes/profiles.py`, `src/apps/services/profile_service.py`, `src/db/*`

**Acceptance criteria**

- Global header search is removed.
- Backend status indicator reports green connected, yellow checking/slow, red disconnected/error using a real status check.
- Avatar dropdown shows animated basic profile information, Settings, Docs/Tutorial, Logout, and upload/update affordance.
- Avatar update reflects in UI only after durable backend/profile contract is verified.
- Provider configuration supports OpenAI-compatible custom provider name, endpoint/base URL, API type, API key, model id, max tokens, and temperature if retained.
- Provider secrets are not stored in browser unless explicitly designed and documented.
- Toasts have close control and close-all action.

**Non-goals**

- No new UI library.
- No browser storage of provider secrets by default.
- No database schema change before DB audit approval.

**API contract assumptions**

- Backend health can be checked through `/health` or a planned typed status endpoint.
- Avatar requires a planned backend/storage contract because current profile schema lacks `avatar_url`.
- Provider configuration requires encrypted backend persistence or intentionally documented browser-safe storage.

**Tests required**

- Topbar tests for removed search and status states.
- Profile/avatar tests with mocked profile API.
- Provider config tests for custom provider fields, secret redaction, and unsupported/error states.
- Toast tests for close and close-all controls.

**Browser validation checklist**

- Protected shell, Settings profile, Settings LLM, notifications/toasts.
- Viewports: 375px, 768px, 1024px, 1440px.
- Dropdown focus trap, keyboard operation, escape behavior, hover behavior, reduced motion.

**Risk notes**

- Avatar update is blocked by backend schema unless planned.
- Provider keys are high sensitivity. Avoid temporary localStorage shortcuts.

## Phase C: Bots and Journal Creation Modals

**Target files**

- `src/web/src/features/bots/index.tsx`
- `src/web/src/features/bots/components/bot-creation-wizard.tsx`
- `src/web/src/features/bots/components/bot-create-result.tsx`
- `src/web/src/features/bots/bots-page.test.tsx`
- `src/web/src/features/journal/index.tsx`
- `src/web/src/features/journal/components/journal-entry-form.tsx`
- `src/web/src/features/journal/journal-page.test.tsx`

**Acceptance criteria**

- Bots page has a top-right "+ Create Bot" button.
- Button opens a modal using existing wizard steps and a progress/stepper at the top.
- Journal "+ New Entry" opens a modal for configuring and creating an entry.
- Dialogs preserve loading, validation, cancel, success, and error behavior.
- Existing bot backend simulation flow remains unchanged.
- Journal localStorage fallback remains until a real backend contract exists.

**Non-goals**

- No live bot execution.
- No journal backend persistence unless separately audited and approved.

**API contract assumptions**

- Bots continue to use `/bots/simulations`.
- Journal remains local browser-safe UI state until backend audit identifies a real source.

**Tests required**

- Bots modal open/close, stepper state, create success/error, focus behavior.
- Journal modal validation, save/cancel, local fallback preservation.

**Browser validation checklist**

- `/bots`, `/journal`.
- Viewports: 375px, 768px, 1024px, 1440px.
- Dialog focus trap, escape, scroll containment, z-index, no clipped buttons.

**Risk notes**

- Inline wizard tests may need updates when moved into a dialog.
- Journal notes may contain sensitive user-authored content; do not send to backend without contract.

## Phase D: Market Trading Workspace and Candlestick UI

**Target files**

- `src/web/src/features/market/components/market-workspace.tsx`
- `src/web/src/features/market/components/candlestick-chart.tsx`
- `src/web/src/features/market/components/symbol-search.tsx`
- `src/web/src/features/market/components/ai-signal-panel.tsx`
- `src/web/src/features/market/components/order-panel.tsx`
- `src/web/src/features/market/components/tutor-panel.tsx`
- `src/web/src/features/market/hooks/use-candles.ts`
- `src/web/src/features/market/hooks/use-market-stream.ts`
- `src/web/src/features/market/sandbox-api.ts`
- `src/web/src/features/market/market-stream.ts`
- `src/web/src/lib/websocket-client.ts`
- `src/web/src/features/market/components/*.test.tsx`

**Acceptance criteria**

- Selected asset layout uses an icon-led asset header rather than a horizontal strip as the primary selector.
- Asset selector popup shows supported assets, last price, change, and funding rate where backend data exists.
- Chart focuses latest candles on initial load and after symbol/timeframe changes, without calling `fitContent` on each candle tick.
- Chart drag/zoom stutter and flattened candles are measured and fixed if reproduced.
- Side panel retains Signal, Order, Tutor.
- Order panel shows balance, selected credential, order form, and order/trade log.
- Right-click chart actions support add horizontal line and stage new order where feasible.
- No noisy market stream warning toast; controlled inline or status-indicator state replaces it.

**Non-goals**

- No live order placement.
- No futures, margin, leverage, withdrawals, or real-money trading.
- No new charting library unless lightweight-charts cannot satisfy measured requirements.

**API contract assumptions**

- Candles and ticker come from existing market-data endpoints.
- Funding rate requires a backend endpoint or must display unavailable.
- Order placement remains sandbox/Testnet through `/orders`.
- Credential selection depends on credential list metadata and validation status from earlier phases.

**Tests required**

- Chart unit tests with mocked lightweight-charts for fit behavior and right-click action state.
- Market workspace tests for asset selector, status states, and panel tabs.
- Order panel tests for balances, credential selection, validation, order log, and errors.
- WebSocket tests for controlled warnings and retry state.

**Browser validation checklist**

- `/market`, `/market/BTCUSDT`.
- Viewports: 375px, 768px, 1024px, 1440px.
- Chart drag, zoom, pan, resize, tooltip, context menu, latest candle framing.
- Console and network checks.

**Risk notes**

- Binance-like UI density can create mobile overflow. Use stable dimensions and responsive constraints.
- Funding rate may not be supported by spot/Testnet data.

## Phase E: Dashboard Real Data and Backend Status

**Target files**

- `src/web/src/features/dashboard/index.tsx`
- `src/web/src/features/dashboard/dashboard-api.ts`
- `src/web/src/features/dashboard/dashboard-summary.ts`
- `src/web/src/features/dashboard/components/dashboard-chart-card.tsx`
- `src/web/src/features/dashboard/components/portfolio-value-card.tsx`
- `src/web/src/features/dashboard/components/portfolio-summary-bar.tsx`
- `src/web/src/features/dashboard/components/market-overview-card.tsx`
- `src/web/src/features/dashboard/hooks/use-dashboard-data.ts`
- `src/web/src/features/dashboard/dashboard-page.test.tsx`
- `src/web/src/features/dashboard/dashboard-api.test.ts`

**Acceptance criteria**

- Portfolio, Portfolio Value, BTCUSDT Market Trend, and Bot Status use real backend data where available.
- Dashboard removes `dashboard-mock-candles.ts` only after a real candle/ticker replacement is verified.
- Backend connection status reflects green, yellow, red semantics and is shared with the header.
- Widgets handle loading, empty, unavailable, unauthorized, stale, retry, and error states.

**Non-goals**

- No fabricated portfolio values.
- No broad backend contract changes before Phase G audit work.

**API contract assumptions**

- Bot status can use monitor status.
- BTCUSDT trend can use market OHLCV endpoints.
- Portfolio values require either monitor status portfolio contract or a new audited portfolio endpoint.

**Tests required**

- Dashboard mappers for real data and unavailable states.
- Component tests for each widget state.
- API tests using shared client mocks.

**Browser validation checklist**

- `/`.
- Viewports: 375px, 768px, 1024px, 1440px.
- Loading skeletons, empty data, backend outage, retry, chart framing.

**Risk notes**

- Portfolio contract is not guaranteed in current backend docs.
- Removing mock chart data too early would degrade the dashboard.

## Phase F: ML API Integration and Mock-Data Removal

**Target files**

- Backend if approved: `src/apps/services/ml_client.py`, `src/apps/schemas/ml.py`, `src/apps/api/routes/ml.py`, `src/apps/tests/*ml*`
- Frontend if approved: `src/web/src/features/reports/api/reports-api.ts`, `src/web/src/features/reports/api/use-report-data.ts`, `src/web/src/features/reports/components/*`
- Docs: `docs/backend/deployment/ml-service-deployment.md`, `docs/backend/api/endpoints.md`, `docs/backend/testing/demo-guide.md`, `src/web/README.md`

**Acceptance criteria**

- ML integration references `docs/backend/deployment/ml-service-deployment.md`.
- Frontend does not call ML service directly.
- Backend integrates with Kronos, FinBERT, and Isolation Forest through server-side env vars and safe timeout/fallback behavior.
- ML API key stays server-only.
- Reports/market/dashboard remove mock ML or mock report data only after real data exists.
- ML outputs are labeled as predictions/sentiment/anomalies, not trade guarantees.

**Non-goals**

- No direct browser use of ML API key.
- No live trading signal execution.
- No model upload UI unless security reviewed.

**API contract assumptions**

- Backend will expose user-safe ML endpoints or enrich existing report endpoints.
- ML health is public only through backend-safe status, not raw service secret state.

**Tests required**

- Backend service tests with fake ML service.
- Route/OpenAPI contract tests.
- Frontend report tests for real data, empty data, ML failure, and mock mode.
- Secret hygiene scans.

**Browser validation checklist**

- `/reports`, `/market`, `/`.
- Viewports: 375px, 768px, 1024px, 1440px.
- Chart rendering, loading, timeout, fallback, no layout overflow.

**Risk notes**

- ML deployment docs include example secret material. Do not repeat actual values.
- ML failures must degrade safely.

## Phase G: Backend to Frontend API Gap Audit and DB Schema Audit

**Sequencing**

Phase G has two passes:

- G1 prerequisite audit: complete before Phases D, E, and F make broad data-source, mock-removal, ML, or dashboard integration changes.
- G2 cleanup and optimization recommendations: complete after the integration plan is detailed, before any backend contract or database migration work is approved.

**Target files**

- `docs/design/backend-frontend-api-gap-audit.md`
- `docs/design/database-schema-audit.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/architecture/database-design.md`
- `src/web/src/lib/api-contracts.ts`
- `src/db/*`
- Backend route/schema/service files only if follow-up implementation is approved.

**Acceptance criteria**

- Every requested broad integration maps to an existing endpoint, planned endpoint, or explicit non-goal.
- Database tables are classified as active, planned, legacy, unused, or unsafe to remove.
- Mock-data removal decisions map to verified real sources.
- No schema clean/optimize work is implemented without migration plan, tests, rollback notes, and docs.
- G1 audit findings are available before Phases D, E, and F remove mocks or depend on new backend data.

**Non-goals**

- No schema migration during audit.
- No backend contract change during audit.
- No mock-data removal during audit.

**API contract assumptions**

- Audit compares `docs/backend/api/endpoints.md`, `src/apps/api/routes`, `src/apps/schemas`, `src/web/src/lib/api-contracts.ts`, and frontend feature clients.
- DB audit compares `docs/backend/architecture/database-design.md`, `src/db`, backend repositories/services, and frontend data needs.

**Tests required**

- Audit phase does not add product tests.
- Future implementation tasks created from audit must include unit, route/OpenAPI, migration, frontend, and browser checks as applicable.

**Browser validation checklist**

- Not applicable for audit-only deliverables.
- If audit produces UI prototypes, validate at 375px, 768px, 1024px, and 1440px.

**Risk notes**

- Existing schema contains future/planned artifacts. Removing them without ownership review can break planned features or migration assumptions.

## Recommended First Implementation Phase

Start with Phase A after approval. It improves high-friction auth and documentation paths, has limited trading risk, and produces reusable docs for terms/tutorial links. It must still handle Supabase reset behavior carefully.

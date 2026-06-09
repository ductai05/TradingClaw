# Frontend Testing Strategy — TradingClaw

> **Application**: Vite + React 19 + TypeScript
> **Test runner**: Vitest 4.x with jsdom environment
> **Test count**: 103 test files across all features, components, stores, and API layers
> **CI**: `.github/workflows/frontend.yml` runs lint, test, and build on PRs

## 1. Test Stack

| Layer | Library | Role |
| --- | --- | --- |
| Runner | Vitest ^4.1.4 | Test execution, parallel workers, jsdom environment |
| Rendering | @testing-library/react ^16.3.2 | Component rendering with `render()`, query utilities |
| Interaction | @testing-library/user-event ^14.6.1 | Simulating clicks, typing, keyboard events |
| Assertions | @testing-library/jest-dom ^6.9.1 | DOM matchers (`toBeInTheDocument`, `toHaveTextContent`, etc.) |
| API mocking | MSW ^2.13.3 | Service worker-based HTTP interception |
| API mocking (Axios) | Custom adapter (`api-test-utils.ts`) | Direct Axios adapter replacement for unit tests |
| WebSocket mocking | Custom fake (`websocket-test-utils.ts`) | `FakeWebSocket` class for stream simulation |
| Auth mocking | Custom utility (`auth-test-utils.ts`) | Seed/clear Supabase auth session in localStorage |
| Environment | `.env.test` | `VITE_ENABLE_MOCKS=true`, test API/WS/Supabase URLs |

### Vitest Configuration

The test configuration is in [`src/web/vite.config.ts`](../../src/web/vite.config.ts):

```ts
test: {
  fileParallelism: false,
  hookTimeout: 15000,
  testTimeout: 15000,
  setupFiles: ['./src/test/setup.ts'],
}
```

- `fileParallelism: false` prevents race conditions in shared state tests (auth store, localStorage)
- `hookTimeout` / `testTimeout` set to 15s to accommodate async rendering
- `setupFiles` loads `src/test/setup.ts` which silences React Router future flag warnings

## 2. Test Organization

```
src/web/src/
├── test/                            # Shared test utilities
│   ├── setup.ts                     # Global setup (console.warn filter)
│   ├── api-test-utils.ts            # Axios adapter mocking helpers
│   ├── auth-test-utils.ts           # Supabase session seeding
│   ├── websocket-test-utils.ts      # FakeWebSocket class
│   └── scratch.test.ts              # Scratch/experimental tests
│
├── App.test.tsx                     # Root app rendering test
├── hooks/
│   └── use-auth.test.ts             # Auth hook state and session behavior
│
├── components/shared/               # Shared component tests
│   ├── app-breadcrumbs.test.tsx
│   ├── bottom-nav.test.tsx
│   ├── command-palette.test.tsx
│   ├── error-boundary.test.tsx
│   ├── glass-surface.test.tsx
│   ├── logout-control.test.tsx
│   ├── protected-route.test.tsx
│   ├── protected-workflow-state.test.tsx
│   ├── protected-workflow-state.integration.test.tsx
│   ├── skeletons.test.tsx
│   ├── toast-provider.test.tsx
│   ├── toast-events.test.tsx
│   └── ui-redesign.test.tsx
│
├── features/                        # Feature-specific tests
│   ├── alerts/                      # Alert system
│   │   ├── alert-toasts.test.tsx
│   │   └── alerts-page.test.tsx
│   ├── auth/                        # Authentication flows
│   │   ├── auth-toasts.test.tsx
│   │   ├── schemas.test.ts
│   │   ├── components/
│   │   │   ├── password-strength-meter.test.tsx
│   │   │   └── public-auth-route.test.tsx
│   │   └── pages/
│   │       ├── forgot-password-page.test.tsx
│   │       ├── login-page.test.tsx
│   │       ├── register-page.test.tsx
│   │       └── reset-password-page.test.tsx
│   ├── bots/                        # Bot simulations
│   │   ├── bot-simulations-api.test.ts
│   │   ├── bot-toasts.test.tsx
│   │   ├── bot-wizard.test.ts
│   │   ├── bots-page.test.tsx
│   │   ├── use-bot-simulations.test.tsx
│   │   └── components/
│   │       ├── bot-creation-wizard.test.tsx
│   │       ├── bot-parameters-step.test.tsx
│   │       ├── bot-performance-summary.test.tsx
│   │       ├── bot-review-sidebar.test.tsx
│   │       ├── bot-review-step.test.tsx
│   │       └── bot-strategy-step.test.tsx
│   ├── dashboard/                   # Dashboard
│   │   ├── dashboard-api.test.ts
│   │   ├── dashboard-page.test.tsx
│   │   ├── dashboard-summary.test.ts
│   │   ├── use-dashboard-data.test.tsx
│   │   └── components/
│   │       ├── portfolio-summary-bar.test.tsx
│   │       ├── portfolio-value-card.test.tsx
│   │       └── recent-alerts-timeline.test.tsx
│   ├── journal/                     # Trade journal
│   │   ├── journal-page.test.tsx
│   │   ├── journal-storage.test.ts
│   │   └── components/
│   │       └── journal-entry-form.test.tsx
│   ├── market/                      # Market data
│   │   ├── api.test.ts
│   │   ├── market-stream.test.ts
│   │   ├── sandbox-api.test.ts
│   │   ├── hooks/
│   │   │   └── use-sandbox.test.tsx
│   │   ├── components/
│   │   │   ├── ai-signal-panel.test.tsx
│   │   │   ├── candlestick-chart.test.tsx
│   │   │   ├── market-workspace.test.tsx
│   │   │   ├── order-panel.test.tsx
│   │   │   ├── price-ticker-bar.test.tsx
│   │   │   ├── symbol-search.test.tsx
│   │   │   ├── tutor-panel.test.tsx
│   │   │   └── timeframe-selector.test.tsx
│   │   └── stores/
│   │       └── watchlist-store.test.ts
│   ├── ml/                          # ML Gateway
│   │   ├── ml-api.test.ts
│   │   └── components/
│   │       └── ml-gateway-status-card.test.tsx
│   ├── onboarding/                  # User onboarding
│   │   └── onboarding-page.test.tsx
│   ├── profile/                     # Profile management
│   │   ├── profile-api.test.ts
│   │   ├── profile-form.test.tsx
│   │   ├── profile-page.test.tsx
│   │   └── use-profile.test.tsx
│   ├── reports/                     # Reports
│   │   ├── reports-page.test.tsx
│   │   ├── components/
│   │   │   ├── anomaly-detection-panel.test.tsx
│   │   │   ├── period-selector.test.tsx
│   │   │   ├── price-forecast-chart.test.tsx
│   │   │   ├── sentiment-timeline.test.tsx
│   │   │   └── signal-history-table.test.tsx
│   │   └── api/
│   │       ├── reports-api.test.ts
│   │       └── use-report-data.test.tsx
│   └── settings/                    # Settings and credentials
│       ├── credential-toasts.test.ts
│       ├── credentials-api.test.ts
│       ├── llm-api.test.ts
│       ├── settings-page.test.tsx
│       ├── settings-preferences.test.ts
│       ├── settings-toasts.test.tsx
│       └── components/
│           ├── add-credential-dialog.test.tsx
│           ├── connected-exchanges-status.test.tsx
│           ├── credential-confirm-dialog.test.tsx
│           ├── credential-management.test.tsx
│           ├── credentials-settings-tab.test.tsx
│           ├── llm-provider-config.test.tsx
│           ├── llm-settings-tab.test.tsx
│           ├── llm-usage-dashboard.test.tsx
│           ├── llm-usage-limits.test.tsx
│           ├── llm-usage-log.test.tsx
│           └── profile-settings-tab.test.tsx
│
├── layouts/                         # Layout tests
│   ├── root-layout.test.tsx
│   ├── sidebar.test.tsx
│   └── topbar.test.tsx
│
├── lib/                             # Library/utility tests
│   ├── api-client.test.ts
│   ├── backend-health.test.ts
│   ├── redaction.test.ts
│   ├── supabase.test.ts
│   └── websocket-client.test.ts
│
├── providers/                       # Context provider tests
│   ├── auth-provider.test.tsx
│   └── theme-provider.test.tsx
│
└── stores/                          # State store tests
    └── auth-store.test.ts
```

## 3. Test Categories

### 3.1 Component Tests

Render a component in isolation, simulate user interactions, and assert the DOM output.

Pattern:

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SomeComponent } from "./SomeComponent"

test("displays label and responds to click", async () => {
  const user = userEvent.setup()
  render(<SomeComponent label="Test" />)

  expect(screen.getByText("Test")).toBeInTheDocument()
  await user.click(screen.getByRole("button"))
  expect(screen.getByText("Updated")).toBeInTheDocument()
})
```

Most component tests wrap the rendered component in necessary providers (React Query, Router, Theme).

### 3.2 Hook Tests

Tests for custom React hooks that manage API state, form logic, or subscriptions.

Examples:
- `use-bot-simulations.test.tsx` tests the bot simulation data fetching hook
- `use-profile.test.tsx` tests profile CRUD state management
- `use-dashboard-data.test.tsx` tests dashboard data aggregation
- `use-report-data.test.tsx` tests report data loading
- `use-sandbox.test.tsx` tests sandbox balance, order history, detail, and mutation cache behavior

### 3.3 API Client Tests

Tests for the shared Axios-based API client and feature-specific API modules.

Examples:
- `lib/api-client.test.ts` tests base URL configuration, auth header injection, and error handling
- `features/bots/bot-simulations-api.test.ts` tests simulation CRUD API calls
- `features/market/api.test.ts` tests market data contract mapping
- `features/market/sandbox-api.test.ts` tests sandbox balance and order mapping
- `features/ml/ml-api.test.ts` tests ML Gateway DTO mapping and safe states
- `features/profile/profile-api.test.ts` tests profile endpoint integration
- `features/reports/api/reports-api.test.ts` tests Reports backend source mapping
- `features/settings/credentials-api.test.ts` tests credential management calls
- `features/settings/llm-api.test.ts` tests LLM settings API calls

### 3.4 Store Tests

Tests for Zustand state stores and localStorage-backed state.

Examples:
- `stores/auth-store.test.ts` tests authentication state transitions
- `features/market/stores/watchlist-store.test.ts` tests watchlist persistence
- `features/journal/journal-storage.test.ts` tests trade journal local storage
- `features/settings/settings-preferences.test.ts` tests user preference storage

### 3.5 Integration Tests

Tests that exercise multi-component workflows with realistic state transitions.

Example:
- `protected-workflow-state.integration.test.tsx` tests the full auth-protected page flow including redirect, session check, and content rendering

## 4. Fixture and Mock Patterns

### 4.1 Axios Adapter Mocking

From [`src/web/src/test/api-test-utils.ts`](../../src/web/src/test/api-test-utils.ts):

```ts
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"

beforeEach(() => {
  installApiMock((config) => {
    if (config.url?.includes("/profiles/me")) {
      return { full_name: "Test User", risk_level: "medium" }
    }
    return {}
  })
})

afterEach(() => restoreApiMock())
```

### 4.2 Auth Session Seeding

From [`src/web/src/test/auth-test-utils.ts`](../../src/web/src/test/auth-test-utils.ts):

```ts
import { seedStoredAuthSession, clearStoredAuthSession } from "@/test/auth-test-utils"

beforeEach(() => seedStoredAuthSession("local"))
afterEach(() => clearStoredAuthSession())
```

This creates a fake Supabase session in localStorage with a test user (`trader@example.com`), valid tokens, and an expiry far in the future.

### 4.3 FakeWebSocket

From [`src/web/src/test/websocket-test-utils.ts`](../../src/web/src/test/websocket-test-utils.ts):

```ts
import { FakeWebSocket, installFakeWebSocket } from "@/test/websocket-test-utils"

let restore: () => void

beforeEach(() => { restore = installFakeWebSocket() })
afterEach(() => restore())

test("receives market data", () => {
  const ws = FakeWebSocket.instances[0]
  ws.emitOpen()
  ws.emitMessage({ symbol: "BTCUSDT", price: "67000.00" })
  // ...assertions
})
```

### 4.4 MSW Handlers

MSW (Mock Service Worker) is installed as a dev dependency. Tests that need HTTP-level mocking can define request handlers:

```ts
import { setupServer } from "msw/node"
import { http, HttpResponse } from "msw"

const server = setupServer(
  http.get("*/api/v1/profiles/me", () =>
    HttpResponse.json({ full_name: "Test", risk_level: "medium" })
  ),
)

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

## 5. Running Tests

### Full Suite

```bash
cd src/web
npm run test
```

This runs `vitest run --environment jsdom --maxWorkers=2`.

### Single File

```bash
cd src/web
npx vitest run src/features/bots/bots-page.test.tsx
```

### Watch Mode

```bash
cd src/web
npx vitest --watch
```

### Interactive UI

```bash
cd src/web
npx vitest --ui
```

## 6. Coverage Reporting

Coverage measurement is available through `@vitest/coverage-v8` (not yet added to `devDependencies`). When configured:

```bash
cd src/web
npx vitest run --coverage
```

No hard coverage gate is enforced in CI at this time. The TypeScript build (`tsc -b`) and lint (`npm run lint`) serve as the primary CI quality gates.

## 7. Feature-to-Test Map

| Feature | Page Test | API Test | Component Tests | Hook/Store Tests |
| --- | --- | --- | --- | --- |
| Auth | login, register, forgot-password, reset-password pages | N/A (Supabase client) | password-strength-meter, public-auth-route | auth-store, auth-provider |
| Profile | profile-page | profile-api | profile-form, profile-settings-tab | use-profile |
| Dashboard | dashboard-page | dashboard-api | portfolio-summary-bar, portfolio-value-card, recent-alerts-timeline | use-dashboard-data, dashboard-summary |
| Bots | bots-page | bot-simulations-api | bot-creation-wizard, bot-parameters-step, bot-performance-summary, bot-review-sidebar, bot-review-step, bot-strategy-step | use-bot-simulations, bot-wizard |
| Market | N/A (workspace) | api, sandbox-api | ai-signal-panel, candlestick-chart, market-workspace, order-panel, price-ticker-bar, symbol-search, timeframe-selector, tutor-panel | watchlist-store, market-stream, use-sandbox |
| Alerts | alerts-page | N/A | alert-toasts | N/A |
| Settings | settings-page | credentials-api, llm-api | add-credential-dialog, connected-exchanges-status, credential-confirm-dialog, credential-management, credentials-settings-tab, llm-provider-config, llm-settings-tab, llm-usage-dashboard, llm-usage-limits, llm-usage-log | settings-preferences |
| ML Gateway | N/A | ml-api | ml-gateway-status-card | N/A |
| Reports | reports-page | reports-api | anomaly-detection-panel, period-selector, price-forecast-chart, sentiment-timeline, signal-history-table | use-report-data |
| Journal | journal-page | N/A | journal-entry-form | journal-storage |
| Onboarding | onboarding-page | N/A | N/A | N/A |
| Layouts | N/A | N/A | root-layout, sidebar, topbar | N/A |
| Lib | N/A | N/A | N/A | api-client, backend-health, redaction, supabase, websocket-client |

# TradingClaw v1 Wireframes

Low‑fidelity wireframes for the v1 scope (SC‑01 XAI, SC‑02 News & Sentiment, SC‑05 Smart Orders, SC‑06 Exchange Onboarding, SC‑08 Portfolio Sync, SC‑10 Cost Governance). Each section describes the screen's purpose, the data it consumes, an ASCII layout, and the components / interactions the frontend team must implement.

The screens are designed for a desktop‑first SaaS data‑density aesthetic (1440 × 900 reference), responsive down to 1024 px. Tablet/mobile screens are deferred to v2.

## 0. Global frame

All authenticated screens share the same shell:

```
+----------------------------------------------------------------------------------+
| Sidebar (240)   | Topbar (56)                                                    |
| TradingClaw     |  [Symbol search]      [Theme] [Bell N] [User v]                |
| -- nav --       +----------------------------------------------------------------+
| > Dashboard     |                                                                |
|   Market        |                                                                |
|   Bots          |                Route content (12-col CSS grid, 24 gutter)      |
|   Alerts        |                                                                |
|   Journal       |                                                                |
|   Reports       |                                                                |
|   Settings      |                                                                |
|   Admin*        |                                                                |
+----------------------------------------------------------------------------------+
```

- Sidebar: collapsible; persists per user.
- Topbar `[Symbol search]` is a typeahead over `/api/v1/market-data/{provider}/assets`.
- Bell renders the `NotificationService` inbox (in‑app subset of SC‑02, SC‑05, SC‑08 events).
- `Admin*` only renders when `user_profiles.role = 'admin'`.
- Banner area sits below the topbar; used for `X-TradingClaw-LLM-Degraded: true` ("AI maintenance in progress") and exchange‑key revoked alerts.

## 1. Dashboard (`/`) — landing screen

**Purpose**: 10‑second overview. Shows P&L, open exposure, latest signals, top news, and active risk state.

**Consumes**: `GET /api/v1/portfolio/summary`, `GET /api/v1/signals?limit=5`, `GET /api/v1/news?limit=5`, `GET /api/v1/risk/state`.

```
+----------------------------------------------------------------------------------+
| Banner (optional): "AI degraded" / "Exchange key revoked" / "Trading locked"    |
+----------------------------------------------------------------------------------+
| KPI ROW (4 cards, equal width)                                                   |
| [Total Equity]  [Today P&L]      [Open Positions]   [Win rate 30d]              |
|  $12,430.18      +$214 (+1.8%)    7  $4,200 mark    62%                          |
+----------------------------------------------------------------------------------+
| LEFT (8 cols)                                       | RIGHT (4 cols)            |
| Portfolio P&L curve (sparkline + area chart, 30d)   | Latest signals (5 rows)   |
|                                                     |  BUY  BTCUSDT  0.82 [Why?]|
| Allocation donut + table                            |  SELL ETHUSDT  0.71 [Why?]|
| [BTC 42%][ETH 31%][SOL 14%][Cash 13%]               |  ...                      |
|                                                     |---------------------------|
|                                                     | News digest               |
|                                                     |  - Headline 1   sent +0.4 |
|                                                     |  - Headline 2   sent -0.7 |
+----------------------------------------------------------------------------------+
```

Components: `KpiCard`, `PnlCurveChart` (lightweight-charts area), `AllocationDonut`, `SignalListItem` (with explainer trigger), `NewsDigestList`.

## 2. Market detail (`/market/:symbol`) — SC‑01 XAI flow

**Purpose**: Single‑asset analysis. Heart of the XAI experience.

**Consumes**: `GET /api/v1/market-data/{provider}/ohlcv/{symbol}`, `WS /ws/market/{symbol}`, `GET /api/v1/signals/{symbol}/latest`, `GET /api/v1/signals/{signal_id}/explanation`, `GET /api/v1/sentiment/{symbol}?window=24h`, `GET /api/v1/risk/state`.

```
+----------------------------------------------------------------------------------+
| BTCUSDT  $67,432.10  ▲ +1.42%   24h vol 28.4B    [paper|testnet|live mode]      |
+----------------------------------------------------------------------------------+
| LEFT (9 cols)                                       | RIGHT (3 cols, tabs)      |
| TradingView candle chart (lightweight-charts)       | [Signal] [Order] [Tutor]  |
| with signal markers (▲ BUY, ▼ SELL)                 |---------------------------|
| Hover marker -> open popover -> [Why?] -> XAI panel | Signal panel (selected):  |
|                                                     |  Type: BUY                |
| Indicators row: RSI, MACD, Volume bars              |  Confidence: 0.82         |
|                                                     |  Predictor: kronos-base   |
| Sentiment timeline (-1..+1) below chart             |  [Why this signal?]       |
|                                                     |---------------------------|
|                                                     | Order panel:              |
|                                                     |  Side: BUY / SELL         |
|                                                     |  Qty:  0.05               |
|                                                     |  Type: MKT / LMT          |
|                                                     |  Smart: [Trailing 2%]     |
|                                                     |  [Place order]            |
|                                                     |  ! Locked / Psychology    |
|                                                     |    warning inline         |
+----------------------------------------------------------------------------------+
```

### 2.1 "Why?" XAI panel (modal/drawer on right)

```
+--------------------------- Why this BUY signal? -----------------------------+
| Summary (LLM, English)                                                       |
| "Kronos predicts an upward trend with 82% confidence; FinBERT reports ..."   |
|                                                                              |
| Top drivers (SHAP bar chart)                                                 |
|   RSI break of 70 .......... +0.31  (positive)                               |
|   News sentiment 24h ....... +0.24  (positive)                               |
|   Volume spike ............. +0.18  (positive)                               |
|   MACD divergence .......... -0.09  (negative)                               |
|                                                                              |
| Conflicts / risks                                                            |
|  ⚠ Whale wallet outflow detected 2h ago                                      |
|                                                                              |
| Footer: model_version, prompt_version, generated_at,                         |
| [Open in Journal]  [Use this signal in an order]                             |
+------------------------------------------------------------------------------+
```

Components: `XaiSummary`, `ShapBarChart`, `RiskTagList`, `LlmDegradedBadge` (shown if `meta.llm.degraded`).

## 3. Smart Order builder (`/bots` tab "Smart orders") — SC‑05

**Purpose**: Create / monitor trailing stop, OCO, price alert. Replaces stub `features/bots`.

**Consumes**: `GET /api/v1/smart-orders`, `POST /api/v1/smart-orders`, `WS /ws/market/{symbol}`.

```
+----------------------------------------------------------------------------------+
| Tabs: [Active 4] [Triggered] [Cancelled]                  [+ New smart order]    |
+----------------------------------------------------------------------------------+
| Active table                                                                     |
|  Symbol   Type           Trigger        Peak     Status      Created   Actions   |
|  BTCUSDT  Trailing 2.0%  -              $67,810  ACTIVE      2h ago    [X][i]    |
|  ETHUSDT  OCO leg A      LMT $3,200     -        ACTIVE      1h ago    [X][i]    |
|  ETHUSDT  OCO leg B      STP $2,900     -        ACTIVE      1h ago    [X][i]    |
|  SOLUSDT  Price alert    >= $180        -        ACTIVE      30m ago   [X][i]    |
+----------------------------------------------------------------------------------+
```

### 3.1 New smart order modal

```
+--------------------------- New smart order ---------------------------+
| Symbol  [BTCUSDT v]            Mode  [alert_only|paper|testnet|live] |
| Type    ( ) Price alert                                              |
|         (•) Trailing stop                                            |
|         ( ) OCO                                                      |
|----------------------------------------------------------------------|
| If Trailing stop:                                                    |
|   Side          [SELL v]                                             |
|   Quantity      [____]                                               |
|   Trail percent [2.0 %]                                              |
|----------------------------------------------------------------------|
| Notifications: [x] In-app  [x] Telegram  [ ] Email                   |
|                                                                      |
| Live mode requires:                                                  |
|   ✓ Exchange key VALID + trade permission                            |
|   ✓ trading_locked = false                                           |
|   ✓ confirmation checkbox                                            |
|                                                                      |
|                                          [Cancel]  [Create alert]    |
+----------------------------------------------------------------------+
```

Components: `SmartOrderTable`, `SmartOrderForm`, `ModeBadge`, `LivePreflightChecklist`.

## 4. Exchange onboarding wizard (`/settings/exchanges`) — SC‑06

**Purpose**: Securely add Binance / VNDirect keys with permission check.

**Consumes**: `GET /api/v1/credentials`, `PUT /api/v1/credentials/{exchange}`, `POST /api/v1/credentials/{exchange}/verify`.

```
+----------------------------------------------------------------------------------+
| Step 1 of 3   Choose exchange                                                    |
|  ( • ) Binance       ( ) VNDirect                                                |
|                                                                                  |
| Step 2 of 3   Paste API credentials                                              |
|  API key     [********************************] (masked on blur)                 |
|  API secret  [********************************]                                  |
|  Label       [Optional label e.g. "main account"]                                |
|  [ ] I confirm this key has NO withdrawal permission                             |
|                                                                                  |
| Step 3 of 3   Verify & save                                                      |
|  ✓ Format ok                                                                     |
|  ✓ Connected to Binance                                                          |
|  ✗ Withdrawal permission detected -> REJECTED                                    |
|  [ Show me how to create a restricted key ]                                      |
|                                                                                  |
|                                            [Back]  [Verify & save]               |
+----------------------------------------------------------------------------------+
```

Active key panel below the wizard:

```
+ Saved keys -------------------------------------------------------------+
| Binance     ****1234   VALID     last verified 5m ago   [Rotate][Delete]|
| VNDirect    not connected                       [+ Connect]             |
+-------------------------------------------------------------------------+
```

Components: `WizardStepper`, `MaskedSecretInput`, `PermissionCheckResult`, `KeyRotateConfirmModal`.

## 5. Portfolio (`/portfolio` or Dashboard right rail) — SC‑08

**Purpose**: Per‑exchange balance reconciliation + history.

**Consumes**: `GET /api/v1/portfolio/balances`, `GET /api/v1/portfolio/snapshots?from=...&to=...`, `POST /api/v1/portfolio/sync`.

```
+----------------------------------------------------------------------------------+
| Header: Last sync 4 min ago   [Sync now]   Auto every 15 min                     |
+----------------------------------------------------------------------------------+
| LEFT (7 cols)                                       | RIGHT (5 cols)            |
| Allocation donut + per-asset table                  | P&L history                |
|  Asset   Exchange   Total   Available   Locked      |  Range [7d|30d|90d|YTD]    |
|  BTC     Binance    0.18    0.18        0.00        |  Area chart of total_value |
|  ETH     Binance    1.20    1.10        0.10        |                            |
|  USDT    Binance    420     420         0           |  Delta since last snapshot |
|  ...                                                |  +$214 (+1.8%) today       |
+----------------------------------------------------------------------------------+
| Reconciliation log                                                               |
|  [13:42] Detected external order on Binance: SELL 0.02 BTC. Flagged as EXTERNAL.|
|  [12:00] Snapshot saved.                                                         |
+----------------------------------------------------------------------------------+
```

Components: `BalanceTable`, `AllocationDonut` (shared), `SyncStatusPill`, `ExternalOrderBadge`.

## 6. News & Sentiment (`/market/:symbol` tab "News" or `/news`) — SC‑02

**Purpose**: Daily digest with `fact_score` and `sentiment_score`. Optional symbol filter.

**Consumes**: `GET /api/v1/news?symbol=BTC&from=...&to=...`, `GET /api/v1/sentiment/{symbol}?window=24h`.

```
+----------------------------------------------------------------------------------+
| Filters: [Today v] [Sources: all v] [Symbol: BTC v] [Min fact_score 0.4]         |
+----------------------------------------------------------------------------------+
| Sentiment timeline (-1..+1) for BTC, 24h                                         |
+----------------------------------------------------------------------------------+
| Headline                              Sent.   Fact   Category   Source   Time   |
| "Fed signals rate cut..."             +0.62   0.86   macro      Reuters  08:14  |
| "Whale moves 1.2k BTC to Binance"     -0.41   0.71   on-chain   X        07:55  |
| "Rumor: protocol hack" ⚠ unverified   -0.78   0.22   company    Reddit   06:30  |
+----------------------------------------------------------------------------------+
```

Components: `SentimentTimelineChart`, `NewsTable`, `FactScoreBadge` (`⚠` when < 0.3).

## 7. Admin Cost Dashboard (`/admin/llm-costs`, role gated) — SC‑10

**Purpose**: Visibility into Gemini spend and backend LLM health.

**Consumes**: planned `GET /api/v1/admin/llm-usage/summary?period=month`,
`GET /api/v1/admin/gemini/health`, `GET /api/v1/admin/quota-config`, and
`PUT /api/v1/admin/quota-config/{agent}`.

```
+----------------------------------------------------------------------------------+
| Header: Month-to-date spend $112.40 / $200.00 (56%)   [Refresh]                  |
| Bars: warn at 80% (orange), block at 100% (red)                                  |
+----------------------------------------------------------------------------------+
| LEFT (6 cols)                                       | RIGHT (6 cols)            |
| Stacked bar: spend per day, segmented by agent      | Gemini health             |
|  insight | tutor | monitor | news                   |  gemini      99.9% uptime  |
|                                                     |              0.8% fallback |
| Top users (table)                                   |  fallback    0.8%          |
|  user@x.com    $12.40   42% cache hit               |  no browser LLM keys      |
|  user@y.com    $8.10    51% cache hit               |  backend-managed only     |
+----------------------------------------------------------------------------------+
| Quota config (per agent)                                                         |
|  Agent    Monthly budget   Soft%   Hard%   Cache TTL    Default model            |
|  insight  $80              80      100     1h           gemini-2.5-flash         |
|  tutor    $40              80      100     24h          gemini-2.5-flash         |
|  news     $40              80      100     6h           gemini-2.5-flash         |
|  monitor  $40              80      100     1h           gemini-2.5-flash         |
|                                                                       [Save]     |
+----------------------------------------------------------------------------------+
| Gemini fallback events (last 50)                                                 |
|  [12:31] insight  gemini -> rule_based   HTTP_429   resolved_by=rule_based       |
|  [11:02] tutor    gemini -> rule_based   TIMEOUT    resolved_by=rule_based       |
+----------------------------------------------------------------------------------+
```

Components: `BudgetProgressBar`, `SpendStackedBar`, `GeminiHealthCard`, `QuotaConfigForm`, `SystemLogTable`.

## 8. Authentication screens (`/login`, `/signup`) — prerequisite

```
+--------------------------------------------+
|       TradingClaw                          |
|       Sign in to your account              |
|                                            |
|       Email     [..................]       |
|       Password  [..................]       |
|                                            |
|       [Sign in]                            |
|       or [Continue with Google]            |
|                                            |
|       Forgot password?    Create account   |
+--------------------------------------------+
```

Routes are unauthenticated. After Supabase session is set, `Axios` interceptor injects the JWT and the user is redirected to the last visited route or `/`.

## 9. Shared design tokens

These should be encoded in `src/web/src/index.css` / Tailwind config.

| Token | Value |
| --- | --- |
| `--color-bg` (light) | `oklch(0.99 0 0)` |
| `--color-bg` (dark) | `oklch(0.16 0.01 270)` |
| `--color-fg` (light) | `oklch(0.18 0.02 270)` |
| `--color-fg` (dark) | `oklch(0.94 0.02 270)` |
| `--color-positive` | `oklch(0.72 0.18 152)` |
| `--color-negative` | `oklch(0.65 0.22 27)` |
| `--color-warning` | `oklch(0.78 0.16 80)` |
| `--space-density` | 4 px grid |
| `--radius-md` | 6 px |
| Font (UI) | Geist Variable |
| Font (mono) | Geist Mono |

Data tables follow a 32 px row height (compact) with optional 40 px comfortable mode toggled in user settings.

## 10. Implementation notes for the frontend team

1. Every route declared in `src/web/src/App.tsx` already exists as a stub; replace stub `index.tsx` with the components named above and group them per feature.
2. Use generated types from backend `/openapi.json` (Phase 1 deliverable). Do not hand‑roll request/response types.
3. Charts: `lightweight-charts` for OHLCV + sparkline + sentiment timeline (single library, smaller bundle). Donut/Stacked-bar use a thin custom SVG or `visx` if needed.
4. State: TanStack Query for server state; Zustand for UI state (selected symbol, sidebar collapsed, theme).
5. Realtime: a single Zustand store subscribes to `/ws/market/{symbol}` per visible symbol; pushes ticks into TanStack Query cache via `setQueryData`.
6. Accessibility: every interactive control must reach NFR‑U‑03 and NFR‑U‑04 in `docs/nfr.md`.

These wireframes are pre‑Figma; once they are validated they can be transferred into Figma frames using the same component names so the codebase and the design library stay in sync.

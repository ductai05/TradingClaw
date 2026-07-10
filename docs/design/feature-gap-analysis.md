# TradingClaw — Feature Gap Analysis

> Comparison of the implemented codebase against the product specification in
> [`docs/description.md`](../description.md) (Vision + Software Architecture, v0.2).
> Scope classification reflects confirmed project intent: **course demo**, with
> **live trading** and **Vietnamese-market data** intentionally deferred/dropped.

**Date:** 2026-07-08
**Reviewed branch:** `develop`
**Verdict:** Strong MVP / demo. Core AI-analysis surface is real and wired end-to-end.
Not ready for paying real users, primarily because trading is simulation-only and
several spec-listed surfaces (Admin, Backtest, 2FA) are absent.

---

## 1. Summary Table

| Spec Area | Spec Ref | Status | Notes |
| --- | --- | --- | --- |
| Auth / onboarding / profile | 3.3, 3.5 | ✅ Implemented | Supabase JWT, onboarding wizard, profile flow |
| Exchange credential management | 3.1 | ✅ Implemented | AES-vault storage, validate/verify, key-state control |
| Market data (charts, WS, real-time) | 3.3, 4.1 | ✅ Implemented | Real Binance candles/ticker/orderbook/trades + WebSocket |
| Insight (forecast, sentiment, XAI reports) | 3.2 | ✅ Implemented (proxied) | UI + ML gateway; models run in **external** service |
| Tutor (journal, decision explain) | 3.2 | ✅ Implemented | Explain-decisions + journal features |
| RiskGuard / Psychology (FOMO/revenge) | 3.2, 5.4 | ✅ Implemented | Isolation Forest local model, vector evaluation |
| News + FinBERT labeling | 3.2 | ✅ Implemented | RSS/API fetch, FinBERT scoring, retention |
| Bots / Monitor (trailing stop, OCO) | 3.2 | ⚠️ Simulation-only | Logic exists; no live/testnet execution |
| ML models (Kronos/FinBERT/Llama) | 6, 7.1 | ⚠️ Divergent deployment | Proxied to external service, not loaded-to-RAM in backend |
| Live / testnet order execution | 3.2, 5.1 | ⛔ Not implemented (deferred) | Explicit "future scope"; `LIVE_TRADING_ENABLED=false` |
| TradingClaw-Backtest / BacktestAgent | 3.2, 5.4, 6, 7 | ⛔ Missing | No historical backtest engine |
| Admin Dashboard | 3.4 | ⛔ Missing | No admin route/UI; usage stats are per-user only |
| 2FA / biometric / OAuth 2.0 | 4.2 | ⛔ Missing | Email/password + social **placeholders** only |
| Vietnamese market (VN Direct/FireAnt/Vietstock) | 1, 3.3, 4.4 | ⛔ Dropped (intentional) | Retired in spec 007; crypto/Binance only |
| LangGraph agent orchestrator | 5.3, 5.4 | ⛔ Not present | Only RiskGuard agent + plain services |

Legend: ✅ done · ⚠️ partial/divergent · ⛔ absent

---

## 2. Implemented — Real & Wired

These are functional end-to-end and demo-ready.

- **Auth & account** — Supabase-backed JWT sessions, register/login/forgot/reset
  pages, protected routes, onboarding stepper
  ([`src/web/src/features/onboarding`](../../src/web/src/features/onboarding)).
- **Credentials** — AES vault storage, validate/verify, key-state toggle
  ([`credential_service.py`](../../src/apps/services/credential_service.py),
  [`routes/credentials.py`](../../src/apps/api/routes/credentials.py)).
- **Market data** — real Binance OHLCV, ticker, order book, recent trades, plus a
  WebSocket streaming channel
  ([`market_data_service.py`](../../src/apps/services/market_data_service.py),
  [`routes/ws_market.py`](../../src/apps/api/routes/ws_market.py)).
- **Insight / Reports** — price-forecast chart, sentiment timeline, signal-history
  table, anomaly-detection panel, all bound to the ML gateway
  ([`src/web/src/features/reports`](../../src/web/src/features/reports)).
- **Tutor** — decision explanation + trade journal
  ([`tutor_service.py`](../../src/apps/services/tutor_service.py),
  [`routes/tutor.py`](../../src/apps/api/routes/tutor.py)).
- **RiskGuard / Psychology** — FOMO/revenge/normal vector evaluation over a local
  Isolation Forest model
  ([`risk_guard_agent.py`](../../src/apps/agents/risk_guard_agent.py),
  [`src/models/isolation_forest.joblib`](../../src/models/isolation_forest.joblib)).
- **News** — RSS + API sources, FinBERT-only labeling, retention cap
  ([`news_service.py`](../../src/apps/services/news_service.py)).
- **Frontend breadth** — 13 feature modules (dashboard, market, bots, alerts,
  journal, reports, settings, ML status, docs, …) with substantial test coverage.

---

## 3. Partial / Divergent from Spec

### 3.1 Bots / Monitor — simulation only
Trailing-stop and OCO logic are implemented
([`bot_engine.py`](../../src/apps/services/bot_engine.py):
`evaluate_trailing_stop`, `evaluate_oco`), but they run against a simulation store,
not the live market. [`monitor_service.py`](../../src/apps/services/monitor_service.py)
aggregates simulation status and component health — it does **not** perform the
spec's real-time risk cutoff on live open orders (spec 3.2: "close open orders in < 2s").

**Impact:** The Monitor / Risk-Guard "< 2s auto-close" promise is not exercisable on
real positions. Acceptable for a demo, but the spec's headline safety guarantee is
unproven at runtime.

### 3.2 ML deployment — external proxy vs. in-RAM
Spec 7.1 states Kronos-Base, FinBERT, and Isolation Forest are statically embedded in
the FastAPI backend and loaded to RAM at startup. In the code, only Isolation Forest is
local; **Kronos and FinBERT are called over HTTP** to an external inference service via
[`ml_client.py`](../../src/apps/services/ml_client.py). The gateway degrades to an
`unavailable` model state when that service is down.

**Impact:** Adds a network dependency the architecture doc says was designed away
(inter-service latency). During a demo, if the external ML service is offline,
Insight / Reports / Tutor degrade to the fallback state. **Demo risk — verify the
`unavailable` UI path renders cleanly rather than erroring.**

---

## 4. Missing — Spec Features Not Implemented

### 4.1 Live / testnet order execution — *deferred (accepted)*
Explicitly out of scope per
[`order-execution.md`](../backend/services/order-execution.md): Phase 3A "does not place,
submit, or execute paper/testnet/live orders." `LIVE_TRADING_ENABLED=false` by default.
Confirmed intentional; not a demo blocker.

### 4.2 Vietnamese market — *dropped (accepted)*
VN Direct / FireAnt / Vietstock integrations retired in
[`specs/007-vndirect-retirement…`](../../specs/007-vndirect-retirement-bot-engine-completion/spec.md).
The system is now crypto / Binance only. This removes a headline differentiator from the
Vision doc ("first-class support for Vietnamese-market data"), but is confirmed intentional.

### 4.3 Admin Dashboard — **gap worth closing**
Spec 3.4 promises user management plus Gemini token / API-cost monitoring. No
admin route or UI exists. Active backend usage data is scoped to sanitized
`llm_token_logs`; the previous Settings AI / LLM usage component has been
removed.
**Low effort:** a role-gated admin route over the existing token log repository
would satisfy the spec surface.

### 4.4 Backtest — **gap worth closing**
Spec lists TradingClaw-Backtest (3.2), BacktestAgent (5.4), backtest isolation (5.1),
evaluation datasets (7.3), and `BACKTEST_RESULTS` storage (5.6). None implemented.
**Medium effort:** the bot simulation primitives (`bot_engine`, tick evaluation) plus
Binance historical candles could back a "run strategy over history → P/L" view.

### 4.5 2FA / biometric / OAuth 2.0 — **security gap**
Spec 4.2 marks 2FA/biometric as *mandatory* for sensitive actions (API-key changes,
budget settings). None found; social logins are placeholders
([`social-login-placeholders.tsx`](../../src/web/src/features/auth/components/social-login-placeholders.tsx)).
**Recommendation:** implement TOTP for sensitive actions, or explicitly record the
omission in the disclaimer/roadmap so it reads as a deliberate scope cut rather than a hole.

### 4.6 LangGraph orchestrator — internal, low priority
Spec 5.3/5.4 describe a LangGraph Agent Orchestrator coordinating five agents. Only a
RiskGuard agent exists; Insight/Monitor/Tutor are plain services and `langgraph` is not a
dependency. Not user-visible; no demo impact.

---

## 5. Recommended Priorities (for a demo that mirrors the spec)

1. **Admin Dashboard** (4.3) — highest spec-coverage payoff per unit effort; reuses
   existing usage component + log repo.
2. **Backtest view** (4.4) — reuses bot-simulation engine + Binance history; closes a
   prominently advertised AI feature.
3. **2FA — build or document** (4.5) — either add TOTP for sensitive actions, or convert
   it into an explicit, disclosed roadmap item.
4. **Harden ML fallback** (3.2) — confirm the `unavailable` state renders gracefully so an
   external-service outage doesn't break the demo.

Items 4.1 (live trading) and 4.2 (VN market) require no action — confirmed intentional
scope decisions.

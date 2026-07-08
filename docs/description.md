# TradingClaw — Project Reference

> Consolidated project documentation combining the **Vision Document (v0.2)** and the **Software Architecture Document (v0.2)**. Written to be read by Claude Code as the primary source of project context. Diagrams and screenshots from the source `.md` files were omitted (they were embedded binary images); this file preserves all textual specification, requirements, and design decisions.

---

## 1. Project Overview

**TradingClaw** is an AI-assisted financial trading platform (stocks + crypto). Beyond conventional automated-trading tooling, it integrates AI Agents for market-sentiment analysis, **Explainable AI (XAI)** for trade-decision reasoning, and behavioral/trade-journal analysis that warns users about emotion-driven risk.

**Core differentiators vs. competitors (Binance, OKX, TradingView, TrendSpider, Tickeron):**

- Explains _why_ a BUY/SELL signal is generated instead of acting as a black box.
- Reads the user's own trade history and gives personalized coaching (`TradingClaw-Tutor`).
- Combines LLM + XAI so trading is more transparent, safer, and personalized per trader.
- First-class support for Vietnamese-market data and Vietnamese-language financial news.

**Primary goals for users:** maximize profit, save analysis time, and control psychological/emotional risk.

---

## 2. Users

### 2.1 User Profiles

**1. New Trader** (e.g. "Nguyễn Văn An", 35, office worker)

- < 1 year experience; basic finance knowledge; can't read complex technical charts.
- Very high usage during market hours (9:00–15:00) and evenings for news.
- Trades on news + herd mentality; forgets to keep a trade journal.
- Needs: easy-to-understand analysis, fast signals, over-trading warnings, quick/accurate jargon explanations.
- Constraints: limited time (lunch breaks only); easily swayed by short-term volatility.

**2. Semi-Pro Trader** (e.g. "Tài Văn Chính", 28–45, mid-level manager)

- 3–5 years experience in stocks + crypto; strong technical + macro knowledge; power user.
- Uses the system early morning and lunch; requires _highly accurate_ push notifications.
- Wants AI to summarize hundreds of news items into a short paragraph and to backtest personal strategies quickly.
- Constraints: no time to watch candles continuously; job pressure sometimes leads to rushed decisions.

**3. System Admin** (technical operator)

- Operates and maintains all infrastructure: databases, real-time data pipelines, AI-agent monitoring, API cost control (LLM + exchanges), incident response.
- Uses dashboards + automatic alerts; not continuously monitoring 24/7.
- Wants: stable self-healing system, clear LLM-token cost stats for budget control, resilient news crawlers.
- Constraint: not a finance expert, so hard to distinguish "business-wrong" AI output from "technically-wrong" output; depends on log/alert quality.

### 2.2 User Tasks & Environment

| Task              | Goal                                                 | Performed by | Frequency              | Constraint                                |
| ----------------- | ---------------------------------------------------- | ------------ | ---------------------- | ----------------------------------------- |
| Watch charts      | Observe real-time price to decide                    | User         | Continuous per session | Low latency, smooth UI                    |
| Produce insight   | Understand news↔price correlation                    | AI system    | 2–3×/day               | Cite trusted sources; avoid hallucination |
| Monitor trading   | Prevent emotional/off-plan trades                    | AI system    | Real-time              | Instant alerts, but non-intrusive         |
| Optimize strategy | Analyze journal, flag mistakes, suggest improvements | AI system    | Weekly                 | Requires access to order history          |
| Summarize market  | 1-minute-read market + sentiment update              | AI system    | 2×/day (pre-session)   | Multi-source, concise                     |

---

## 3. Product Features (Functional Requirements)

### 3.1 Exchange Account Connection & Management

- Integrate API keys from supported stock/crypto exchanges.
- **Setup:** user provides API Key, Secret Key, selects permissions.
- **Validation & encryption:** system validates the API and ensures **withdrawal permission is never enabled** (asset protection).
- **Portfolio management:** view balance, open positions, and trade history on the dashboard.
- **Edit/disconnect:** user can edit or delete an API connection at any time.

### 3.2 AI Feature Group

- **TradingClaw-Insight** (Market analysis & XAI): collects market data + news; uses LLM to analyze fear/greed and forecast price; acts as a critical-review expert.
  - NLP news-analysis accuracy target **> 80%**.
  - Noise filtering: LLM summarizes long articles into price-relevant "key takeaways", removing junk/fake news.
  - Multi-source: combines technical data (price, volume) with unstructured news/social data for a fear/greed index.
  - XAI: must output the reason/explanation for each trend it produces.
- **TradingClaw-Monitor** (Monitoring & risk management): auto-executes advanced orders (Trailing Stop, OCO) and a Risk Guard (auto-cutoff on extreme volatility). Sends push notification with the risk-violation reason in **< 2 seconds**.
- **TradingClaw-Tutor** (Behavior & journal analysis): LLM analyzes the trader's order history to find causes of losing trades and gives personalized advice.
- **TradingClaw-Backtest** (Strategy validation & optimization): simulation environment to evaluate personal strategies or AI-suggested signals on historical data.

### 3.3 Core & Auth

- Interactive charts: real-time price from exchange APIs (Binance, VN Direct), AI indicators drawn directly on candles.
- Secure login/registration and account management.

### 3.4 Admin Dashboard

- User management + metrics/cost: LLM token consumption stats, OpenAI/internal-model API cost monitoring, user-activity management.

### 3.5 Onboarding / Tutorial

- Interactive walkthrough on first login introducing the 4 main functions (Insight, Monitor, Tutor, Backtest).
- Step-by-step guide to connect exchange API keys.
- Smart tooltips beside AI indicators (definition / short reason on hover).
- Learning center: guides + short videos for advanced orders (Trailing Stop, OCO).
- Paper-trading / simulation mode using real market data with virtual money.

---

## 4. Non-Functional Requirements

### 4.1 UI

- Intuitive AI chatbot with Vietnamese + English NLP support.
- Smooth charts; support/resistance drawing responds instantly.
- Chart data latency **< 1s** vs. source.
- Monitor alerts sent **< 2s** after a risk threshold is breached.

### 4.2 Security

- **OAuth 2.0 + JWT** for login/session management.
- **2FA / biometric** mandatory for sensitive actions (changing API keys, large budget settings).
- Sensitive data (trade journals, API keys) encrypted with **AES-256**. Withdrawal permission on API keys is never stored. All data in transit is encrypted.

### 4.3 Environment

- **Low latency:** tick-by-tick data and order execution processed in milliseconds.
- **Availability:** 24/7, **99.9% uptime** (crypto never sleeps).
- **Scalability:** stream from multiple exchange APIs (Binance, OKX, VN Direct) concurrently; send thousands of push notifications simultaneously.
- **Fault tolerance:** if a news-crawl agent fails, auto-fallback to a backup source or show "data updating" instead of hanging.
- **Accessibility:** at least Vietnamese + English; Tutor explains complex finance terms in plain language.
- **Maintainability:** source packaged in Docker containers; logging system to trace AI-agent behavior and detect logic errors during Insight analysis.

### 4.4 Constraints & Dependencies

- **Platform:** must run smoothly on modern browsers (Chrome, Edge).
- **Third-party:** LLM APIs; financial-data APIs (Binance API, FireAnt, Vietstock).
- **Legal:** must display disclaimer — "AI analyses are for reference only, not direct financial advice." Must comply with Vietnamese securities law and State Securities Commission regulations.

### 4.5 Risks

| Risk                   | Description                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| AI accuracy            | Wrong Insight causes user financial loss                                                   |
| Security               | Leaking personal trade history damages project reputation                                  |
| Latency                | High latency makes Monitor useless during fast crashes                                     |
| Data privacy           | Personal journal/order data must never be used to retrain public AI models without consent |
| Third-party dependency | System disrupted if LLM/finance APIs fail; no fallback → total feature paralysis           |

---

## 5. Architecture

### 5.1 Architectural Goals

- **Transparency:** every AI BUY/SELL signal must include a clear Vietnamese explanation based on technical indicators, news, volume, and on-chain data. No black box; past signal reasons must be reviewable.
- **Security:** exchange credentials encrypted with a **per-user key** (no shared master key). Only "read" + "trade" permissions accepted; withdrawal-capable keys rejected. All API-key add/remove/change actions logged with IP + timestamp.
- **Fault tolerance:** when any AI provider fails/overloads/times out, fallback must occur within **≤ 10s** without disrupting the user.
- **Real-time performance:**
  - Risk monitoring: on daily-loss-limit breach or price spike, detect and close open orders in **< 2s**.
  - Trailing stop: update peak price on every new WebSocket price tick to trigger sell in time.
  - Disconnect: auto-reconnect WebSocket within **5s**; else switch to polling and notify user.
- **Cost management:** every LLM call logs input tokens, output tokens, and estimated cost; auto-switch to a cheaper model when monthly budget is exceeded.
- **Scalability:** add new components without modifying existing ones — new prediction models (Transformer, XGBoost), new exchanges (Kraken, Bybit, VNDirect), new LLM providers (Claude, Llama), new notification channels (Slack, Discord, SMS).
- **Backtest isolation:** backtest engine fully separate from live trading (no shared state/memory/resources). Historical data stored at ≥ 1-minute granularity to simulate trailing stops accurately.
- **Trading-psychology training:** auto-detect harmful patterns (FOMO buying, revenge trading after loss) from order history + emotion journal; show real-time warning before confirming a dangerous order.

### 5.2 Architectural Constraints

- Backend built in OO + async-capable languages; components (agents, services) run in containers; deployed on cloud.
- **AI Agents must not call each other directly** — coordination only via core services (avoids tight coupling).
- API keys never written to any log, never temporarily stored client-side.
- Core components require **≥ 99% uptime**. AI features may degrade to fallback mode on provider failure but must not interrupt the basic trading flow.
- **Resource limits:** each LLM call max 10s (else fail + fallback); each backtest request max 5 min (user can cancel); AI text results (news summaries, explanations) cached with ≥ 1h TTL to avoid duplicate calls.
- **Legal compliance:** system must never auto-withdraw funds to a bank account. Every risk-protection action (auto-close position) logs reason, time, and related values. Sensitive API-key actions require tracing (who, when, from which IP).

### 5.3 Layered Architecture (4 layers)

1. **External Components** — Market Data APIs (Binance/VNDirect), External LLMs (Gemini, OpenRouter), UI (Vite.js).
2. **View Layer (API)** — FastAPI: REST endpoints + WebSocket endpoints.
3. **Controller Layer** — Application Controller, Agent Orchestrator (LangGraph), Risk & Order Controller, Backtest Controller.
4. **Model Layer** — AI models (Kronos, FinBERT, Llama-3-8B, Isolation Forest) + Database (PostgreSQL).

**Connections:**

- UI ↔ Backend: HTTPS (REST) + WebSocket (low-latency real-time).
- Backend ↔ Exchange APIs: WebSocket or HTTPS polling (fallback).
- Backend ↔ External LLMs: HTTPS REST calls.
- Internal components: dependency injection via FastAPI DI container; in-memory method calls (or message queue if scaling out).

### 5.4 AI Agent Core

- **InsightAgent** — generates BUY/SELL signals + XAI.
- **MonitorAgent** — watches market volatility, triggers alerts.
- **TutorAgent** — analyzes trading behavior, produces psychology reports, real-time intervention.
- **RiskGuardAgent** — evaluates risk, locks trading on violation.
- **BacktestAgent** — runs strategy simulations.

**Key classes:**

- `IPredictor` — interface for prediction models; `predict()` returns `PredictionResult` (forecast price + feature importance).
- `ILLMProvider` — interface for external LLMs (OpenAI, Gemini, OpenRouter); enables easy fallback.
- `InsightAgent` — coordinates both interfaces to produce signal + explanation; result saved via repository to `SIGNAL_EXPLANATIONS`.
- `TutorAgent` — uses LLM to analyze order history + `TradeJournal`; returns `TutorReport` (JSON) saved to `TUTOR_REPORTS`.
- `RiskGuardAgent` — calls `IOrderService` to update `UserState.trading_locked`.

### 5.5 Core Services

- **OrderService** — handles all orders (basic + smart); checks `trading_locked` and psychology flags before sending to exchange.
- **VaultService (AesVaultService)** — AES-256 encrypt/decrypt of API keys with per-user key.
- **PsychologyService** — manages psychology flags detected by TutorAgent.
- **PortfolioSyncService** — syncs balances from exchanges; updates `BALANCES` and `PORTFOLIO_SNAPSHOTS`.
- **QuotaService** — checks LLM budget from `ApiUsageLog` + `QuotaConfig`.
- **SemanticCache** — caches LLM queries by `query_hash` to reduce cost.

### 5.6 Database (main tables)

- **USERS** — account info; each user has one `USER_STATE` (1-1) managing the trading lock.
- **USER_EXCHANGE_CONFIG** — encrypted (AES-256) API key, `key_status`, `last_verified_at`.
- **SIGNALS & SIGNAL_EXPLANATIONS** — 1-1; signal + XAI explanation (SHAP values as JSON).
- **ORDERS & SMART_ORDERS** — supports smart orders (trailing stop, OCO); `peak_price` stored for restart recovery.
- **MARKET_SENTIMENT** — timeseries for backtest + trend analysis.
- **USER_PSYCHOLOGY_LOGS** — psychology flags + `order_ids` list for traceability.
- **BACKTEST_RESULTS** — metrics JSON + detailed trade log, fully separate from live trading.
- **API_USAGE_LOGS & QUOTA_CONFIG & SEMANTIC_CACHE** — cost administration.

---

## 6. Machine Learning Models

The system uses 4 ML models, each with a specific role.

### 6.1 Kronos — Price Forecasting

- **Agent:** TradingClaw-Insight. **Size:** Kronos-Base (~102.3M params).
- **How it works:** (1) Quantization — a special tokenizer converts continuous OHLCV candle data into discrete tokens; (2) Autoregressive decoder-only Transformer learns next-candle-token probabilities to forecast future values.
- **Why:** unlike LSTM (overfits a single asset), Kronos generalizes well — pre-trained on huge data from 45 global exchanges.
- **Pros:** strong noise filtering; probabilistic forecasts feed XAI confidence. **Cons:** higher compute than classical stats; latency rises if context window overloads.

### 6.2 FinBERT — News Sentiment

- **Agent:** TradingClaw-Insight & Monitor. **Size:** BERT-Base (~110M params).
- **How it works:** encoder-only Transformer with self-attention; fine-tuned on financial datasets (e.g. TRC2).
- **Why:** financial words carry domain-specific meaning ("Green" = growth, "Liability" = debt); outperforms vanilla BERT at Bullish/Bearish/Neutral classification.
- **Pros:** very high domain accuracy (Accuracy > 90%). **Cons:** 512-token input limit (long reports need pre-summarization).

### 6.3 Llama-3-8B-Instruct — XAI & Tutoring

- **Agent:** TradingClaw-Tutor & XAI Engine. **Size:** 8B params (Quantized 4-bit).
- **How it works:** decoder-only Transformer; takes numeric data from Kronos (feature importance) + user trade history; uses Chain-of-Thought prompting to turn numbers into explanations / psychology reports.
- **Why:** good performance/cost balance; smart enough for complex reasoning (FOMO detection) while API-cost efficient.
- **Pros:** strong multilingual (VI/EN); flexible personalized reports. **Cons:** hallucination risk — may fabricate reasons if not tightly grounded in real data.

### 6.4 Isolation Forest — Anomaly Detection

- **Agent:** TradingClaw-Monitor & Risk Guard. **Size:** lightweight tree-based.
- **How it works:** unsupervised; anomalies are rare/different so they get "isolated" faster in random binary trees.
- **Why:** "black swan" / whale dumps happen fast; needs an ultra-light model that runs real-time on the WebSocket stream (ms frequency) without adding latency.
- **Pros:** very fast, no labeling needed, low RAM/CPU. **Cons:** detects anomalies on current data only; no long-term trend forecasting like Kronos.

### 6.5 Model Summary

| Model            | Task              | Params  | Core Technology            | Primary Advantage                      |
| ---------------- | ----------------- | ------- | -------------------------- | -------------------------------------- |
| Kronos-Base      | Price Forecasting | ~102.3M | Financial Foundation Model | Generalization across assets           |
| FinBERT          | News Sentiment    | ~110M   | Transformer Encoder        | Domain-specific context understanding  |
| Llama-3-8B       | XAI & Tutoring    | 8B      | Autoregressive Decoder     | Advanced reasoning & NL generation     |
| Isolation Forest | Risk Detection    | N/A     | Tree-based Partitioning    | Ultra-low latency real-time monitoring |

---

## 7. Deployment

### 7.1 ML Deployment Strategy

- **Static deployment:** lightweight/fast models — **Kronos-Base**, **FinBERT**, **Isolation Forest** — statically embedded inside the Python FastAPI backend Docker container; loaded into RAM once at server startup (removes inter-service network latency).
- **Dynamic deployment:** **Llama-3-8B-Instruct** (compute-heavy) called dynamically via third-party API (OpenRouter/Groq) to leverage specialized compute without infra cost.

### 7.2 MLOps

- **No-Retrain policy:** due to free-cloud resource limits + strict data privacy (never use personal trade data for AI), models are **not** retrained/fine-tuned/revised after production deployment.
- **Operation & evaluation:** models run in original state; evaluation happens once in the dev environment to confirm quality thresholds.
- **Redeployment:** no auto-retrain pipeline — a new model version (better weights from Hugging Face or re-tuning) is updated directly in source and the whole backend is redeployed.

### 7.3 Evaluation Datasets (Hugging Face)

| Model            | Dataset                                  | Description                                                                          |
| ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| Kronos-Base      | `johnsmith414718/crypto-market-datasets` | OHLCV (1m/15m) for BTC, ETH, SOL — short-term forecast validation                    |
| FinBERT          | `takala/financial_phrasebank`            | 4,840 English financial-news sentences, manually labeled (Positive/Neutral/Negative) |
| Llama-3-8B       | `ibm-research/finqa`                     | Finance Q&A pairs with reasoning + evidence for LLM reasoning evaluation             |
| Isolation Forest | `TommyKwok/binance-top50-main`           | Clean, standardized Binance market data (order book/klines) for anomaly detection    |

### 7.4 Evaluation Metrics & Thresholds

| Model            | Metric                          | Meaning                                                                          | Threshold   |
| ---------------- | ------------------------------- | -------------------------------------------------------------------------------- | ----------- |
| Kronos-Base      | MDA (Mean Directional Accuracy) | % correct up/down direction                                                      | > 60%       |
| Kronos-Base      | Latency                         | Model compute response time                                                      | < 200ms     |
| FinBERT          | Macro F1                        | Balanced classification across 3 classes                                         | F1 > 0.80   |
| FinBERT          | Latency                         | Per-news classification latency                                                  | < 100ms     |
| Llama-3-8B       | Faithfulness                    | Grounded in input, no hallucination (LLM-as-a-Judge, e.g. Gemini 3.1 flash lite) | > 3.5 / 5.0 |
| Llama-3-8B       | Clarity                         | Report readability for non-expert traders (LLM-as-a-Judge)                       | > 4.0 / 5.0 |
| Isolation Forest | F1                              | Overall anomaly-detection accuracy                                               | F1 > 0.70   |
| Isolation Forest | FPR (False Positive Rate)       | False-alarm rate                                                                 | FPR < 5%    |
| Isolation Forest | Latency                         | Detection latency (real-time Risk Guard cutoff)                                  | < 50ms      |

### 7.5 Deployment Nodes (UML deployment view)

- **Client Node (Desktop & Mobile Web):** SPA in browser; configure trades, view AI explanations, receive chart data. HTTPS for REST, WebSocket for real-time price.
- **Web App Server Node (FastAPI Backend Container):** hosts AI Agents + core services. Kronos-Base, FinBERT, Isolation Forest loaded directly into RAM for low-latency signal/risk processing.
- **Database Server Node (PostgreSQL):** user info, trade history, sentiment logs, RiskGuard control params.
- **External LLM API Node (OpenRouter/Groq):** provides Llama-3-8B-Instruct; backend sends analysis JSON over HTTPS to generate Vietnamese explanation reports.
- **Exchange API Node (Binance):** receives order requests and provides real-time market data.

---

## 8. Implementation — Project Structure

Directory layout maps directly to the architecture (Section 5): UI, business logic, and DB schema clearly separated.

```
root/
├── .github/
│   └── workflows/          # CI/CD scripts and automation
├── bruno/                  # API test collection + environment config
├── docs/                   # Project docs and architecture diagrams
├── specs/                  # System specs and requirement docs
└── src/
    ├── apps/               # Backend app: API (View) layer + Controller layer
    │   ├── api/            # FastAPI REST endpoints + WebSocket
    │   ├── core/           # Core config, app-controller logic, constants
    │   ├── dependencies/   # Dependency injection setup for services & AI agents
    │   ├── external/       # Integrations with Market Data APIs and LLMs
    │   ├── middleware/     # Request interceptors, auth, security checks
    │   ├── repositories/   # Data-access layer talking to the database
    │   ├── schemas/        # Pydantic models for data validation
    │   ├── services/       # Business logic, Agent orchestration, Risk, Backtest
    │   └── tests/          # Unit + integration tests for backend
    ├── db/                 # Model layer: DB schema definitions + SQL scripts
    └── web/                # External component: UI layer (Vite.js)
        ├── public/         # Static files served directly
        └── src/            # React app source (UI components + hooks)
```

---

## 9. Glossary

- **OCO (One-Cancels-Other):** paired order — a Limit (take-profit) and a Stop-Limit (stop-loss); filling one cancels the other.
- **OHLCV:** Open, High, Low, Close, Volume — 5-component candle data for an asset over a timeframe.
- **FOMO (Fear Of Missing Out):** anxiety-driven rushed decisions to avoid missing opportunities others are taking.
- **Backtest:** applying a strategy to historical data to see hypothetical P/L; validates AI signals without real money.
- **XAI (Explainable AI):** AI that outputs the reasoning behind its predictions/decisions.
- **SHAP:** feature-importance values used to explain model predictions (stored as JSON in `SIGNAL_EXPLANATIONS`).

---

## 10. Quick Tech Stack Summary (for Claude Code)

| Layer           | Technology                                                          |
| --------------- | ------------------------------------------------------------------- |
| Frontend        | Vite.js + React (SPA), TypeScript-style structure                   |
| Backend         | Python + FastAPI (async), REST + WebSocket                          |
| Orchestration   | LangGraph (Agent Orchestrator)                                      |
| Database        | PostgreSQL                                                          |
| ML (in-process) | Kronos-Base, FinBERT, Isolation Forest (loaded to RAM)              |
| LLM (external)  | Llama-3-8B-Instruct via OpenRouter/Groq; Gemini/OpenAI as providers |
| Security        | OAuth 2.0, JWT, AES-256 (per-user key), 2FA/biometric               |
| Deployment      | Docker containers on cloud; GitHub Actions CI/CD                    |
| API testing     | Bruno                                                               |
| Data sources    | Binance, VN Direct, FireAnt, Vietstock                              |

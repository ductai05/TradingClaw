# Scenarios to Consider Before Design

Below are **10 scenarios**. Each scenario follows a standard structure so it can be used directly in test-driven design for a complete ERD and class diagram.

## SC-01 - XAI Signal Flow - _"Transparent Signal"_

**Purpose:** Remove the fear that "AI is a black box."

**Operational flow:** When the AI suggests that a user should BUY a coin, it does not only show a number. The user clicks "Why?", and the system explains in plain language: _"I recommend buying because news about this asset is highly positive and the price has just broken through an important resistance zone."_

**Actors:** Newbie Trader, Semi-pro Trader
**Trigger:** The system generates a BUY/SELL signal for an asset symbol

**Main Flow:**

1. `LSTM/Transformer` forecasts the price trend -> returns the predicted value with `feature_importance[]`.
2. `XAI Engine` (SHAP/LIME) calculates the contribution weight of each feature, such as RSI, news sentiment, volume, and on-chain data.
3. `TradingClaw-Insight Agent` receives both outputs -> calls the LLM to synthesize a concise explanation.
4. The result is stored in `SignalExplanationTable` (`signal_id`, `explanation_text`, `shap_values`, `timestamp`).
5. The UI displays BUY/SELL markers on the TradingView chart + a "Why?" button that opens a tooltip or SHAP bar chart.
6. The user confirms order placement -> creates an `Order` with `signal_id` as a foreign key.

**Edge Cases to Cover:**

- SHAP returns a result but the LLM times out -> display raw feature importance instead of generated prose.
- Signals conflict (LSTM bullish, sentiment bearish) -> the LLM must present both sides clearly and must not hide the conflict.

**Design Checklist:**

- `SignalExplanation` model has fields: `shap_values (JSON)`, `explanation_text`, `model_version`, `confidence_score`.
- `Order` table has `signal_id FK` -> links the signal to the actual order.
- `ExplanationHistory` allows users to review the rationale for past signals.

---

## SC-02 - News Aggregation & Sentiment - _"Market Noise Filter"_

**Purpose:** Save time spent reading market news.

**Operational flow:** Instead of manually scanning 10 news sites and hundreds of tweets every morning, the AI does the work. It groups duplicate stories, removes spam, and summarizes the key points: _"This morning there are 3 important interest-rate stories. Market sentiment is slightly fearful, so caution is advised."_

**Actors:** Semi-pro Trader (morning routine), Monitor Agent (background)
**Trigger:** Daily 6:00 AM cron job + event-driven trigger when sentiment spikes beyond a threshold

**Main Flow:**

1. `InsightAgent` crawls ~100 articles from Vietstock, Reuters, X (Twitter), and Reddit with timestamps within the last 24 hours.
2. `LLM` performs `deduplication` (groups similar stories and keeps the most credible source) + preliminary `fact_score` (0-1).
3. Assign `sentiment_score` (-1 to +1) and `category` (macro / sector / company-specific) to each article.
4. The top 3-5 most important articles by `relevance_score` are summarized into 1-2 sentences.
5. `NotificationService` pushes the digest to the Dashboard and sends Telegram alerts for highly important news.
6. Event-driven path: if a symbol's `sentiment_score` exceeds +/-0.8 -> trigger SC-04 (Risk Guard) in parallel.

**Edge Cases:**

- False rumor (`fact_score` < 0.3) -> tag as "Unverified" and do not hide it.
- Crawl source is blocked or rate-limited -> fall back to a backup source and log the error.

**Design Checklist:**

- `NewsArticle` model: `source`, `raw_text`, `summary`, `sentiment_score`, `fact_score`, `category`, `published_at`.
- `MarketSentiment` timeseries table: `asset_symbol`, `score`, `timestamp`; required for backtesting, which SC-03 depends on.
- `ExternalAPIConfig` table stores API keys for X/Reddit, combined with the SC-06 vault.

---

## SC-03 - Backtest Engine - _"Strategy Validation"_

**Purpose:** Test an idea before committing real capital.

**Operational flow:** The user has an idea: _"What if I buy only after the AI says BUY and the price drops another 1%?"_ The user enters that idea, and the system runs it against historical data: _"Over the last 3 months, this strategy would have produced a 20% gain with a 60% win rate."_

**Actors:** Semi-pro Trader
**Trigger:** User action; the user selects a strategy and time window

**Main Flow:**

1. User defines the strategy: entry condition (for example, `AI_signal=BUY AND fear_index < 30`) + exit condition (`trailing_stop=2%` or `target_profit=5%`).
2. `BacktestController` retrieves `MarketData` (OHLCV for the chosen timeframe), `MarketSentiment`, and `SignalHistory` from the DB for the selected period.
3. `BacktestEngine` runs the simulation by iterating through each candle, applying entry/exit conditions, and calculating PnL for each simulated trade.
4. Calculate metrics: `win_rate`, `total_return`, `max_drawdown`, `sharpe_ratio`, `avg_holding_time`.
5. Store results in `BacktestResult` -> render cumulative PnL chart + daily/weekly heatmap.
6. User saves the strategy to `SavedStrategy` for reuse or comparison.

**Edge Cases:**

- Historical data has gaps because of exchange downtime -> interpolate or skip, and state this clearly in the report.
- No signal matches the strategy during the chosen period -> return "Insufficient data" instead of an error.

**Design Checklist:**

- `BacktestEngine` must be fully separated from `LiveTradingEngine` and must not share state.
- `MarketData` needs at least 1-minute OHLCV granularity to simulate trailing stops accurately; table `market_data_ohlcv` (migration `005_backtest.sql`, v2).
- `BacktestResult` table: `strategy_id FK`, `metrics (JSON)`, `trade_log (JSON)`, `created_at`.

---

## SC-04 - Risk Guard - _"Risk Shield"_

**Purpose:** Provide an emergency brake when the market becomes unstable.

**Operational flow:** The user configures: _"If I lose more than 5% in one day, stop everything."_ When the market crashes unexpectedly, the system automatically closes open positions and locks order placement for 24 hours so the user can pause and reassess.

**Actors:** RiskGuard Agent (background), Trader
**Trigger:** (a) User manually configures thresholds, or (b) price/sentiment volatility spikes above a threshold

**Main Flow:**

1. User configures settings through the UI: `daily_loss_limit=5%`, `volatility_threshold=10%/1min`, `auto_close=true`, `cooldown=24h`.
2. Configuration is stored in `RiskSettings` per user, per asset, or globally.
3. `RiskGuard Agent` runs in the background, receives tick data through WebSocket, and compares it against thresholds every second.
4. On violation: (a) call `OrderService.cancelAllPending()`, (b) call `OrderService.closeAllPositions()`, (c) set `trading_locked=true` + `lock_until=now+24h` in `UserState`.
5. `NotificationService` sends Telegram + in-app alerts within < 2s, including the specific reason.
6. After cooldown, the user must actively unlock trading; it does not unlock automatically.

**Edge Cases:**

- Close-position order is sent to the exchange but the exchange times out -> retry 3 times; if still failing, escalate the alert to admin.
- User attempts to place a new order while `trading_locked` -> block at the `OrderController` layer and display a clear reason.

**Design Checklist:**

- `RiskSettings` table: `user_id FK`, `daily_loss_pct`, `volatility_pct`, `auto_close_enabled`, `cooldown_hours`; migration `003_riskguard.sql` (v2).
- `UserState` table: `trading_locked (bool)`, `lock_reason`, `lock_until (timestamp)`; migration `003_riskguard.sql` (v2).
- `RiskGuard` class has method `checkThreshold(currentState, settings): ViolationType | null`.
- `OrderController` must check `trading_locked` before processing any order.

---

## SC-05 - Smart Order Engine - _"Intelligent Automation"_

**Purpose:** Automate profit-taking and stop-loss logic flexibly.

**Operational flow:** The user buys an asset and uses a "Trailing Stop" order. As the price rises, the stop-loss level automatically moves upward. If the price reverses by 2% from the peak, the system sells.

**Actors:** Trader (configuration), Engine Bot (execution)
**Trigger:** User places an order with an advanced condition such as Trailing Stop or OCO

**Main Flow - Trailing Stop:**

1. User places a BUY order for ETH + `trailing_distance=2%` -> create `SmartOrder` with status `PENDING`.
2. The BUY order fills -> status changes to `ACTIVE`, and `Engine Bot` starts tracking `peak_price`.
3. Each WebSocket price tick: if `current_price > peak_price` -> update `peak_price`.
4. If `(peak_price - current_price) / peak_price >= 0.02` -> call the exchange API to execute Market Sell.
5. Sell order fills -> status `FILLED`, record `realized_pnl` in `OrderHistory`, and notify the user.

**Main Flow - OCO (One-Cancels-Other):**

- When either order fills -> automatically cancel the remaining order through the exchange API.

**Edge Cases:**

- WebSocket disconnects while tracking -> reconnect within 5s; if reconnect fails, switch to 1s polling and alert the user.
- Large exchange slippage causes Market Sell to execute at a different price than expected -> record `actual_fill_price` vs `expected_price`.

**Design Checklist:**

- `SmartOrder` table, separate from `BasicOrder`: `order_type (TRAILING/OCO)`, `trailing_distance`, `peak_price`, `status`, `linked_order_id (self-FK for OCO)`.
- Engine Bot must be `stateful`; store `peak_price` in the DB, not only in memory, to survive restarts. `SmartOrderEngine.loadActiveOrdersFromDB()` is called when the service starts.
- `AuditLog` records every `peak_price` update for later debugging.

---

## SC-06 - Exchange Onboarding & Security - _"Secure Connection"_

**Purpose:** Protect user assets strictly.

**Operational flow:** The user connects a Binance account to TradingClaw. The system immediately checks: _"Does this key have withdrawal permission?"_ If yes, the system rejects it for safety. The system only accepts "Read" and "Trade" permissions.

**Actors:** New Trader, VaultService
**Trigger:** User pastes an API key from Binance/VNDirect for the first time

**Main Flow:**

1. Frontend receives API Key + Secret -> does not log or store locally; sends them to the Backend over HTTPS.
2. Backend `VaultService` encrypts them with AES-256 using a per-user key, not a shared master key.
3. Store `EncryptedAPIKey` and `EncryptedSecretKey` in `UserExchangeConfig`, and write `AuditLog` (`action: KEY_ADDED`, timestamp, IP).
4. The system automatically calls Binance `GET /account` to verify connectivity -> confirms `has_withdrawal_permission=false` (required).
5. If the key has Withdrawal permission -> reject it and display instructions for creating a restricted key.
6. Successful connection -> trigger SC-08 for the first balance sync.

**Edge Cases:**

- User pastes the wrong key or invalid format -> validate format before sending it to the backend.
- API Key is revoked by the exchange after it has been stored -> agents detect 401 errors, notify the user, and mark `key_status=INVALID`.

**Design Checklist:**

- `UserExchangeConfig`: `encrypted_api_key`, `encrypted_secret`, `exchange_name`, `key_status (VALID/INVALID/PENDING)`, `last_verified_at`.
- `AuditLog` table: `user_id FK`, `action`, `ip_address`, `timestamp`; required for every sensitive action.
- `VaultService` must have method `rotate(userId)` to rotate encryption keys periodically.

---

## SC-07 - Tutor & Behavior Coach - _"Psychological Coaching"_

**Purpose:** Correct harmful trading habits.

**Operational flow:** At the end of the week, AI sends the user a report: _"You often chase price after it has already risen too far (FOMO), and you tend to take profit too early."_ If the user is about to repeat a harmful pattern, the AI shows a warning: _"You are showing signs of revenge trading; take a 30-minute break."_

**Actors:** Tutor Agent (background + on-demand), Trader
**Trigger:** (a) After each trading session (EOD), or (b) in real time when a risky pattern is detected

**Main Flow - Periodic Analysis:**

1. `TutorAgent` queries `OrderHistory` + `TradeJournal` (user emotional notes) for the last 7 days.
2. LLM identifies patterns: `FOMO` (buying when RSI > 70), `Revenge Trading` (increasing size after a loss), `Overtrading` (> N trades/hour).
3. Generate a "This week's psychological weaknesses" report with concrete examples from real orders, and store it in `TutorReport`.
4. User views the report in the "Tutor" tab and can provide feedback -> Tutor Agent learns for better personalization.

**Main Flow - Real-time Intervention:**

1. Detection: 3 consecutive losing trades within 30 minutes -> `UserPsychologyLog` writes event `REVENGE_RISK`.
2. When the user prepares a 4th order -> `OrderController` checks `psychology_flags` -> shows warning popup "Stop for 30 minutes."
3. User may override the warning and accept responsibility -> log `OVERRIDE_WARNING`.

**Edge Cases:**

- User does not use `TradeJournal` and has no emotional notes -> Tutor only analyzes behavior from order patterns and still operates.
- Pattern analysis has a false positive, such as a legitimate scalper being flagged for Overtrading -> allow the user to customize thresholds.

**Design Checklist:**

- `TradeJournal` table: `order_id FK`, `emotion_note`, `market_condition_note`, `created_at`; migration `004_tutor.sql` (v2).
- `UserPsychologyLog` table: `user_id FK`, `event_type (FOMO/REVENGE/OVERTRADING)`, `timestamp`, `order_ids (array)`; migration `004_tutor.sql` (v2).
- `TutorAgent.analyzeBehavior(userId, period): TutorReport`.
- `OrderController` checks `PsychologyService.getActiveFlags(userId)` before confirming an order.

---

## SC-08 - Portfolio Sync & Rebalance Advisory - _"Portfolio Synchronization"_

**Purpose:** Centralize asset management.

**Operational flow:** The user holds funds across multiple exchanges. TradingClaw consolidates them into one screen so the user can see total capital and profit/loss percentage across the full portfolio.

**Actors:** Market Data Connector (background), Tutor Agent
**Trigger:** (a) Cron job every 15 minutes, or (b) user requests manual sync

**Main Flow:**

1. `ExchangeConnector` calls `GET /account/balance` for each connected exchange.
2. Compare with the previous `PortfolioSnapshot` -> detect delta events such as deposits, withdrawals, or orders placed outside the app.
3. Update `Balance` (actual exchange balance, table `balances`) and `AvailableBalance` (`available = total - locked`).
4. `TutorAgent` recalculates capital allocation based on `OrderHistory` and `PortfolioSnapshot` -> if allocation drift exceeds 10%, produce rebalance advice (v1 uses only order data and does not require `TradeJournal`).
5. Update Dashboard: portfolio pie chart and total P&L by day/week/month.

**Edge Cases:**

- User places an order outside the app -> detect `ExternalOrder`, set `source=EXTERNAL`, and do not intervene.
- Exchange temporarily returns incorrect balances during maintenance -> keep the previous snapshot and display a "Data may be stale" badge.

**Design Checklist:**

- `balances` table: clearly distinguishes `total`, `available`, `locked`; unique key `(user_id, exchange, asset_symbol)`.
- `portfolio_balances` table (v1 legacy): append-only history using `free/locked`, which differs from `available/locked` in `balances`.
- `PortfolioSnapshot` table stores timestamped history for P&L charts and audit.
- `ExchangeConnector` must be idempotent; repeated calls must not create duplicate records.

---

## SC-09 - Agent Fault Tolerance & Fallback - _"Self-Recovery"_

**Purpose:** Ensure the system can run continuously.

**Operational flow:** If the primary AI service (Groq) fails, the system immediately switches to backup providers in order. Users still receive information without interruption.

**Actors:** Agent Orchestrator (LangGraph), Admin
**Trigger:** Any external API call fails because of timeout, 5xx, or quota exceeded

**Main Flow - LLM Failure:**

1. `AgentOrchestrator` detects a Groq timeout (> 3s) or 429/500 response.
2. Try fallback providers in priority order: `Groq -> OpenRouter -> Gemini -> OpenAI`, then finally `RuleBased` (deterministic templates with no external call).
3. Each fallback writes to `SystemLog`: `provider_attempted`, `error_code`, `fallback_to`, `timestamp`.
4. If all LLM providers fail -> LLM-dependent features are disabled, the UI shows "AI maintenance in progress", technical non-LLM features keep working, and the response includes header `X-TradingClaw-LLM-Degraded: true`.

**Main Flow - LSTM Model Failure:**

1. LSTM service returns an error -> fall back to Simple Moving Average (rule-based) so technical signals remain available.
2. The fallback signal is clearly labeled: "AI forecast unavailable - using SMA."

**Main Flow - Exchange API Failure:**

1. Binance API times out during order execution -> retry 3 times with exponential backoff.
2. If still failing while an open position exists -> escalate an urgent alert to the user and admin.

**Edge Cases:**

- Entire LLM chain fails while `SmartOrderEngine` is tracking an order -> Smart Order engine continues operating independently because it does not depend on LLM.
- Chain wall-clock cap is 6s. If the remaining budget is too small to call the next provider, jump directly to `RuleBasedProvider`.

**Design Checklist:**

- `ProviderManager` class with `Strategy Pattern`: `interface IPredictor { predict(): Signal }` -> `LSTMPredictor`, `SMAPredictor` both implement it.
- `interface ILLMProvider { complete(): string }` -> `GroqProvider`, `OpenRouterProvider`, `GeminiProvider`, `OpenAIProvider`, `RuleBasedProvider`.
- `SystemLog` table: `service`, `error_type`, `fallback_chain (array)`, `resolved_by`, `timestamp`.
- Admin Dashboard displays `uptime %` and `fallback_rate %` for each provider.

---

## SC-10 - API Cost & Token Governance - _"Cost Governance"_

**Purpose:** Keep the system stable and cost-efficient for administrators.

**Operational flow:** The system tracks how much AI functionality costs. If many users are active at the same time and costs rise, the system automatically uses cheaper AI models or reuses previously computed results to reduce cost.

**Actors:** Admin, Agent Orchestrator, each AI Agent
**Trigger:** Every time any Agent calls an LLM API

**Main Flow:**

1. Each LLM call -> `AgentOrchestrator` intercepts the response -> writes `ApiUsageLog`: `agent_name`, `model_name`, `input_tokens`, `output_tokens`, `estimated_cost_usd`, `user_id`, `timestamp`.
2. `QuotaService` checks usage by user, if tier pricing exists, and across the entire system.
3. If usage exceeds `monthly_budget_usd` -> automatically switch to a cheaper model or increase cache hits by avoiding repeated calls for similar queries.
4. Admin UI: cost chart by day/agent/model and table of users consuming the most tokens.
5. Admin can set `hard_limit` (cut off) or `soft_limit` (warning) for each agent.

**Edge Cases:**

- The same news query is triggered by many users at the same time -> `SemanticCache` returns the stored result and does not call the LLM again; `AgentOrchestrator` checks cache before calling any provider.
- Model provider changes its pricing -> `cost_per_token` must be dynamic configuration, not hardcoded.

**Design Checklist:**

- `ApiUsageLog` table: `agent_name`, `model_name`, `input_tokens`, `output_tokens`, `cost_usd`, `user_id FK`, `timestamp`.
- `QuotaConfig` table: `agent_name`, `monthly_budget_usd`, `soft_limit_pct`, `hard_limit_pct`.
- `SemanticCache` table: `query_hash`, `response_text`, `model_name`, `created_at`, `ttl_seconds`; lookup is owned by `AgentOrchestrator`, not `QuotaService`.
- `AdminController.getUsageReport(period, groupBy)` returns aggregated data for the dashboard.

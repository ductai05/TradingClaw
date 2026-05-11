# Các scenarios cần xem xét trước khi thiết kế

Dưới đây là **10 scenarios**. Mỗi scenario được tổ chức theo cấu trúc chuẩn để dùng trực tiếp trong test-driven design nhằm thiết kế ERD và class diagram sao cho đầy đủ.

## SC-01 · XAI Signal Flow — _"Tín hiệu minh bạch"_

**Ý nghĩa:** Xóa bỏ nỗi sợ "AI là hộp đen".

**Luồng hoạt động:** Khi AI gợi ý bạn nên MUA một đồng coin, nó không chỉ đưa ra con số. Bạn nhấn vào nút "Tại sao?", hệ thống sẽ giải thích bằng tiếng Việt: _"Tôi khuyên mua vì tin tức về đồng này đang rất tích cực kết hợp với việc giá vừa vượt qua vùng kháng cự quan trọng"_.

**Actors:** Newbie Trader, Semi-pro Trader
**Trigger:** Hệ thống sinh tín hiệu MUA/BÁN cho một mã tài sản

**Main Flow:**

1. `LSTM/Transformer` dự báo xu hướng giá → trả về giá trị dự đoán kèm `feature_importance[]`
2. `XAI Engine` (SHAP/LIME) tính trọng số đóng góp của từng feature (RSI, news sentiment, volume, on-chain data)
3. `TradingClaw-Insight Agent` nhận cả hai output → gọi LLM để tổng hợp thành văn bản tiếng Việt ngắn gọn
4. Kết quả được lưu vào `SignalExplanationTable` (signal_id, explanation_text, shap_values, timestamp)
5. UI hiển thị: chú thích điểm MUA/BÁN trên biểu đồ TradingView + nút "Tại sao?" mở tooltip/SHAP bar chart
6. Người dùng xác nhận đặt lệnh → tạo `Order` với `signal_id` là foreign key

**Edge Cases cần cover:**

- SHAP trả về kết quả nhưng LLM timeout → hiển thị raw feature importance thay vì văn bản
- Tín hiệu mâu thuẫn (LSTM bullish, sentiment bearish) → LLM cần trình bày cả hai chiều, không che giấu

**Design Checklist:**

- `SignalExplanation` model có các field: `shap_values (JSON)`, `explanation_text`, `model_version`, `confidence_score`
- `Order` table có `signal_id FK` → liên kết tín hiệu với lệnh thực tế
- `ExplanationHistory` cho phép user xem lại lý do của các tín hiệu cũ

---

## SC-02 · News Aggregation & Sentiment — _"Lọc nhiễu thị trường"_

**Ý nghĩa:** Tiết kiệm thời gian đọc tin tức.

**Luồng hoạt động:** Thay vì bạn phải lướt 10 tờ báo và hàng trăm tweet mỗi sáng, AI sẽ làm việc đó. Nó gom các tin giống nhau lại, loại bỏ tin rác, và tóm tắt cho bạn: _"Sáng nay có 3 tin quan trọng về lãi suất, thị trường đang có tâm lý hơi sợ hãi, bạn nên cẩn thận"_.

**Actors:** Semi-pro Trader (buổi sáng), Monitor Agent (background)
**Trigger:** Cron job 6:00 AM hàng ngày + event-driven khi sentiment đột biến vượt ngưỡng

**Main Flow:**

1. `InsightAgent` crawl ~100 bài từ Vietstock, Reuters, X (Twitter), Reddit với timestamp trong 24h
2. `LLM` thực hiện `deduplication` (nhóm tin giống nhau, giữ nguồn uy tín nhất) + `fact_score` (0–1) sơ bộ
3. Gán `sentiment_score` (-1 đến +1) và `category` (macro / sector / company-specific) cho mỗi bài
4. Top 3–5 bài quan trọng nhất (theo `relevance_score`) được `summarize` thành 1–2 câu
5. `NotificationService` đẩy bản tóm tắt lên Dashboard + gửi Telegram nếu có tin cực kỳ quan trọng
6. Event-driven path: nếu `sentiment_score` của một mã vượt ngưỡng ±0.8 → kích hoạt SC-04 (Risk Guard) song song

**Edge Cases:**

- Tin đồn thất thiệt (`fact_score` < 0.3) → gắn nhãn "⚠ Chưa kiểm chứng", không ẩn đi
- Nguồn crawl bị block (rate limit) → fallback sang nguồn dự phòng, log lỗi

**Design Checklist:**

- `NewsArticle` model: `source`, `raw_text`, `summary`, `sentiment_score`, `fact_score`, `category`, `published_at`
- `MarketSentiment` timeseries table: `asset_symbol`, `score`, `timestamp` — cần để backtest (SC-03 phụ thuộc)
- `ExternalAPIConfig` table lưu API keys của X/Reddit (kết hợp với SC-06 vault)

---

## SC-03 · Backtest Engine — _"Kiểm chứng chiến thuật"_

**Ý nghĩa:** Kiểm tra ý tưởng trước khi xuống tiền thật.

**Luồng hoạt động:** Bạn có một ý tưởng: _"Nếu mỗi khi AI báo mua mà tôi đợi giá giảm thêm 1% mới mua thì sao?"_. Bạn nhập ý tưởng này vào, hệ thống sẽ chạy ngược lại dữ liệu quá khứ để trả lời: _"Nếu làm vậy trong 3 tháng qua, bạn sẽ lãi 20% và tỉ lệ thắng là 60%"_.

**Actors:** Semi-pro Trader
**Trigger:** User chủ động, chọn chiến thuật + khung thời gian

**Main Flow:**

1. User định nghĩa chiến thuật: điều kiện entry (VD: `AI_signal=BUY AND fear_index < 30`) + exit (`trailing_stop=2%` hoặc `target_profit=5%`)
2. `BacktestController` lấy `MarketData` (OHLCV theo khung giờ) + `MarketSentiment` + `SignalHistory` từ DB cho khoảng thời gian chọn
3. `BacktestEngine` chạy mô phỏng: duyệt từng nến, áp điều kiện entry/exit, tính PnL từng lệnh mô phỏng
4. Tính các metrics: `win_rate`, `total_return`, `max_drawdown`, `sharpe_ratio`, `avg_holding_time`
5. Kết quả lưu vào `BacktestResult` → render biểu đồ PnL tích lũy + heatmap theo ngày/tuần
6. User lưu chiến thuật vào `SavedStrategy` để tái sử dụng hoặc so sánh

**Edge Cases:**

- Dữ liệu lịch sử thiếu khoảng (exchange downtime) → interpolate hoặc skip, ghi rõ trong report
- Chiến thuật chưa từng có tín hiệu nào khớp trong khoảng thời gian → trả về "Không đủ dữ liệu" thay vì lỗi

**Design Checklist:**

- `BacktestEngine` phải tách biệt hoàn toàn khỏi `LiveTradingEngine` (không share state)
- `MarketData` cần granularity tối thiểu 1-minute OHLCV để mô phỏng trailing stop chính xác
- `BacktestResult` table: `strategy_id FK`, `metrics (JSON)`, `trade_log (JSON)`, `created_at`

---

## SC-04 · Risk Guard — _"Hộ vệ rủi ro"_

**Ý nghĩa:** "Phanh khẩn cấp" khi thị trường điên loạn.

**Luồng hoạt động:** Bạn cài đặt: _"Nếu tôi lỗ quá 5% một ngày, hãy dừng mọi thứ"_. Khi thị trường sập bất ngờ, hệ thống tự động đóng các lệnh đang mở và khóa quyền đặt lệnh của bạn trong 24h để bạn bình tĩnh lại.

**Actors:** RiskGuard Agent (background), Trader
**Trigger:** (a) User cấu hình ngưỡng thủ công, hoặc (b) Biến động giá/sentiment đột biến vượt ngưỡng

**Main Flow:**

1. User thiết lập qua UI: `daily_loss_limit=5%`, `volatility_threshold=10%/1min`, `auto_close=true`, `cooldown=24h`
2. Cấu hình lưu vào `RiskSettings` (per-user, per-asset hoặc global)
3. `RiskGuard Agent` chạy background, nhận tick dữ liệu qua WebSocket → so sánh với ngưỡng mỗi giây
4. Khi vi phạm: (a) gọi `OrderService.cancelAllPending()`, (b) gọi `OrderService.closeAllPositions()`, (c) set `trading_locked=true` + `lock_until=now+24h` trong `UserState`
5. `NotificationService` gửi Telegram + in-app alert trong < 2s với lý do cụ thể
6. Sau cooldown, user phải chủ động unlock (không tự mở lại)

**Edge Cases:**

- Lệnh đóng vị thế gửi lên sàn nhưng sàn timeout → retry 3 lần, nếu vẫn fail → escalate alert lên admin
- User cố tình đặt lệnh mới trong thời gian `trading_locked` → block ở tầng `OrderController` + hiển thị thông báo rõ lý do

**Design Checklist:**

- `RiskSettings` table: `user_id FK`, `daily_loss_pct`, `volatility_pct`, `auto_close_enabled`, `cooldown_hours`
- `UserState` table hoặc field: `trading_locked (bool)`, `lock_reason`, `lock_until (timestamp)`
- `RiskGuard` class có method `checkThreshold(currentState, settings): ViolationType | null`
- `OrderController` phải check `trading_locked` trước khi xử lý bất kỳ lệnh nào

---

## SC-05 · Smart Order Engine — _"Tự động hóa thông minh"_

**Ý nghĩa:** Tự động hóa việc chốt lời/cắt lỗ một cách linh hoạt.

**Luồng hoạt động:** Bạn mua một tài sản và dùng lệnh "Đuổi theo giá" (Trailing Stop). Khi giá tăng, mức cắt lỗ tự động dời lên cao dần theo. Nếu giá quay đầu giảm 2% từ đỉnh, hệ thống mới bán.

**Actors:** Trader (cấu hình), Engine Bot (thực thi)
**Trigger:** User đặt lệnh có gắn điều kiện nâng cao (Trailing Stop, OCO)

**Main Flow — Trailing Stop:**

1. User đặt lệnh MUA ETH + `trailing_distance=2%` → tạo `SmartOrder` (status: `PENDING`)
2. Lệnh MUA khớp → status chuyển `ACTIVE`, `Engine Bot` bắt đầu track `peak_price`
3. Mỗi tick giá đến qua WebSocket: nếu `current_price > peak_price` → cập nhật `peak_price`
4. Nếu `(peak_price - current_price) / peak_price >= 0.02` → gọi API sàn để thực thi Market Sell
5. Lệnh bán khớp → status `FILLED`, ghi `realized_pnl` vào `OrderHistory`, notify user

**Main Flow — OCO (One-Cancels-Other):**

- Khi một trong hai lệnh khớp → tự động hủy lệnh còn lại qua API sàn

**Edge Cases:**

- WebSocket mất kết nối giữa chừng khi đang track → reconnect trong 5s, nếu fail → chuyển sang polling 1s + alert user
- Giá sàn slippage lớn (Market Sell thực thi ở giá khác dự kiến) → ghi nhận `actual_fill_price` vs `expected_price`

**Design Checklist:**

- `SmartOrder` table (tách khỏi `BasicOrder`): `order_type (TRAILING/OCO)`, `trailing_distance`, `peak_price`, `status`, `linked_order_id (self-FK cho OCO)`
- Engine Bot phải `stateful` — lưu `peak_price` vào DB, không chỉ giữ in-memory (phòng restart)
- `AuditLog` ghi mỗi lần `peak_price` update (để debug sau này)

---

## SC-06 · Exchange Onboarding & Security — _"Kết nối an toàn"_

**Ý nghĩa:** Bảo mật tài sản tuyệt đối.

**Luồng hoạt động:** Bạn kết nối tài khoản Binance vào TradingClaw. Hệ thống sẽ kiểm tra ngay lập tức: _"Key này có quyền rút tiền không?"_. Nếu có, hệ thống từ chối nhận vì lý do an toàn. Hệ thống chỉ nhận quyền "Đọc" và "Giao dịch".

**Actors:** Trader mới, VaultService
**Trigger:** User lần đầu dán API Key từ Binance/VNDirect

**Main Flow:**

1. Frontend nhận API Key + Secret → không log, không lưu local, gửi qua HTTPS lên Backend
2. Backend `VaultService` mã hóa bằng AES-256 với key riêng của từng user (không dùng master key chung)
3. Lưu `EncryptedAPIKey` và `EncryptedSecretKey` vào `UserExchangeConfig`, ghi `AuditLog` (action: `KEY_ADDED`, timestamp, IP)
4. Hệ thống tự động gọi `GET /account` của Binance để kiểm tra kết nối → xác nhận `has_withdrawal_permission=false` (bắt buộc)
5. Nếu key có quyền Withdrawal → từ chối, hiển thị hướng dẫn tạo key restricted
6. Kết nối thành công → trigger SC-08 (đồng bộ số dư lần đầu)

**Edge Cases:**

- User paste nhầm key (sai format) → validate format trước khi gửi lên backend
- API Key bị thu hồi từ phía sàn sau khi đã lưu → các Agent phát hiện lỗi 401 → notify user + đánh dấu `key_status=INVALID`

**Design Checklist:**

- `UserExchangeConfig`: `encrypted_api_key`, `encrypted_secret`, `exchange_name`, `key_status (VALID/INVALID/PENDING)`, `last_verified_at`
- `AuditLog` table: `user_id FK`, `action`, `ip_address`, `timestamp` — bắt buộc cho mọi thao tác nhạy cảm
- `VaultService` phải có method `rotate(userId)` để đổi encryption key định kỳ

---

## SC-07 · Tutor & Behavior Coach — _"Huấn luyện tâm lý"_

**Ý nghĩa:** Sửa chữa các thói quen giao dịch xấu.

**Luồng hoạt động:** Cuối tuần, AI gửi cho bạn một báo cáo: _"Bạn thường có xu hướng mua đuổi khi giá đã tăng quá cao (FOMO) và hay nôn nóng chốt lời sớm"_. Thậm chí, khi bạn định đặt một lệnh sai lầm cũ, AI sẽ hiện cảnh báo: _"Bạn đang có dấu hiệu cay cú ăn thua, hãy nghỉ ngơi 30 phút"_.

**Actors:** Tutor Agent (background + on-demand), Trader
**Trigger:** (a) Sau mỗi phiên giao dịch (EOD), hoặc (b) Real-time khi phát hiện pattern nguy hiểm

**Main Flow — Phân tích định kỳ:**

1. `TutorAgent` query `OrderHistory` + `TradeJournal` (ghi chú cảm xúc của user) trong 7 ngày gần nhất
2. LLM phân tích tìm pattern: `FOMO` (mua khi RSI > 70), `Revenge Trading` (tăng size sau lệnh thua), `Overtrading` (> N lệnh/giờ)
3. Sinh báo cáo "Điểm yếu tâm lý tuần này" với ví dụ cụ thể từ lệnh thực tế, lưu vào `TutorReport`
4. User xem báo cáo trong tab "Tutor", có thể phản hồi → Tutor Agent học để cá nhân hóa hơn

**Main Flow — Real-time intervention:**

1. Phát hiện: 3 lệnh thua liên tiếp trong 30 phút → `UserPsychologyLog` ghi event `REVENGE_RISK`
2. Khi user chuẩn bị đặt lệnh thứ 4 → `OrderController` check `psychology_flags` → hiện popup cảnh báo "Dừng lại 30 phút"
3. User có thể override (chịu trách nhiệm) → ghi log `OVERRIDE_WARNING`

**Edge Cases:**

- User không dùng `TradeJournal` (không ghi cảm xúc) → Tutor chỉ phân tích behavior từ order pattern, vẫn hoạt động
- Pattern analysis bị false-positive (scalper hợp lệ bị gắn cờ Overtrading) → cho phép user tùy chỉnh ngưỡng

**Design Checklist:**

- `TradeJournal` table: `order_id FK`, `emotion_note`, `market_condition_note`, `created_at`
- `UserPsychologyLog` table: `user_id FK`, `event_type (FOMO/REVENGE/OVERTRADING)`, `timestamp`, `order_ids (array)`
- `TutorAgent.analyzeBehavior(userId, period): TutorReport`
- `OrderController` check `PsychologyService.getActiveFlags(userId)` trước khi confirm lệnh

---

## SC-08 · Portfolio Sync & Rebalance Advisory — _"Đồng bộ danh mục"_

**Ý nghĩa:** Quản lý tài sản tập trung.

**Luồng hoạt động:** Bạn có tiền ở nhiều sàn khác nhau. TradingClaw gom tất cả lại một màn hình duy nhất để bạn biết mình đang có tổng cộng bao nhiêu tiền, lời hay lỗ bao nhiêu phần trăm trên tổng vốn.

**Actors:** Market Data Connector (background), Tutor Agent
**Trigger:** (a) Cron job mỗi 15 phút, hoặc (b) User yêu cầu sync thủ công

**Main Flow:**

1. `ExchangeConnector` gọi `GET /account/balance` của từng sàn đã kết nối
2. So sánh với `PortfolioSnapshot` lần trước → phát hiện delta (nạp thêm, rút, lệnh ngoài app)
3. Cập nhật `Balance` (số dư thực trên sàn) và `AvailableBalance` (số dư app được phép dùng = Balance - locked_by_smart_orders)
4. `TutorAgent` tự động tính lại tỷ lệ phân bổ vốn theo chiến thuật đã lưu → nếu lệch > 10%, đưa ra lời khuyên rebalance
5. Cập nhật Dashboard: biểu đồ pie portfolio, P&L tổng theo ngày/tuần/tháng

**Edge Cases:**

- User có lệnh đặt bên ngoài app → `ExternalOrder` được detect, gắn flag `source=EXTERNAL`, không can thiệp
- Sàn trả về số dư tạm thời sai (maintenance) → giữ snapshot cũ + hiển thị badge "Dữ liệu có thể lỗi thời"

**Design Checklist:**

- Phân biệt rõ `Balance` vs `AvailableBalance` vs `LockedBalance` trong schema
- `PortfolioSnapshot` table lưu lịch sử theo timestamp → phục vụ chart P&L và audit
- `ExchangeConnector` phải idempotent (gọi nhiều lần không tạo duplicate record)

---

## SC-09 · Agent Fault Tolerance & Fallback — _"Tự phục hồi"_

**Ý nghĩa:** Đảm bảo hệ thống luôn chạy 24/7.

**Luồng hoạt động:** Nếu "bộ não" AI chính (ví dụ OpenAI) bị lỗi, hệ thống lập tức chuyển sang dùng "bộ não" dự phòng (như Google Gemini hoặc các quy tắc toán học cơ bản) để tính toán. Người dùng vẫn nhận được thông tin mà không bị gián đoạn.

**Actors:** Agent Orchestrator (LangGraph), Admin
**Trigger:** Bất kỳ external API call nào thất bại (timeout, 5xx, quota exceeded)

**Main Flow — LLM fail:**

1. `AgentOrchestrator` phát hiện OpenAI timeout (> 10s) hoặc 429/500 response
2. Thử fallback theo thứ tự ưu tiên: `OpenAI → Gemini → OpenRouter (Llama-3)` → cuối cùng là `Rule-based fallback`
3. Mỗi lần fallback ghi vào `SystemLog`: `provider_attempted`, `error_code`, `fallback_to`, `timestamp`
4. Nếu toàn bộ LLM providers đều fail → các tính năng cần LLM disable, hiển thị "AI đang bảo trì", các tính năng kỹ thuật thuần túy vẫn hoạt động

**Main Flow — LSTM model fail:**

1. LSTM service trả về lỗi → fallback sang Simple Moving Average (rule-based) để vẫn có tín hiệu kỹ thuật
2. Tín hiệu từ fallback được gắn nhãn rõ: "Dự báo AI không khả dụng — đang dùng SMA"

**Main Flow — Exchange API fail:**

1. Binance API timeout khi đang thực thi lệnh → retry 3 lần với exponential backoff
2. Nếu vẫn fail + đang có vị thế mở → escalate alert khẩn cấp tới user và admin

**Design Checklist:**

- `ProviderManager` class với `Strategy Pattern`: `interface Predictor { predict(): Signal }` → `LSTMPredictor`, `SMAPredictor` đều implement
- `interface LLMProvider { complete(): string }` → `OpenAIProvider`, `GeminiProvider`, `OpenRouterProvider`
- `SystemLog` table: `service`, `error_type`, `fallback_chain (array)`, `resolved_by`, `timestamp`
- Admin Dashboard hiển thị `uptime %` và `fallback_rate %` theo từng provider

---

## SC-10 · API Cost & Token Governance — _"Quản trị chi phí"_

**Ý nghĩa:** Duy trì hệ thống hoạt động ổn định và hiệu quả (Dành cho Admin).

**Luồng hoạt động:** Hệ thống theo dõi xem các tính năng AI đang tiêu tốn bao nhiêu chi phí. Nếu có quá nhiều người dùng cùng lúc gây tốn kém, hệ thống sẽ tự động dùng các mô hình AI tiết kiệm hơn hoặc dùng lại các kết quả đã tính toán trước đó để giảm chi phí.

**Actors:** Admin, Agent Orchestrator, từng AI Agent
**Trigger:** Mỗi lần bất kỳ Agent gọi LLM API

**Main Flow:**

1. Mỗi LLM call → `AgentOrchestrator` intercept response → ghi `ApiUsageLog`: `agent_name`, `model_name`, `input_tokens`, `output_tokens`, `estimated_cost_usd`, `user_id`, `timestamp`
2. `QuotaService` kiểm tra mức dùng theo user (nếu có tier pricing) và theo toàn hệ thống
3. Nếu vượt `monthly_budget_usd` → tự động switch sang model rẻ hơn hoặc tăng cache hit (tránh gọi lại query giống nhau)
4. Admin UI: biểu đồ chi phí theo ngày/agent/model, bảng top users tiêu tốn token nhất
5. Admin có thể set `hard_limit` (cut off) hoặc `soft_limit` (cảnh báo) cho từng agent

**Edge Cases:**

- Cùng một news query được nhiều user trigger cùng lúc → `SemanticCache` trả về kết quả đã lưu, không gọi LLM lại
- Model provider đổi bảng giá → `cost_per_token` phải là config động, không hardcode

**Design Checklist:**

- `ApiUsageLog` table: `agent_name`, `model_name`, `input_tokens`, `output_tokens`, `cost_usd`, `user_id FK`, `timestamp`
- `QuotaConfig` table: `agent_name`, `monthly_budget_usd`, `soft_limit_pct`, `hard_limit_pct`
- `SemanticCache` table: `query_hash`, `response_text`, `model_name`, `created_at`, `ttl`
- `AdminController.getUsageReport(period, groupBy)` trả về aggregated data cho dashboard

# Documentation chi tiết: Class Diagram (Kiến trúc Hệ thống & AI Agents)

## 1. Tổng quan

Sơ đồ lớp trình bày toàn bộ kiến trúc backend của **TradingClaw**, bao gồm các AI Agents, dịch vụ lõi, các tầng điều khiển (API Controllers) và hạ tầng hỗ trợ. Thiết kế tuân thủ kiến trúc sạch (Clean Architecture) với sự tách biệt rõ ràng giữa **Interface (Abstraction)** và **Implementation**. Mục tiêu:

- Tự động hóa các quy trình phân tích, ra tín hiệu, quản lý rủi ro, huấn luyện tâm lý và đồng bộ danh mục (SC‑01 → SC‑10).
- Dễ dàng thêm mới nhà cung cấp mô hình (LLM, Predictor), sàn giao dịch (Exchange Connectors), kênh thông báo mà không sửa code hiện có.
- Các thành phần tuân thủ nguyên tắc **SOLID**, đặc biệt là Dependency Inversion (phụ thuộc vào interface) và Single Responsibility.

## 2. Các package chính và Interface trừu tượng

Kiến trúc được tổ chức theo các nhóm interface cốt lõi đặt tại lớp trừu tượng cao nhất.

| Interface              | Mục đích                                                                           | Triển khai (Concrete)                                                                 |
| ---------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `IPredictor`           | Hợp đồng dự báo giá/chỉ báo và cung cấp feature importance                         | `LSTMPredictor`, `SMAPredictor` (dùng cho SC‑01, SC‑09)                               |
| `ILLMProvider`         | Hợp đồng gọi hoàn tất văn bản từ mô hình ngôn ngữ lớn                              | `OpenAIProvider`, `GeminiProvider`, `OpenRouterProvider` (SC‑01, SC‑02, SC‑07, SC‑09) |
| `IExchangeConnector`   | Hợp đồng tương tác với sàn giao dịch (balance, đặt lệnh, hủy lệnh, kiểm tra quyền) | `BinanceConnector`, `VNDirectConnector` (SC‑05, SC‑06, SC‑08)                         |
| `INotificationService` | Hợp đồng gửi cảnh báo (Telegram, Email, In-app)                                    | `NotificationService` (SC‑02, SC‑04, SC‑05)                                           |
| `IVaultService`        | Hợp đồng mã hóa/giải mã dữ liệu nhạy cảm (API key)                                 | `AesVaultService` (SC‑06)                                                             |
| `IDataProvider`        | Hợp đồng truy xuất dữ liệu thị trường (OHLCV, sentiment, tin tức)                  | `MarketDataProvider` (SC‑01, SC‑02, SC‑03, SC‑04)                                     |

Việc sử dụng interface cho phép tuân thủ **Open/Closed Principle**: khi cần thêm sàn mới, chỉ cần tạo class implement `IExchangeConnector`; khi cần mô hình dự báo mới (Transformer, XGBoost), chỉ cần implement `IPredictor`.

## 3. Các Agent AI cốt lõi và vai trò

Mỗi Agent đều tuân theo **Single Responsibility**, chỉ tập trung vào một nhóm chức năng.

- **InsightAgent (SC‑01, SC‑02)**: Sử dụng `IPredictor` và `ILLMProvider` để sinh tín hiệu và giải thích XAI. Phụ thuộc vào `IDataProvider` để lấy dữ liệu thị trường và tin tức. Kết quả được lưu trữ trong `SignalExplanation` model.
- **MonitorAgent (SC‑02, SC‑04)**: Lắng nghe dữ liệu sentiment và biến động qua `IDataProvider`. Khi phát hiện sự kiện bất thường, nó gọi `INotificationService` để đẩy cảnh báo tức thời.
- **TutorAgent (SC‑07)**: Phụ thuộc vào `ILLMProvider` cùng repository lịch sử lệnh và nhật ký giao dịch. Cung cấp phương thức `analyzeBehavior()` và `detectRealtimePattern()` để sinh `TutorReport` và `PsychologyFlag`.
- **RiskGuardAgent (SC‑04)**: Đánh giá trạng thái danh mục so với `RiskSettings` thông qua hàm `evaluate()`. Khi phát hiện vi phạm, gọi `IOrderService` để đóng vị thế và cập nhật `UserState` (lock trading).
- **BacktestAgent (SC‑03)**: Độc lập hoàn toàn với `LiveTradingEngine`, chỉ sử dụng `IDataProvider` để lấy dữ liệu lịch sử và `StrategyRepository` để lưu kết quả.
- **ExchangeOnboardingService (SC‑06)**: Phối hợp `IVaultService` để mã hóa API keys, `IExchangeConnector` để kiểm tra quyền rút tiền, và `AuditLogService` để ghi nhận hành động nhạy cảm.

## 4. Các Dịch vụ lõi và Hạ tầng (Core Services & Infrastructure)

- **OrderService (hợp đồng `IOrderService`)**: Đóng vai trò trung tâm xử lý lệnh. Nó tích hợp `SmartOrderEngine` (theo dõi trailing stop/OCO), kiểm tra trạng thái `UserState` (trading_locked) và `PsychologyService` (cảnh báo tâm lý) trước khi gửi lệnh qua `IExchangeConnector` – đáp ứng SC‑05 và SC‑04.
- **SmartOrderEngine**: Lưu trữ `peak_price` vào DB (không chỉ in-memory) để chịu được restart. Lắng nghe WebSocket giá, thực thi điều kiện trailing stop/OCO.
- **PsychologyService**: Phối hợp với `TutorAgent` để trả về các cờ tâm lý đang hoạt động (`PsychologyFlag`) mà `OrderController` sẽ kiểm tra trước khi cho phép đặt lệnh (SC‑07).
- **AgentOrchestrator + FallbackManager**: Điều phối chuỗi fallback cho Predictor và LLM theo Strategy Pattern. Khi `LSTMPredictor` lỗi, sẽ tự động chuyển sang `SMAPredictor`. Tương tự với LLM Provider (OpenAI → Gemini → OpenRouter → Rule‑based). Mỗi lần fallback được ghi vào `SystemLog` (SC‑09).
- **QuotaService + SemanticCache**: Ghi nhận mỗi lần gọi LLM vào `ApiUsageLog`, kiểm tra ngân sách `QuotaConfig`, và tra cứu cache ngữ nghĩa để giảm chi phí (SC‑10).
- **VaultService (AesVaultService)**: Mã hóa API key/secret với khóa riêng cho từng user, hỗ trợ `rotateKey()` định kỳ – đáp ứng SC‑06.
- **PortfolioSyncService**: Định kỳ gọi `IExchangeConnector` để đồng bộ số dư, tạo `PortfolioSnapshot` và tính toán chênh lệch (SC‑08).

## 5. Tầng Điều khiển (API Controllers)

Các controller là điểm vào HTTP, chúng không chứa business logic mà chỉ điều phối:

- `SignalController` gọi `InsightAgent` (SC‑01).
- `OrderController` gọi `OrderService`, đồng thời kiểm tra `trading_locked` và `PsychologyService` trước khi xác nhận lệnh (SC‑04, SC‑05, SC‑07).
- `BacktestController` gọi `BacktestAgent` (SC‑03).
- `RiskController` cập nhật `RiskSettings` và cho phép mở khóa giao dịch sau cooldown (SC‑04).
- `AdminController` cung cấp báo cáo chi phí, trạng thái provider, cấu hình quota (SC‑10, SC‑09).

## 6. Quan hệ và luồng dữ liệu tiêu biểu

Sơ đồ thể hiện quan hệ sử dụng (mũi tên liền) và quan hệ triển khai (mũi tên đứt). Ví dụ:

```
InsightAgent --> IPredictor : uses
InsightAgent --> ILLMProvider : uses
RiskGuardAgent --> IOrderService : uses
OrderService --> IExchangeConnector : uses
```

Các mối quan hệ này đều thông qua interface, cho phép kiểm thử đơn vị dễ dàng bằng mock và thay đổi implementation trong DI container.

## 7. Đáp ứng các Scenario và Design Checklist

| Scenario | Các lớp liên quan                                                                        | Checklist được đảm bảo                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| SC‑01    | `InsightAgent`, `IPredictor`, `ILLMProvider`, `SignalExplanation` model                  | `SignalExplanation` có `shap_values`, `explanation_text`, `confidence_score`. `Order` có `signal_id FK`. |
| SC‑02    | `MonitorAgent`, `IDataProvider`, `NewsArticle`, `MarketSentiment`                        | `NewsArticle` có đầy đủ `sentiment_score`, `fact_score`. Timeseries sentiment lưu riêng.                 |
| SC‑03    | `BacktestAgent`, `IDataProvider`, `BacktestStrategy`, `BacktestResult`                   | Engine tách biệt khỏi live trading. Kết quả lưu metrics dạng JSON.                                       |
| SC‑04    | `RiskGuardAgent`, `IOrderService`, `RiskSettings`, `UserState`                           | `OrderController` kiểm tra lock trước khi xử lý lệnh; `UserState` có `lock_until`, `trading_locked`.     |
| SC‑05    | `SmartOrderEngine`, `OrderService`, `SmartOrder` table                                   | `peak_price` lưu trong DB; `linked_order_id` cho OCO; `AuditLog` ghi mỗi lần update.                     |
| SC‑06    | `ExchangeOnboardingService`, `IVaultService`, `IExchangeConnector`, `UserExchangeConfig` | Mã hóa AES‑256, kiểm tra quyền withdrawal, log hành động nhạy cảm.                                       |
| SC‑07    | `TutorAgent`, `PsychologyService`, `TradeJournal`, `UserPsychologyLog`                   | `OrderController` check cờ tâm lý trước lệnh; báo cáo cá nhân hóa từ LLM.                                |
| SC‑08    | `PortfolioSyncService`, `IExchangeConnector`, `Balance`, `PortfolioSnapshot`             | Phân biệt `total`, `available`, `locked`; snapshot lịch sử để vẽ P&L.                                    |
| SC‑09    | `AgentOrchestrator`, `FallbackManager`, `IPredictor`, `ILLMProvider`, `SystemLog`        | Chuỗi fallback được ghi log; `SMAPredictor` sẵn sàng thay thế LSTM.                                      |
| SC‑10    | `QuotaService`, `SemanticCache`, `ApiUsageLog`, `QuotaConfig`                            | Ghi chi phí mỗi lần gọi LLM; cache ngữ nghĩa tránh gọi trùng.                                            |

## 8. Tuân thủ SOLID và Khả năng mở rộng

- **Single Responsibility**: Mỗi class chỉ xử lý một khía cạnh (ví dụ: `AesVaultService` không biết về đặt lệnh; `TutorAgent` không can thiệp vào `RiskGuard`).
- **Open‑Closed**: Các interface cho phép thêm mới mà không sửa code hiện hữu (thêm `ClaudeProvider`, thêm `KrakenConnector`, thêm `TransformerPredictor`…).
- **Liskov Substitution**: `SMAPredictor` có thể thay thế `LSTMPredictor` trong `InsightAgent` mà hệ thống vẫn hoạt động (chỉ khác độ chính xác).
- **Interface Segregation**: Các interface nhỏ gọn (`IVaultService`, `IDataProvider`) giúp client không phụ thuộc vào phương thức không dùng.
- **Dependency Inversion**: Tầng logic nghiệp vụ (Agents, Services) chỉ phụ thuộc vào abstraction, triển khai cụ thể được tiêm vào qua constructor (DI).

Thiết kế này đảm bảo hệ thống **dễ bảo trì** (thay đổi implementation không ảnh hưởng đến client) và **dễ mở rộng** (thêm tính năng chỉ cần tạo class mới implement interface có sẵn rồi đăng ký với container).

---

# Documentation chi tiết: Entity‑Relationship Diagram (Database Schema)

## 1. Tổng quan

Sơ đồ thực thể - liên kết mô tả toàn bộ cấu trúc cơ sở dữ liệu quan hệ của TradingClaw. Các bảng được thiết kế chuẩn hóa, hỗ trợ mọi yêu cầu từ các scenario và Design Checklist. Các mối quan hệ chính được xác định thông qua khóa ngoại (FK), đảm bảo tính toàn vẹn dữ liệu và khả năng truy vết (audit trail).

## 2. Các nhóm bảng chính

### 2.1. Nhóm Người dùng, Xác thực & Bảo mật

- **`USERS`**: Lưu thông tin tài khoản cơ bản.
- **`USER_EXCHANGE_CONFIG`**: Lưu API key/secret đã mã hóa AES-256 (SC‑06). `encrypted_api_key` và `encrypted_secret` kiểu `bytea` trong DB, trong code là `string` base64. Trường `key_status` phản ánh trạng thái key (VALID/INVALID/PENDING), `last_verified_at` giúp theo dõi hiệu lực.
- **`AUDIT_LOGS`**: Ghi lại mọi hành động nhạy cảm (thêm key, xóa key, thay đổi cấu hình bảo mật). Mỗi bản ghi gồm `user_id`, `action`, `ip_address`, đáp ứng yêu cầu SC‑06 checklist.

### 2.2. Nhóm Tín hiệu và Giải thích XAI (SC‑01)

- **`SIGNALS`**: Lưu tín hiệu MUA/BÁN sinh bởi AI, gồm `asset_symbol`, `signal_type`, `confidence`, `predictor_version`.
- **`SIGNAL_EXPLANATIONS`**: Liên kết 1‑1 với `SIGNALS`. Chứa `shap_values` (JSON), `explanation_text`, `model_version`, `confidence_score`. Cho phép người dùng xem lại lịch sử giải thích (bảng `ExplanationHistory` được mô hình hóa bằng cách query theo user qua JOIN với `SIGNALS` → `ORDERS`).

### 2.3. Nhóm Lệnh giao dịch (SC‑05)

- **`ORDERS`**: Lưu tất cả lệnh cơ bản, có `signal_id FK` (nullable – để liên kết với tín hiệu, phục vụ SC‑01) và `user_id FK`.
- **`SMART_ORDERS`**: Mở rộng `ORDERS` với các lệnh thông minh (Trailing Stop, OCO). Trường `smart_type` xác định loại, `linked_order_id` tự tham chiếu đến bản thân bảng để nối hai lệnh OCO. `peak_price` được lưu vào DB (SC‑05 checklist: “lưu peak_price vào DB, không chỉ in‑memory”). `actual_fill_price` so với `expected_price` để ghi nhận slippage.

### 2.4. Nhóm Tin tức & Sentiment (SC‑02)

- **`NEWS_ARTICLES`**: Lưu tin bài sau khi crawl. Các trường `sentiment_score` (-1 đến +1), `fact_score` (0‑1), `category` phân loại (macro/sector/company-specific), và `summary` do LLM tạo. Tin có `fact_score` thấp (<0.3) vẫn hiển thị kèm nhãn “⚠ Chưa kiểm chứng” nhờ frontend đọc trường này.
- **`MARKET_SENTIMENT`**: Timeseries sentiment cho từng tài sản, phục vụ backtest và phân tích xu hướng (SC‑03 phụ thuộc).

### 2.5. Nhóm Quản lý Rủi ro (SC‑04)

- **`RISK_SETTINGS`**: Cấu hình cho từng user, có thể theo phạm vi global hoặc cho từng tài sản (`scope`, `asset_symbol`). Bao gồm `daily_loss_pct`, `volatility_pct`, `auto_close_enabled`, `cooldown_hours`.
- **`USER_STATE`**: Lưu trạng thái khóa giao dịch (`trading_locked`, `lock_reason`, `lock_until`). Bảng này được `OrderController` kiểm tra trước mỗi lệnh (SC‑04 checklist).

### 2.6. Nhóm Huấn luyện Tâm lý (SC‑07)

- **`TRADE_JOURNALS`**: Nhật ký giao dịch của user, ghi chú cảm xúc và điều kiện thị trường. Liên kết tới `ORDERS` qua `order_id FK`.
- **`USER_PSYCHOLOGY_LOGS`**: Lưu các sự kiện tâm lý do `TutorAgent` phát hiện (FOMO, REVENGE, OVERTRADING), kèm danh sách `order_ids` liên quan (`uuid[]` trong DB, List<UUID> trong code).
- **`TUTOR_REPORTS`**: Báo cáo tổng hợp định kỳ (hàng ngày/tuần) được sinh từ `TutorAgent.analyzeBehavior()`.

### 2.7. Nhóm Backtest & Chiến lược (SC‑03)

- **`BACKTEST_STRATEGIES`**: Định nghĩa chiến lược của user, gồm điều kiện entry/exit (dạng JSON). Cho phép tái sử dụng và so sánh.
- **`BACKTEST_RESULTS`**: Kết quả mô phỏng với các metrics (`win_rate`, `sharpe_ratio`, `max_drawdown`, …) lưu dạng JSON, cùng `trade_log` chi tiết. Tách biệt hoàn toàn với các bảng live trading.

### 2.8. Nhóm Đồng bộ Danh mục (SC‑08)

- **`BALANCES`**: Số dư theo từng tài sản, phân biệt rõ `total`, `available`, `locked` (bị giữ bởi smart order). Được cập nhật sau mỗi lần sync.
- **`PORTFOLIO_SNAPSHOTS`**: Ảnh chụp tổng giá trị danh mục theo thời gian (JSON breakdown), dùng để vẽ biểu đồ P&L và kiểm toán.

### 2.9. Nhóm Quản trị Chi phí & Giám sát Hệ thống (SC‑09, SC‑10)

- **`API_USAGE_LOGS`**: Ghi nhận mỗi lần gọi LLM với đầy đủ `agent_name`, `model_name`, số token, chi phí (`cost_usd`), `user_id`. Hỗ trợ phân tích chi phí theo nhiều chiều.
- **`QUOTA_CONFIG`**: Cấu hình ngân sách cho từng agent, gồm `monthly_budget_usd`, `soft_limit_pct`, `hard_limit_pct`.
- **`SEMANTIC_CACHE`**: Lưu cache truy vấn LLM dựa trên `query_hash`, có `ttl_seconds` – giúp giảm chi phí và thời gian phản hồi.
- **`SYSTEM_LOGS`**: Ghi nhận sự cố và chuỗi fallback (SC‑09 checklist). Trường `fallback_chain` là mảng tên các provider đã thử, `resolved_by` cho biết provider cuối cùng thành công.

### 2.10. Nhóm Dữ liệu OHLCV lịch sử

- **`MARKET_DATA_OHLCV`**: Lưu dữ liệu giá lịch sử theo `symbol` và `timestamp` làm khóa chính.
- Giúp backtest, huấn luyện predictor và tái tạo dữ liệu giá khi cần kiểm tra lại kết quả.
- Cột `open`, `high`, `low`, `close`, `volume` đảm bảo dữ liệu thị trường đủ cho phân tích kỹ thuật và mô hình.

## 3. Mối quan hệ và Ràng buộc

- Một `USER` có thể có nhiều `ORDERS`, nhiều `SMART_ORDERS`, nhiều `BALANCES`, một `USER_STATE` duy nhất (1‑1). Điều này đảm bảo tính nhất quán của trạng thái khóa giao dịch.
- `SIGNAL_EXPLANATIONS` có mối quan hệ 1‑1 duy nhất với `SIGNALS` (unique FK).
- `SMART_ORDERS` có `linked_order_id` tự tham chiếu đến chính bảng, cho phép mô hình hóa OCO.
- `BACKTEST_RESULTS` gắn với `BACKTEST_STRATEGIES` qua FK, độc lập với các bảng giao dịch thực.
- `AUDIT_LOGS` liên kết với `USERS` để truy vết mọi hành động nhạy cảm.

## 4. Đáp ứng Scenario và Design Checklist

Toàn bộ các yêu cầu trong checklist của từng scenario đã được phản ánh qua cấu trúc bảng:

- **SC‑01**: Bảng `SIGNAL_EXPLANATIONS` với `shap_values`, `explanation_text`, `model_version`, `confidence_score`; `ORDERS` có `signal_id FK`.
- **SC‑02**: `NEWS_ARTICLES` đầy đủ trường `sentiment_score`, `fact_score`, `category`, `summary`. Bảng `MARKET_SENTIMENT` cho timeseries.
- **SC‑03**: `BACKTEST_STRATEGIES` và `BACKTEST_RESULTS` tách biệt khỏi live data. Đã có bảng `MARKET_DATA_OHLCV` (xem ERD) để lưu dữ liệu giá lịch sử cho backtest và predictor.
- **SC‑04**: `RISK_SETTINGS` và `USER_STATE` phục vụ kiểm tra lock; `OrderController` sẽ kiểm tra `USER_STATE.trading_locked`.
- **SC‑05**: `SMART_ORDERS` với `peak_price`, `linked_order_id`, `smart_type`; `AUDIT_LOGS` ghi mỗi lần update.
- **SC‑06**: `USER_EXCHANGE_CONFIG` chứa key mã hóa, `key_status`, `last_verified_at`. Kết hợp `AUDIT_LOGS` để ghi KEY_ADDED.
- **SC‑07**: `TRADE_JOURNALS`, `USER_PSYCHOLOGY_LOGS`, `TUTOR_REPORTS`.
- **SC‑08**: `BALANCES` (phân biệt total/available/locked) và `PORTFOLIO_SNAPSHOTS`.
- **SC‑09**: `SYSTEM_LOGS` ghi lại chuỗi fallback.
- **SC‑10**: `API_USAGE_LOGS`, `QUOTA_CONFIG`, `SEMANTIC_CACHE`.

## 5. Mở rộng và Bảo trì

Thiết kế quan hệ đã chuẩn hóa, không gây trùng lặp dữ liệu. Khi muốn mở rộng tính năng:

- Thêm sàn mới: chỉ cần thêm bộ connector, không thay đổi schema (`USER_EXCHANGE_CONFIG` đã có `exchange_name`).
- Thêm loại lệnh thông minh mới: thêm giá trị mới cho `smart_type` và mở rộng `SmartOrderEngine` mà không cần thay đổi cấu trúc bảng.
- Theo dõi thêm chỉ số tâm lý: thêm event type vào `USER_PSYCHOLOGY_LOGS`.

Các bảng audit log và system log cung cấp đầy đủ dữ liệu để giám sát và debug, hỗ trợ yêu cầu bảo trì lâu dài của hệ thống.

## 6. Data Contracts / DTOs

Phần này định nghĩa các lớp dữ liệu trung gian và DTO được sử dụng trong biểu đồ lớp để kết nối các interface, agent, service và hạ tầng. Những lớp này nên được đặt trong package `Models/DTOs` hoặc chia thành các nhóm như `DomainModels`, `DTOs`, `ValueObjects`.

### 6.1. Các lớp dữ liệu chính

#### SignalResult

- `symbol: string`
- `signal_type: SignalType` (`BUY`, `SELL`, `HOLD`)
- `confidence: float` (0..1)
- `predicted_price: decimal`
- `timestamp: datetime`
- `model_version: string`
- `feature_importance: FeatureImportance[]`

#### Signal (Entity)

- `id: UUID`
- `asset_symbol: string`
- `signal_type: SignalType`
- `confidence: float`
- `predictor_version: string`
- `timestamp: datetime`

#### PredictionResult

- `raw_forecast: numeric[]`
- `feature_importance: FeatureImportance[]`
- `confidence: float`
- `model_version: string`
- `timestamp: datetime`

> Lưu ý: `PredictionResult` mô tả output thô của predictor; `SignalResult` là kết quả đã qua xử lý logic và thêm `signal_type`.

#### FeatureImportance

- `feature_name: string`
- `importance_score: float`
- `direction: string` (`positive` / `negative`)

#### FeatureSet

- `features: Map<string, double>`
- Tập hợp các cặp `feature_name` và `value` được đưa vào mô hình.
- Trong code, có thể biểu diễn bằng `Map<String, Double>` hoặc `List<FeatureValue>`.

#### Balance

- `asset_symbol: string`
- `total: decimal`
- `available: decimal`
- `locked: decimal`

#### BacktestStrategy

- `id: UUID`
- `user_id: UUID`
- `name: string`
- `entry_conditions: JSON`
- `exit_conditions: JSON`
- `created_at: datetime`

#### PortfolioSnapshot

- `id: UUID`
- `user_id: UUID`
- `balances: JSON`
- `total_value_usd: decimal`
- `captured_at: datetime`

#### UserExchangeConfig

- `id: UUID`
- `user_id: UUID`
- `exchange_name: string`
- `encrypted_api_key: string` (base64 trong code, `bytea` trong DB)
- `encrypted_secret: string` (base64 trong code, `bytea` trong DB)
- `key_status: string`
- `last_verified_at: datetime`

#### AuditLog

- `id: UUID`
- `user_id: UUID`
- `action: string`
- `details: string`
- `ip_address: string`
- `created_at: datetime`

#### UserPsychologyLog

- `id: UUID`
- `user_id: UUID`
- `event_type: PsychologyFlagType`
- `order_ids: UUID[]` (`List<UUID>` trong code)
- `created_at: datetime`

#### SystemLog

- `id: UUID`
- `service: string`
- `error_type: string`
- `fallback_chain: string[]`
- `resolved_by: string`
- `timestamp: datetime`

#### QuotaConfig

- `id: UUID`
- `agent_name: string`
- `monthly_budget_usd: decimal`
- `soft_limit_pct: float`
- `hard_limit_pct: float`

#### MarketSentiment

- `asset_symbol: string`
- `score: float` (-1..1)
- `timestamp: datetime`

#### OrderRequest

- `symbol: string`
- `side: OrderSide` (`BUY` / `SELL`)
- `quantity: decimal`
- `price: decimal?` (nếu lệnh limit)
- `order_type: OrderType` (`MARKET`, `LIMIT`, ...)
- `client_order_id: string`

#### Order

- `id: UUID`
- `user_id: UUID`
- `signal_id: UUID?`
- `asset_symbol: string`
- `side: OrderSide`
- `quantity: decimal`
- `price: decimal`
- `order_type: OrderType`
- `status: OrderStatus`
- `created_at: datetime`

#### OrderResult

- `exchange_order_id: string`
- `status: OrderStatus` (`FILLED`, `PARTIAL`, `REJECTED`, ...)
- `filled_quantity: decimal`
- `average_fill_price: decimal`
- `commission: decimal`

#### Permissions

- `has_withdrawal: bool`
- `has_trade: bool`
- `has_read: bool`

#### EncryptedData

- `ciphertext: string`
- `iv: string`

> API key đã được giải mã trước khi truyền vào connector.

#### NotificationMessage

- `title: string`
- `body: string`
- `channel: NotificationChannel` (`TELEGRAM`, `EMAIL`, `IN_APP`, `PUSH`)
- `priority: NotificationPriority` (`HIGH`, `NORMAL`, `LOW`)

#### OHLCV

- `symbol: string`
- `timestamp: datetime`
- `open: decimal`
- `high: decimal`
- `low: decimal`
- `close: decimal`
- `volume: decimal`

#### Sentiment

- `asset_symbol: string`
- `score: float` (-1..1)
- `timestamp: datetime`

#### BacktestRequest

- `strategy_id: UUID`
- `start_date: datetime`
- `end_date: datetime`
- `symbols: string[]`
- `initial_capital: decimal`

#### BacktestResult

- `id: UUID`
- `strategy_id: UUID`
- `metrics: BacktestMetrics`
- `trade_log: TradeRecord[]`
- `created_at: datetime`

#### PsychologyFlag

- `type: PsychologyFlagType` (`FOMO`, `REVENGE`, `OVERTRADING`)
- `severity: SeverityLevel` (`WARNING`, `CRITICAL`)
- `message: string`
- `trigger_order_ids: UUID[]`

#### PortfolioState

- `user_id: UUID`
- `current_positions: Position[]` (`symbol`, `size`, `entry_price`, `current_price`)
- `unrealized_pnl: decimal`
- `today_pnl: decimal`

#### ViolationType

- `DAILY_LOSS_EXCEEDED`
- `VOLATILITY_VIOLATION`
- `SENTIMENT_EXTREME`

#### OrderCreate

- `symbol: string`
- `side: OrderSide`
- `quantity: decimal`
- `price: decimal?`
- `order_type: OrderType`
- `client_order_id: string`
- `signal_id: UUID?`
- `smart_order_config: SmartOrderConfig?`

> SmartOrderConfig là một object chứa `smart_type`, `trailing_distance`,... (định nghĩa riêng)

#### SmartOrder (DTO/Domain)

- `order_id: UUID`
- `smart_type: SmartOrderType`
- `trailing_distance: float`
- `peak_price: decimal`
- `actual_fill_price: decimal`
- `linked_order_id: UUID?`
- `status: OrderStatus`
- `created_at: datetime`

#### TutorReport

- `user_id: UUID`
- `period: string` (`7d`, `30d`)
- `generated_at: datetime`
- `behaviors: BehaviorPattern[]`
- `summary: string`

> Trường `behaviors` và `summary` trong DTO được serialize thành JSON và lưu vào cột `report_content` của bảng `TUTOR_REPORTS`.

#### UsageReport

- `period: string`
- `total_cost: decimal`
- `by_agent: Map<string, decimal>`
- `by_user: Map<string, decimal>`

#### ProviderHealth

- `provider_name: string`
- `uptime_percent: float`
- `fallback_rate: float`

### Enumerations

- `SignalType`: `BUY`, `SELL`, `HOLD`
- `OrderSide`: `BUY`, `SELL`
- `OrderType`: `MARKET`, `LIMIT`, ...
- `SmartOrderType`: `TRAILING`, `OCO`
- `NotificationChannel`: `TELEGRAM`, `EMAIL`, `IN_APP`, `PUSH`

### 6.2. Cách thể hiện trong Class Diagram

- Xây một package hoặc region tên **Data Contracts / DTOs**.
- Đặt các lớp DTO vào package này và liệt kê đầy đủ thuộc tính.
- Các class chính như `InsightAgent`, `OrderService`, `IExchangeConnector` phải sử dụng các DTO này trong tham số và kiểu trả về.
- Biểu diễn enum như `ViolationType`, `SignalType`, `OrderSide`, `OrderType`, `NotificationChannel` dưới dạng `<<enumeration>>`.

Ví dụ:

```mermaid
class SignalResult {
  +symbol: string
  +signal_type: SignalType
  +confidence: float
  +predicted_price: decimal
  +timestamp: datetime
  +model_version: string
  +feature_importance: FeatureImportance[]
}
class FeatureImportance {
  +feature_name: string
  +importance_score: float
  +direction: string
}
class Balance {
  +asset_symbol: string
  +total: decimal
  +available: decimal
  +locked: decimal
}
```

Rồi nối `IPredictor ..> SignalResult: returns`, `IDataProvider ..> OHLCV: returns` bằng mũi tên dependency.

### 6.3. Tích hợp với DB schema

Hầu hết các DTO ở trên ánh xạ trực tiếp tới các bảng dữ liệu trong ER diagram. Những lớp domain như `SignalResult`, `Balance`, `BacktestResult`, `TutorReport`, `Sentiment` cần tương ứng với các cột và bảng đã thiết kế.

Các DTO thuần trình bày như `UsageReport` và `ProviderHealth` có thể tồn tại dưới dạng lớp báo cáo mà không cần bảng vật lý riêng.

### 6.4. Điều chỉnh nhỏ trên Class Diagram gốc

1. Giữ `IPredictor.predict(): PredictionResult` nhưng làm rõ rằng `InsightAgent.generateSignal()` trả về `SignalResult`.
2. Thêm `SignalResult` như output của `InsightAgent` và liên kết `SignalExplanation` với `signal_id`.
3. Đảm bảo các method `placeOrder` và `getBalance` dùng đúng `OrderRequest`, `OrderResult`, `Balance`.


# KIẾN TRÚC PHẦN MỀM HỆ THỐNG TRADINGCLAW
*(Software Architecture Documentation)*

## 1. Tổng quan Kiến trúc (Architecture Overview)

Hệ thống **TradingClaw** được thiết kế dựa trên mô hình **MVC (Model - View - Controller)** mở rộng, được tinh chỉnh để phù hợp với kiến trúc hướng dịch vụ (Service-Oriented) và xử lý dữ liệu thời gian thực (Real-time Data Processing). 

Kiến trúc chia hệ thống thành 4 tầng chính: **Thành phần bên ngoài (External Components), Lớp VIEW (API & Giao tiếp), Lớp CONTROLLER (Điều phối Logic) và Lớp MODEL (Dữ liệu & AI Logic)**. Sự phân tách này đảm bảo tính module hóa cao, dễ dàng bảo trì và mở rộng hệ thống, đặc biệt là khi tích hợp các tác tử AI (AI Agents).

---

## 2. Chi tiết các thành phần Hệ thống (System Components)

### 2.1. Thành phần bên ngoài (External Components)
Đây là các thực thể tương tác với hệ thống backend của TradingClaw nhưng nằm ngoài sự quản lý trực tiếp của core backend.
*   **Trader / Admin UI (Next.js):** Giao diện người dùng trên nền tảng Web, kết nối với Backend thông qua giao thức HTTP và WebSockets. Nơi hiển thị biểu đồ TradingView, Chatbot AI và bảng điều khiển (Dashboard).
*   **Market Data APIs (Binance / VNDirect):** Nguồn cấp dữ liệu thị trường bên thứ 3. Cung cấp dữ liệu theo từng tick (Tick Data) và thông tin sổ lệnh thời gian thực.
*   **External LLMs (Gemini / OpenRouter):** Các dịch vụ Trí tuệ nhân tạo ngôn ngữ lớn bên ngoài. Hệ thống gọi API tới các dịch vụ này để thực hiện tác vụ phân tích ngôn ngữ tự nhiên (NLP) thay vì tự host model nhằm tối ưu chi phí hạ tầng.

### 2.2. Lớp VIEW (API & Presentation Layer)
Trong kiến trúc Backend của TradingClaw, lớp "View" đóng vai trò là cửa ngõ giao tiếp (API Gateway/Endpoints), tiếp nhận và trả về dữ liệu. Lớp này được xây dựng bằng **FastAPI**.
*   **REST Endpoints:** Xử lý các yêu cầu HTTP truyền thống (GET, POST, PUT, DELETE). Ví dụ: `GetRiskAlerts` (lấy cảnh báo rủi ro), `LogOrder` (ghi nhận lệnh giao dịch).
*   **WebSocket Endpoints:** Xử lý các kết nối duy trì liên tục, hai chiều để truyền tải dữ liệu độ trễ thấp (<1s). Bao gồm các kênh: `StreamUserData` (luồng dữ liệu người dùng) và `TickData` (luồng giá cả thị trường).

### 2.3. Lớp CONTROLLER (Business Logic & Orchestration Layer)
Đây là "bộ não" điều hành luồng chạy của ứng dụng, xử lý các nghiệp vụ cốt lõi và điều phối các AI Agents.
*   **Application Controller (Main Logic Coordinator):** Nhận Request/Data từ lớp View, đóng vai trò là bộ định tuyến logic trung tâm để phân phối nhiệm vụ cho các controller con hoặc các background tasks.
*   **FastAPI Background Tasks:** Xử lý các tác vụ bất đồng bộ (Async Tasks) nặng nề (ví dụ: tổng hợp tin tức, ghi log hành vi) để không làm block (chặn) luồng chính (Main thread) đang phục vụ người dùng.
*   **Agent Orchestrator (LangGraph State Manager):** Trình quản lý trạng thái và luồng thực thi của các AI Agents. LangGraph đảm bảo các Agent (Insight, Tutor, Monitor) phối hợp nhịp nhàng, xử lý lỗi (Fault Tolerance) và fallback (chuyển nguồn dữ liệu) khi cần thiết.
*   **Risk & Order Controller:** Quản lý quy tắc giao dịch (Engine Bot). Chịu trách nhiệm thực thi các lệnh phức tạp như *Trailing Stop, OCO*, và kích hoạt **RiskGuard** (tự động ngắt khi thị trường biến động cực đoan).
*   **Backtest Controller (Strategy Simulation):** Điều phối môi trường mô phỏng (Paper trading). Cho phép người dùng chạy thử chiến thuật dựa trên dữ liệu quá khứ mà không rủi ro tài chính.

### 2.4. Lớp MODEL (Data & AI Logic Layer)
Lớp Model trong TradingClaw không chỉ lưu trữ dữ liệu truyền thống mà còn chứa các lõi xử lý AI (AI Logic Models).
*   **AI Logic Models (LangChain):**
    *   **TradingClaw-Insight (Sentiment & XAI):** Chịu trách nhiệm phân tích tâm lý thị trường, dự báo và sinh ra các giải thích XAI (Explainable AI) cho người dùng.
    *   **TradingClaw-Tutor (Behavioral Analysis):** Phân tích dữ liệu giao dịch của người dùng để tìm ra điểm yếu tâm lý (FOMO, hoảng loạn).
    *   *Các module này giao tiếp trực tiếp với External LLMs thông qua API Calls.*
*   **Database (PostgreSQL / Supabase):** Hệ quản trị cơ sở dữ liệu quan hệ cốt lõi.
*   **Các Data Models cụ thể:** Cung cấp cấu trúc dữ liệu mapping với Database:
    *   `Order/Journal Model`: Lưu trữ nhật ký giao dịch và thông tin lệnh.
    *   `Market Data Model`: Lưu trữ lịch sử giá, chỉ báo kỹ thuật, sentiment score.
    *   `User Model`: Quản lý thông tin user, API Keys đã mã hóa AES-256, và hồ sơ phân tích hành vi.

---

## 3. Luồng dữ liệu và Tương tác cốt lõi (Data Flow)

Dựa trên sơ đồ kiến trúc, các luồng dữ liệu chính (Data Flow) hoạt động như sau:

1.  **Luồng dữ liệu thị trường (Market Data Stream):**
    *   `Market Data APIs` đẩy `Tick Data` vào `WebSocket Endpoints` (Lớp VIEW).
    *   Dữ liệu đi qua `Application Controller` và được xử lý bất đồng bộ bởi `FastAPI Background Tasks`.
    *   Dữ liệu sau khi xử lý được đẩy vào `Market Data Model` để lưu trữ và truyền thẳng vào `AI Logic Models` để phân tích Sentiment & dự báo.
2.  **Luồng xử lý yêu cầu/lệnh của Trader:**
    *   Người dùng thao tác trên `UI (Next.js)`, gửi request qua HTTP/WebSockets tới `Endpoints`.
    *   `Application Controller` tiếp nhận và gọi tới `Agent Orchestrator` (nếu là yêu cầu hỏi đáp/tư vấn) hoặc gọi tới `Risk & Order Controller` (nếu là yêu cầu đặt lệnh).
    *   Nếu là lệnh giao dịch, Controller sẽ kiểm tra `RiskGuard`, sau đó cập nhật trạng thái vào `Order/Journal Model` trong Database.
3.  **Luồng phân tích AI (AI Orchestration):**
    *   Khi cần phân tích, `Agent Orchestrator` hoặc `Background Tasks` sẽ kích hoạt `AI Logic Models`.
    *   Các mô hình này (`TradingClaw-Insight` / `Tutor`) chuẩn bị Prompt và Context, thực hiện `API Calls` tới `External LLMs`.
    *   Kết quả trả về được lưu xuống `MODEL (PostgreSQL)` và đẩy ngược lên `Application Controller` để trả về cho người dùng qua luồng WebSocket/REST.

---

## 4. Đặc điểm nổi bật của Kiến trúc (Architectural Highlights)

*   **Tách biệt logic AI và Hệ thống (Separation of Concerns):** Việc đóng gói `AI Logic Models` và quản lý bằng `Agent Orchestrator (LangGraph)` giúp hệ thống backend (FastAPI) hoạt động ổn định, không bị crash ngay cả khi API của bên thứ 3 (LLMs) gặp sự cố (timeout, rate limit).
*   **Xử lý Bất đồng bộ (Asynchronous Processing):** Cấu trúc sử dụng WebSockets kết hợp `FastAPI Background Tasks` đáp ứng hoàn hảo yêu cầu phi chức năng (Non-Functional Requirements) về độ trễ biểu đồ < 1s và cảnh báo < 2s.
*   **Bảo mật & Giảm rủi ro (Security & Risk Reduction):** Các module `Risk & Order Controller` nằm độc lập, mọi tín hiệu mua/bán đều phải đi qua chốt chặn này trước khi lưu hoặc thực thi, đảm bảo tuân thủ tiêu chí "No Withdrawal" và "Risk Guard".

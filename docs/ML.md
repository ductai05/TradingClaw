# ML MODELS DESIGN AND ANALYSIS: TRADINGCLAW SYSTEM

## 1. Model Dự báo giá: Kronos (Financial Foundation Model)
*   **Vị trí Agent:** `TradingClaw-Insight`
*   **Kích thước đề xuất:** Kronos-Base (~102.3M parameters)

**A. Cách hoạt động (How it works):**
Kronos là một mô hình nền tảng (Foundation Model) chuyên biệt cho dữ liệu chuỗi thời gian tài chính. Nó hoạt động qua 2 giai đoạn:
1.  **Quantization (Lượng tử hóa):** Sử dụng bộ Tokenizer đặc biệt để chuyển đổi dữ liệu nến (OHLCV) liên tục thành các mã định danh rời rạc (Discrete Tokens).
2.  **Autoregressive Transformer:** Sử dụng kiến trúc Decoder-only Transformer để học xác suất xuất hiện của các "token nến" tiếp theo dựa trên chuỗi quá khứ, từ đó dự báo giá trị tương lai theo phương pháp tự hồi quy.

**B. Tại sao chọn mô hình này (Why chosen):**
Thay vì các mô hình truyền thống (như LSTM) thường bị quá khớp (overfitting) với một mã tài sản nhất định, Kronos có khả năng khái quát hóa cực tốt nhờ được pre-trained trên dữ liệu khổng lồ từ 45 sàn giao dịch toàn cầu.

**C. Ưu điểm & Hạn chế:**
*   **Ưu điểm:** Khả năng lọc nhiễu thị trường vượt trội; hỗ trợ dự báo theo xác suất (Probabilistic Forecasting) cung cấp độ tin cậy cho XAI.
*   **Hạn chế/Lưu ý:** Yêu cầu tài nguyên tính toán cao hơn các mô hình thống kê cổ điển; độ trễ có thể tăng nếu context window (cửa sổ dữ liệu đầu vào) quá dài.

---

## 2. Model Phân tích cảm xúc: FinBERT (Financial Sentiment Analysis)
*   **Vị trí Agent:** `TradingClaw-Insight` & `Monitor Agent`
*   **Kích thước đề xuất:** BERT-Base architecture (~110M parameters)

**A. Cách hoạt động (How it works):**
FinBERT dựa trên kiến trúc **Transformer Encoder**. Nó sử dụng cơ chế **Self-Attention** để hiểu mối quan hệ giữa các từ trong một câu tin tức tài chính. Mô hình này được tinh chỉnh (fine-tuned) trên các tập dữ liệu khổng lồ như TRC2 (Financial News) để hiểu sâu sắc ngữ cảnh ngành tài chính.

**B. Tại sao chọn mô hình này (Why chosen):**
Trong tài chính, từ ngữ có ý nghĩa rất khác biệt (ví dụ: "Green" không chỉ là màu sắc mà là tăng trưởng, "Liability" là nợ chứ không chỉ là trách nhiệm). FinBERT vượt trội hơn BERT thông thường trong việc phân loại tin tức thành Bullish (Tích cực), Bearish (Tiêu cực) hoặc Neutral (Trung lập).

**C. Ưu điểm & Hạn chế:**
*   **Ưu điểm:** Độ chính xác cực cao trong miền dữ liệu tài chính (Accuracy > 90%); xử lý được các câu phức phức tạp.
*   **Hạn chế/Lưu ý:** Giới hạn đầu vào 512 tokens (không phù hợp đọc các báo cáo tài chính dài hàng chục trang mà không có bước tóm tắt trước).

---

## 3. Model Suy luận & Huấn luyện: Llama-3-8B-Instruct (LLM Agent)
*   **Vị trí Agent:** `TradingClaw-Tutor` & `XAI Engine`
*   **Kích thước đề xuất:** 8 Billion parameters (Quantized 4-bit)

**A. Cách hoạt động (How it works):**
Đây là một **Large Language Model (LLM)** kiến trúc Decoder. Mô hình nhận đầu vào là các dữ liệu số từ Kronos (Feature Importance) kết hợp với lịch sử giao dịch của người dùng. Thông qua kỹ thuật **Prompt Engineering (Chain-of-Thought)**, nó thực hiện suy luận logic để chuyển đổi các con số khô khan thành văn bản giải thích hoặc báo cáo tâm lý.

**B. Tại sao chọn mô hình này (Why chosen):**
Llama-3-8B là "điểm ngọt" giữa hiệu năng và chi phí. Nó đủ thông minh để thực hiện các tác vụ suy luận (reasoning) phức tạp như phát hiện tâm lý FOMO nhưng vẫn có thể tự host (self-host) để bảo mật dữ liệu giao dịch của người dùng và tiết kiệm chi phí API.

**C. Ưu điểm & Hạn chế:**
*   **Ưu điểm:** Khả năng đa ngôn ngữ (Tiếng Việt/Anh) xuất sắc; tính linh hoạt cao trong việc tạo báo cáo cá nhân hóa.
*   **Hạn chế/Lưu ý:** Có rủi ro "ảo giác" (hallucination) - AI có thể bịa ra lý do không có thật nếu không được kiểm soát chặt chẽ bằng dữ liệu thực (Grounding).

---

## 4. Model Phát hiện bất thường: Isolation Forest (Anomaly Detection)
*   **Vị trí Agent:** `TradingClaw-Monitor` & `Risk Guard`
*   **Kích thước đề xuất:** Lightweight (Tree-based model)

**A. Cách hoạt động (How it works):**
Khác với các model học sâu, Isolation Forest là một thuật toán **Unsupervised Learning**. Nó hoạt động dựa trên nguyên lý: các điểm bất thường (anomalies) thường hiếm và khác biệt, nên chúng dễ bị "cô lập" hơn trong cấu trúc cây nhị phân. Mô hình sẽ chia cắt dữ liệu ngẫu nhiên cho đến khi điểm dữ liệu bị tách riêng.

**B. Tại sao chọn mô hình này (Why chosen):**
Trong giao dịch, các sự kiện "Thiên nga đen" hoặc "Cá mập xả hàng" xảy ra rất nhanh. Chúng ta cần một mô hình cực nhẹ, có thể chạy real-time trên luồng dữ liệu WebSocket (tần suất mili giây) mà không gây trễ hệ thống.

**C. Ưu điểm & Hạn chế:**
*   **Ưu điểm:** Tốc độ thực thi cực nhanh; không cần gán nhãn dữ liệu (unlabeled data); tiêu tốn rất ít RAM/CPU.
*   **Hạn chế/Lưu ý:** Chỉ phát hiện được điểm bất thường dựa trên dữ liệu hiện tại, không có khả năng dự báo dài hạn về xu hướng như Kronos.

---

### Bảng tóm tắt tổng hợp (Summary Table)

| Model Name | Task | Parameters | Core Technology | Primary Advantage |
| :--- | :--- | :--- | :--- | :--- |
| **Kronos-Base** | Price Forecasting | ~102.3M | Financial Foundation Model | Generalization across multiple assets |
| **FinBERT** | News Sentiment | ~110M | Transformer Encoder | Domain-specific context understanding |
| **Llama-3-8B** | XAI & Tutoring | 8B | Autoregressive Decoder | Advanced reasoning & NL Generation |
| **Isolation Forest** | Risk Detection | N/A | Tree-based Partitioning | Ultra-low latency for real-time monitoring |

---
**Lời khuyên cho report:** Bạn nên nhấn mạnh vào việc **Sự kết hợp (Ensemble)** giữa các mô hình này tạo nên sức mạnh của TradingClaw:
*   *Kronos* đưa ra con số $\rightarrow$ *FinBERT* đưa ra cảm xúc thị trường $\rightarrow$ *Llama-3* tổng hợp cả hai để giải thích cho người dùng bằng tiếng Việt. 
*   *Isolation Forest* đóng vai trò "phanh khẩn cấp" bảo vệ người dùng độc lập với các dự báo của AI.

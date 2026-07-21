# Đánh giá Model

TradingClaw dùng 4 model. Tài liệu ghi rõ **nguồn dữ liệu** và cách chạy lại từng bài đánh giá.
Kết quả ghi vào `docs/evaluation/<model>/`.

## 📊 Nguồn dữ liệu

| Model | Nhiệm vụ | **Data source** | Nơi lấy | API key |
| --- | --- | --- | --- | --- |
| **Isolation Forest** | Phát hiện hành vi bất thường | **Synthetic behavior CSV** (tự sinh) | Sinh tại máy | không |
| **FinBERT** | Cảm xúc tài chính | **Financial PhraseBank** | Hugging Face | không |
| **Kronos** | Dự báo giá (K-line) | **Binance klines** (BTC/ETH/SOL) | Binance REST API | không |
| **Llama** | Hỏi đáp tài chính | **FinQA** | Hugging Face + Groq API | `GROQ_API_KEY` |

## Cài môi trường

```bash
conda activate DeepML
pip install -r src/requirements-ml.txt -r requirements-eval.txt
pip install datasets transformers torch nltk requests huggingface_hub
```

Chạy script từ thư mục gốc repo.

---

## 1. Isolation Forest

**Data source:** [`data/synthetic_behavior.csv`](../../data/synthetic_behavior.csv) — tự sinh
tại máy (seed 42), không cần mạng. ~6,834 dòng, ~10.5% bất thường, 9 feature + label + archetype
(`normal`/`fomo`/`overtrading`/`revenge`).

```bash
python -m src.ml.gen_synthetic     # sinh data
# rồi chạy notebooks/evaluate_model.ipynb (kernel DeepML)
```

Gate: F1 > 0.70, FPR < 0.05, latency < 50 ms.

---

## 2. FinBERT

**Data source:** **Financial PhraseBank** — Hugging Face [`takala/financial_phrasebank`](https://huggingface.co/datasets/takala/financial_phrasebank),
config `sentences_50agree` (~4,846 câu). Dự phòng: [`descartes100/enhanced-financial-phrasebank`](https://huggingface.co/datasets/descartes100/enhanced-financial-phrasebank).
Model: [`ProsusAI/finbert`](https://huggingface.co/ProsusAI/finbert). Tự tải lần đầu.

```bash
python eval_workspace/finbert_eval.py
```

Metric: macro-F1 (target 0.80).

---

## 3. Kronos

**Data source:** **Binance klines** — lấy LIVE từ `GET /api/v3/klines` (host
`data-api.binance.vision`), `BTCUSDT`/`ETHUSDT`/`SOLUSDT`, `interval=1h`, 1000 nến/mã. Không cần
API key. Code model [`shiyu-coder/Kronos`](https://github.com/shiyu-coder/Kronos), weights
[`NeoQuasar/Kronos-base`](https://huggingface.co/NeoQuasar/Kronos-base) (tự tải).

> ⚠️ Binance chặn theo vùng — nếu lỗi, chạy qua proxy.

```bash
git clone https://github.com/shiyu-coder/Kronos.git eval_workspace/Kronos
python eval_workspace/kronos_eval.py
```

Metric: Mean Directional Accuracy (target 0.60, random 0.50). Dữ liệu live nên kết quả đổi theo ngày.

---

## 4. Llama

**Data source:** **FinQA** — Hugging Face [`dreamerdeo/finqa`](https://huggingface.co/datasets/dreamerdeo/finqa),
split `test` (25 mẫu, seed 42). Inference qua **Groq API**, cần `GROQ_API_KEY` (miễn phí:
<https://console.groq.com/keys>). Model: target `llama-3.1-8b-instant`, judge `llama-3.3-70b-versatile`.

```bash
export GROQ_API_KEY="gsk_..."          # PowerShell: $env:GROQ_API_KEY="gsk_..."
python eval_workspace/llama_eval.py
```

Judge chấm Faithfulness (target 3.5) + Clarity (target 4.0); đáp án số chấm ±2%.

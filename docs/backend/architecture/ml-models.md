# ML Models Design and Analysis: TradingClaw System

> **Source**: Migrated from `docs/architecture/ml-models.md` on 2026-05-23.

## Agent-to-Service Mapping

| Model | Agent | Service Location (TBD) |
| --- | --- | --- |
| Kronos-Base | TradingClaw-Insight | `src/apps/services/insight/` |
| FinBERT | TradingClaw-Insight & Monitor | `src/apps/services/insight/`, `src/apps/services/monitor/` |
| Llama-3-8B | TradingClaw-Tutor & XAI Engine | `src/apps/services/tutor/` |
| Isolation Forest | TradingClaw-Monitor & Risk Guard | `src/apps/services/monitor/` |

> **Note**: `src/apps/` is currently empty. The paths above represent the planned structure once the backend is implemented.

## 1. Price Forecasting Model: Kronos (Financial Foundation Model)

* **Agent location:** `TradingClaw-Insight`
* **Recommended size:** Kronos-Base (~102.3M parameters)

**A. How it works:**

Kronos is a foundation model specialized for financial time-series data. It operates in two stages:

1. **Quantization:** Uses a specialized tokenizer to convert continuous candlestick data (OHLCV) into discrete token identifiers.
2. **Autoregressive Transformer:** Uses a decoder-only Transformer architecture to learn the probability of the next "candle token" based on the historical sequence, producing future price forecasts through autoregressive inference.

**B. Why this model is chosen:**

Compared with traditional models such as LSTM, which often overfit to a specific asset, Kronos can generalize strongly because it was pre-trained on large datasets from 45 global exchanges.

**C. Advantages & limitations:**

* **Advantages:** Strong market-noise filtering; supports probabilistic forecasting, which provides confidence information for XAI.
* **Limitations / notes:** Requires more computational resources than classical statistical models; latency may increase if the input context window is too long.

---

## 2. Sentiment Analysis Model: FinBERT (Financial Sentiment Analysis)

* **Agent location:** `TradingClaw-Insight` & `Monitor Agent`
* **Recommended size:** BERT-Base architecture (~110M parameters)

**A. How it works:**

FinBERT is based on the **Transformer Encoder** architecture. It uses **Self-Attention** to understand relationships between words in financial news sentences. The model is fine-tuned on large datasets such as TRC2 (Financial News), allowing it to capture financial-domain context.

**B. Why this model is chosen:**

In finance, words often carry domain-specific meanings. For example, "green" may indicate price growth, while "liability" means debt rather than general responsibility. FinBERT outperforms general BERT when classifying financial news as Bullish, Bearish, or Neutral.

**C. Advantages & limitations:**

* **Advantages:** High accuracy in financial-domain data (Accuracy > 90%); can process complex sentences.
* **Limitations / notes:** Input is limited to 512 tokens, so long financial reports require summarization before classification.

---

## 3. Reasoning & Coaching Model: Llama-3-8B-Instruct (LLM Agent)

* **Agent location:** `TradingClaw-Tutor` & `XAI Engine`
* **Recommended size:** 8 billion parameters (4-bit quantized)

**A. How it works:**

This is a decoder-style **Large Language Model (LLM)**. It receives numerical data from Kronos, such as feature importance, together with the user's trading history. Through **Prompt Engineering (Chain-of-Thought)**, it performs logical reasoning and converts numerical signals into explanatory text or behavioral reports.

**B. Why this model is chosen:**

Llama-3-8B is a practical balance between performance and cost. It is capable enough for reasoning tasks such as detecting FOMO behavior, while still being small enough to self-host if the project later requires stronger data privacy or lower API cost.

**C. Advantages & limitations:**

* **Advantages:** Strong multilingual capability for Vietnamese and English; flexible generation of personalized reports.
* **Limitations / notes:** Carries hallucination risk, meaning it can invent reasons that are not grounded in real data unless outputs are tightly controlled and grounded.

---

## 4. Anomaly Detection Model: Isolation Forest

* **Agent location:** `TradingClaw-Monitor` & `Risk Guard`
* **Recommended size:** Lightweight tree-based model

**A. How it works:**

Unlike deep learning models, Isolation Forest is an **Unsupervised Learning** algorithm. It is based on the idea that anomalies are rare and different, so they are easier to isolate in a binary tree structure. The model randomly partitions data until each point is separated.

**B. Why this model is chosen:**

In trading, black-swan events or whale sell-offs can happen very quickly. The system needs an extremely lightweight model that can run in real time on WebSocket data streams with millisecond-level frequency without adding system latency.

**C. Advantages & limitations:**

* **Advantages:** Very fast execution; does not require labeled data; consumes minimal RAM/CPU.
* **Limitations / notes:** Detects anomalies from current data but does not provide long-term trend forecasting like Kronos.

---

### Summary Table

| Model Name | Task | Parameters | Core Technology | Primary Advantage |
| :--- | :--- | :--- | :--- | :--- |
| **Kronos-Base** | Price Forecasting | ~102.3M | Financial Foundation Model | Generalization across multiple assets |
| **FinBERT** | News Sentiment | ~110M | Transformer Encoder | Domain-specific context understanding |
| **Llama-3-8B** | XAI & Tutoring | 8B | Autoregressive Decoder | Advanced reasoning & natural-language generation |
| **Isolation Forest** | Risk Detection | N/A | Tree-based Partitioning | Ultra-low latency for real-time monitoring |

---

**Report guidance:** Emphasize that the **ensemble** of these models creates TradingClaw's strength:

* *Kronos* produces numerical forecasts -> *FinBERT* produces market sentiment -> *Llama-3* synthesizes both into user-facing explanations.
* *Isolation Forest* acts as an independent emergency brake that protects users regardless of AI forecasts.

## Unit Test References

- `src/apps/tests/test_kronos_predictor.py`
- `src/apps/tests/test_finbert_sentiment.py`
- `src/apps/tests/test_isolation_forest.py`

## Demo Procedure

1. Load sample OHLCV data for BTC/USDT
2. Run Kronos prediction and display probabilistic forecast
3. Run FinBERT on 3 sample news articles, display sentiment scores
4. Run Isolation Forest on a tick stream with an injected anomaly, verify detection

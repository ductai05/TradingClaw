# Monitor Agent — TradingClaw Backend

## Purpose

News aggregation, sentiment monitoring, and anomaly detection (SC-02). Crawls financial news, scores sentiment, detects market anomalies, and triggers alerts.

## Crawl Pipeline

```
News sources → Crawl (100 articles/24h) → Dedup → Fact scoring → Sentiment scoring
    ↓
Stored in news_articles table with sentiment + fact_score
    ↓
Aggregate sentiment per asset → market_sentiment table
```

- **Volume**: Up to 100 articles per 24-hour cycle
- **Dedup**: By URL hash + title similarity
- **Fact scoring**: Confidence score for factual reliability
- **Sentiment scoring**: FinBERT-based (-1.0 to +1.0)

## Alert Triggers

| Trigger | Threshold | Action |
| --- | --- | --- |
| Sentiment spike | Score > +0.8 or < -0.8 | Push notification to subscribed users |
| Anomaly detection | Isolation Forest flags | Alert + log to `system_logs` |
| News volume spike | >3x average hourly volume | Monitor dashboard highlight |

## Rule-Based-First Approach

The monitor agent uses a **cost-critical** strategy:

1. **Rule-based filter first**: Pattern matching, keyword detection, threshold checks
2. **LLM only when needed**: Only if the rule-based filter emits `"needs_llm"` (e.g., ambiguous sentiment, complex article)
3. This prevents unnecessary LLM costs for routine monitoring

LLM config when triggered: Groq primary, max 128 tokens.

## Isolation Forest Integration

- **Input**: Real-time tick stream from WebSocket
- **Detection**: Anomalous price movements, volume spikes, spread widening
- **Latency**: Sub-millisecond (lightweight tree-based model)
- **Output**: Anomaly flag + severity score → `system_logs`

## Data Flow

| Table | Purpose |
| --- | --- |
| `news_articles` | Crawled articles with `sentiment_score`, `fact_score`, `symbols[]` |
| `market_sentiment` | Aggregated per-asset sentiment timeseries |

## Unit Test References

- `src/apps/tests/test_monitor_agent.py`
- `src/apps/tests/test_news_crawler.py`
- `src/apps/tests/test_sentiment_scoring.py`
- `src/apps/tests/test_isolation_forest.py`

## Demo Procedure

1. Inject 3 sample news articles via the crawl pipeline
2. Verify articles stored in `news_articles` with sentiment scores
3. Verify aggregated sentiment in `market_sentiment`
4. Inject an article with extreme sentiment (>0.8) → verify alert triggered
5. Inject anomalous tick data → verify Isolation Forest detection

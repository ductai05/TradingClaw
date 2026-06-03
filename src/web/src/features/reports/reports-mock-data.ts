import type { PriceForecast, SentimentPoint, AnomalyEvent, SignalRecord } from "./types"

const now = Math.floor(Date.now() / 1000)

export const MOCK_FORECAST: PriceForecast[] = Array.from({ length: 30 }).map((_, i) => {
  const time = now - (30 - i) * 3600
  const basePrice = 65000 + (i * 150) + Math.sin(i) * 500
  return {
    time,
    price: i < 24 ? basePrice : 0, // only show actual price up to current time
    predictedPrice: basePrice + (i > 20 ? i * 20 : 0),
    upperBand: basePrice + 800 + (i * 10),
    lowerBand: basePrice - 800 - (i * 10),
  }
})

export const MOCK_SENTIMENT: SentimentPoint[] = Array.from({ length: 14 }).map((_, i) => {
  const time = now - (14 - i) * 86400 // Daily
  const score = Math.sin(i * 0.5) * 0.8 // varies -0.8 to 0.8
  return {
    time,
    score,
    label: score > 0.3 ? "Bullish" : score < -0.3 ? "Bearish" : "Neutral",
    fearGreedIndex: Math.floor(50 + score * 40)
  }
})

export const MOCK_ANOMALIES: AnomalyEvent[] = [
  { id: "a1", time: now - 3600 * 2, price: 68150, severity: "high", description: "Flash dump with 5x volume spike" },
  { id: "a2", time: now - 3600 * 24, price: 66200, severity: "medium", description: "Unusual order book imbalance detected" },
  { id: "a3", time: now - 3600 * 48, price: 64900, severity: "low", description: "Minor volatility spike" }
]

export const MOCK_SIGNALS: SignalRecord[] = [
  { id: "sig1", time: new Date(now * 1000 - 3600000).toISOString(), symbol: "BTCUSDT", type: "BUY", confidence: 0.82, model: "kronos-base", explanation: "RSI indicates oversold conditions and volume is increasing steadily. The MACD has just crossed the signal line upwards." },
  { id: "sig2", time: new Date(now * 1000 - 86400000).toISOString(), symbol: "BTCUSDT", type: "SELL", confidence: 0.75, model: "kronos-base", explanation: "Price reached a major resistance level at $68,000. Sentiment is overly greedy and momentum is slowing down." },
  { id: "sig3", time: new Date(now * 1000 - 172800000).toISOString(), symbol: "ETHUSDT", type: "BUY", confidence: 0.68, model: "kronos-base", explanation: "Strong support bounce at $3,400 with positive news sentiment detected across major crypto outlets." }
]

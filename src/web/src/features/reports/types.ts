export interface PriceForecast {
  time: number
  price: number
  predictedPrice: number
  upperBand: number
  lowerBand: number
}

export interface SentimentPoint {
  time: number
  score: number // -1 to 1
  label: "Bullish" | "Bearish" | "Neutral"
  fearGreedIndex: number // 0 to 100
}

export interface AnomalyEvent {
  id: string
  time: number
  price: number
  severity: "high" | "medium" | "low"
  description: string
}

export interface SignalRecord {
  id: string
  time: string
  symbol: string
  type: "BUY" | "SELL"
  confidence: number
  model: string
  explanation: string
}

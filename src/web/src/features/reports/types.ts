import type { MlUiState } from "@/features/ml/ml-api"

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
  status?: string
}

export type ReportPeriodValue = "this-week" | "last-week" | "this-month" | "custom"

export interface ReportPeriod {
  value: ReportPeriodValue
  label: string
  rangeLabel: string
  interval: string
  limit: number
}

export interface ReportPanelStatus {
  state: MlUiState
  message?: string | null
  modelName?: string | null
  modelVersion?: string | null
  generatedAt?: string | null
  advisory?: "not_trading_advice" | null
}

export interface ReportPanelData<T> {
  data: T[]
  status: ReportPanelStatus
}

export interface ReportPanelProps<T> {
  data: T[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
  periodLabel?: string
  status?: ReportPanelStatus
}

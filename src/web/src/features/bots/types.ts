export type BotWizardStep = "strategy" | "parameters" | "review" | "result"
export type BotStrategy = "trailing_stop" | "oco"
export type BotRiskLevel = "low" | "medium" | "high"
export type BotTimeframe = "1m" | "5m" | "15m" | "1h" | "4h" | "1d"

export interface BotDraft {
  allocation: string
  strategy: BotStrategy
  symbol: string
  entryPrice: string
  timeframe: BotTimeframe
  trailingDistance: string
  takeProfitPrice: string
  riskLevel: BotRiskLevel
  stopLossPrice: string
}

export interface BotSubmissionState {
  errorMessage: string | null
  simulationId: string | null
  status: "idle" | "pending" | "success" | "error"
}

export interface PriceLevel {
  label: string
  value: string
  tone: "entry" | "profit" | "risk"
}

export interface BotPerformance {
  alertCount: number
  lastTickAt: string | null
  status: string
}

export interface SimulationEvent {
  id: string
  label: string
  timestamp: string
  detail: string
}

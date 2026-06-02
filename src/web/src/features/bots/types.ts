export type BotWizardStep = "strategy" | "parameters" | "review" | "result"
export type BotStrategy = "trailing_stop" | "oco"

export interface BotDraft {
  strategy: BotStrategy
  symbol: string
  entryPrice: string
  trailingDistance: string
  takeProfitPrice: string
  stopLossPrice: string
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

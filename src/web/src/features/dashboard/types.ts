export type BotStatus = "running" | "triggered" | "stopped" | "unavailable"
export type AlertSeverity = "low" | "medium" | "high"
export type MarketCardState = "ready" | "empty" | "unavailable"

export interface PortfolioTrendPoint {
  label: string
  value: number
}

export interface PortfolioValueSummary {
  value: number | null
  changePercent: number | null
  trend: PortfolioTrendPoint[]
  unavailableReason?: string
}

export interface BotStatusSummary {
  status: BotStatus
  label: string
  count: number
}

export interface DashboardAlert {
  id: string
  symbol: string
  alertType: string
  severity: AlertSeverity
  price: number
  createdAt: string
}

export interface MarketOverview {
  symbol: string
  price: number | null
  changePercent: number | null
  points: number[]
  state: MarketCardState
}

export interface DashboardQuickAction {
  label: string
  to: string
  description: string
}

export interface DashboardSummary {
  portfolio: PortfolioValueSummary
  botStatuses: BotStatusSummary[]
  alerts: DashboardAlert[]
  markets: MarketOverview[]
  quickActions: DashboardQuickAction[]
  updatedAt: string | null
}

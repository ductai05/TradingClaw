export type BotStatus = "running" | "triggered" | "stopped" | "unavailable"
export type AlertSeverity = "low" | "medium" | "high"
export type MarketCardState = "ready" | "empty" | "unavailable"
export type DashboardAvailabilityState =
  | "available"
  | "empty"
  | "unavailable"
  | "stale"
  | "degraded"
export type DashboardComponentState = "connected" | "degraded" | "unavailable"

export interface PortfolioTrendPoint {
  label: string
  value: number
}

export interface CredentialPortfolioSummary {
  exchange: string
  state: DashboardAvailabilityState
  keyLabel?: string | null
  baseCurrency?: string
  totalValue: number | null
  absoluteChange?: number | null
  changePercent: number | null
  lastUpdatedAt?: string | null
  trend: PortfolioTrendPoint[]
  unavailableReason?: string
  message?: string | null
}

export interface PortfolioValueSummary {
  state?: DashboardAvailabilityState
  source?: string
  items?: CredentialPortfolioSummary[]
  value?: number | null
  absoluteChange?: number | null
  baseCurrency?: string
  changePercent?: number | null
  lastUpdatedAt?: string | null
  message?: string | null
  trend?: PortfolioTrendPoint[]
  unavailableReason?: string
}

export interface BotStatusSummary {
  status: BotStatus
  label: string
  count: number
}

export interface DashboardBotStatus {
  byStatus: Record<string, number>
  durable: boolean
  lastUpdatedAt: string
  message: string
  mode: "in_memory_simulation"
  source: "simulation_store"
  state: DashboardAvailabilityState
  statuses: BotStatusSummary[]
  totalSimulations: number
}

export interface DashboardAlert {
  id: string
  symbol: string
  alertType: string
  severity: AlertSeverity
  price: number
  createdAt: string
  mode?: string
  source?: string
}

export interface DashboardAlerts {
  alerts: DashboardAlert[]
  durable: boolean
  lastUpdatedAt: string
  limit: number
  message: string
  scope: "simulation_system_alerts"
  source: "simulation_store"
  state: DashboardAvailabilityState
  total: number
}

export interface MarketOverview {
  symbol: string
  price: number | null
  changePercent: number | null
  points: number[]
  state: MarketCardState
}

export interface DashboardUnavailableFeature {
  state: "unavailable"
  reason: string
  source: "not_implemented" | string
  message: string
}

export interface DashboardTicker {
  changePercent: number | null
  high24h: number | null
  low24h: number | null
  price: number | null
  symbol: string
  timestamp: string
  volume24h: number | null
}

export interface DashboardCandle {
  close: number
  high: number
  low: number
  open: number
  timestamp: string
  volume: number
}

export interface DashboardMarketTrend {
  candles: DashboardCandle[]
  interval: string
  lastUpdatedAt: string | null
  message?: string | null
  provider: "binance" | string
  source: string
  state: DashboardAvailabilityState
  symbol: string
  ticker: DashboardTicker | null
  unavailableReason?: string | null
  unsupported: Record<string, DashboardUnavailableFeature>
}

export interface DashboardSandboxOrder {
  accountMode: "sandbox" | string
  clientOrderId: string
  createdAt: string
  cumulativeQuoteQty: number | null
  executedQty: number | null
  fillsCount: number
  id: string
  origQty: number | null
  price: number | null
  side: string
  source: "binance_testnet" | string
  status: string
  symbol: string
  type: string
}

export interface DashboardRecentActivity {
  accountMode: "sandbox"
  lastUpdatedAt: string
  limit: number
  message?: string | null
  nextCursor?: string | null
  orders: DashboardSandboxOrder[]
  source: "binance_testnet"
  state: DashboardAvailabilityState
  unavailableReason?: string | null
}

export interface DashboardComponentStatus {
  message: string
  name: string
  source: string
  state: DashboardComponentState
}

export interface DashboardBackendStatus {
  checkedAt: string
  components: DashboardComponentStatus[]
  state: DashboardComponentState
  unsupported: Record<string, DashboardUnavailableFeature>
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

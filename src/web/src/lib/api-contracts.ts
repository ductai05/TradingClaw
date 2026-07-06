export const API_ENDPOINTS = {
  profile: "/profiles/me",
  credentials: "/credentials",
  marketData: "/market-data",
  monitorStatus: "/monitor/status",
  monitorAlerts: "/monitor/alerts",
  botSimulations: "/bots/simulations",
  tutorExplain: "/tutor/explain",
  tutorFeedback: "/tutor/feedback",
  sandboxBalances: "/balances",
  sandboxOrders: "/orders",
  dashboardPortfolio: "/dashboard/portfolio",
  dashboardPortfolioHistory: "/dashboard/portfolio/history",
  dashboardNews: "/dashboard/news",
  dashboardMarketTrend: "/dashboard/market-trend",
  dashboardBotStatus: "/dashboard/bot-status",
  dashboardAlerts: "/dashboard/alerts",
  dashboardRecentActivity: "/dashboard/recent-activity",
  dashboardStatus: "/dashboard/status",
  mlStatus: "/ml/status",
  mlKronosForecast: "/ml/kronos/forecast",
  mlFinbertSentiment: "/ml/finbert/sentiment",
  mlIsolationForestAnomaly: "/ml/isolation-forest/anomaly",
  mlHistoryRuns: "/ml/history/runs",
  mlKronosForecastHistory: "/ml/kronos/forecasts",
  mlFinbertSentimentHistory: "/ml/finbert/sentiment",
  mlIsolationForestAnomalyHistory: "/ml/isolation-forest/anomalies",
  mlRiskGuardEvaluate: "/ml/risk-guard/evaluate",
  psychologyLogs: "/psychology/logs",
  psychologyScore: "/psychology/score",
} as const

export type ExchangeConnectionStatus =
  | "unknown"
  | "connected"
  | "invalid"
  | "timeout"
  | "insufficient_permission"
  | "disabled"
  | "error"
  | "disconnected"
  | "pending"
export type RiskLevel = "low" | "medium" | "high"

export interface ProfileDto {
  id?: string
  email?: string
  full_name?: string
  fullName?: string
  avatar_url?: string
  avatarUrl?: string
  risk_level?: RiskLevel
  riskLevel?: RiskLevel
  investment_goal?: string
  investmentGoal?: string
  onboarding_completed?: boolean
  onboardingCompleted?: boolean
  user_state?: string
  userState?: string
  updated_at?: string
  updatedAt?: string
}

export interface CredentialDto {
  id: string
  provider?: string
  exchange?: string
  exchange_name?: string
  label?: string
  key_label?: string | null
  masked_value?: string
  maskedValue?: string
  status?: ExchangeConnectionStatus
  enabled?: boolean
  connection_status?: ExchangeConnectionStatus
  connectionStatus?: ExchangeConnectionStatus
  last_checked_at?: string | null
  lastCheckedAt?: string | null
  last_error_code?: string | null
  lastErrorCode?: string | null
  last_error_message?: string | null
  lastErrorMessage?: string | null
  capabilities?: Record<string, unknown>
  permissions?: string[]
  metadata?: Record<string, unknown>
  created_at?: string
  createdAt?: string
  updated_at?: string
  updatedAt?: string
}

export interface MonitorStatusDto {
  portfolio?: unknown
  active_bots?: unknown[]
  activeBots?: unknown[]
  updated_at?: string
  updatedAt?: string
}

export interface MonitorAlertDto {
  id: string
  severity?: "success" | "info" | "warning" | "critical"
  message: string
  source?: string
  created_at?: string
  createdAt?: string
}

export interface BotSimulationDto {
  id: string
  status: "pending" | "evaluating" | "completed" | "failed"
  strategy?: string
  symbol?: string
  risk_level?: RiskLevel
  riskLevel?: RiskLevel
  result?: unknown
}

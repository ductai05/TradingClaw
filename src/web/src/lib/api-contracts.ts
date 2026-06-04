export const API_ENDPOINTS = {
  profile: "/profiles/me",
  credentials: "/credentials",
  monitorStatus: "/monitor/status",
  monitorAlerts: "/monitor/alerts",
  botSimulations: "/bots/simulations",
  tutorExplain: "/tutor/explain",
  sandboxBalances: "/balances",
  sandboxOrders: "/orders",
  signals: "/signals",
  signalExplanation: (signalId: string) => `/signals/${signalId}/explanation`,
  signalOrderPreview: (signalId: string) => `/signals/${signalId}/order-preview`,
  latestNewsSummary: "/news/summaries/latest",
} as const

export type ExchangeConnectionStatus = "connected" | "disconnected" | "error" | "pending"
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

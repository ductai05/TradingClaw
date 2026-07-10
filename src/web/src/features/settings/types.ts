export type RiskLevel = "low" | "medium" | "high"
export type SettingsScreenState = "ready" | "loading" | "empty" | "unauthorized" | "validation" | "network"

export interface ProfileFormValues {
  fullName: string
  avatarUrl: string
  riskLevel: RiskLevel
}

export interface NotificationPreferences {
  emailAlerts: boolean
  pushAlerts: boolean
  tradeConfirmations: boolean
}

export interface CredentialDisplay {
  id: string
  label: string
  maskedValue: string
  updatedAt: string
}

export interface ExchangeStatus {
  id: string
  name: string
  status: "connected" | "disconnected" | "error"
}

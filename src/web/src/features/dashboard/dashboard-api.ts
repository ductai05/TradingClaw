import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import { statusFromError, type ProtectedWorkflowStatus } from "@/lib/protected-workflow-state"
import { MonitorAlertListSchema, MonitorStatusSchema } from "@/types/monitor"
import type { AlertSeverity, DashboardAlert, PortfolioValueSummary } from "./types"

export interface DashboardMonitorStatus {
  byStatus: Record<string, number>
  components: Record<string, string>
  portfolio: PortfolioValueSummary | null
  totalSimulations: number
  updatedAt: string
}

export interface DashboardMonitorAlerts {
  alerts: DashboardAlert[]
  limit: number
  total: number
}

function parseNumber(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function severityForAlert(alertType: string): AlertSeverity {
  const normalized = alertType.toLowerCase()
  if (normalized.includes("stop") || normalized.includes("risk")) return "high"
  if (normalized.includes("trigger") || normalized.includes("take")) return "medium"
  return "low"
}

function mapPortfolio(value: unknown): PortfolioValueSummary | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  const amount = record.value ?? record.total_value ?? record.totalValue
  const parsedValue = parseNumber(amount)
  if (!parsedValue) return null

  return {
    value: parsedValue,
    changePercent: parseNumber(record.change_percent ?? record.changePercent),
    trend: Array.isArray(record.trend)
      ? record.trend
          .map((point, index) => {
            if (!point || typeof point !== "object") return null
            const trendPoint = point as Record<string, unknown>
            return {
              label: String(trendPoint.label ?? index),
              value: parseNumber(trendPoint.value),
            }
          })
          .filter((point): point is { label: string; value: number } => Boolean(point))
      : [],
  }
}

export function mapMonitorStatusDto(raw: unknown): DashboardMonitorStatus {
  const parsed = MonitorStatusSchema.parse(raw)
  const rawRecord = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}

  return {
    byStatus: parsed.by_status,
    components: parsed.components,
    portfolio: mapPortfolio(rawRecord.portfolio),
    totalSimulations: parsed.total_simulations,
    updatedAt: parsed.timestamp,
  }
}

export function mapMonitorAlertsDto(raw: unknown): DashboardMonitorAlerts {
  const parsed = MonitorAlertListSchema.parse(raw)

  return {
    alerts: parsed.alerts.map((alert) => ({
      alertType: alert.alert_type.replaceAll("_", " "),
      createdAt: alert.created_at,
      id: alert.alert_id,
      price: parseNumber(alert.trigger_price),
      severity: severityForAlert(alert.alert_type),
      symbol: alert.tick.symbol,
    })),
    limit: parsed.limit,
    total: parsed.total,
  }
}

export function mapDashboardErrorStatus(
  error: NormalizedApiError | Error,
): ProtectedWorkflowStatus {
  return statusFromError(error)
}

export async function getMonitorStatus() {
  const raw = await api.get<unknown>(API_ENDPOINTS.monitorStatus)
  return mapMonitorStatusDto(raw)
}

export async function getMonitorAlerts(limit = 5) {
  const raw = await api.get<unknown>(API_ENDPOINTS.monitorAlerts, { params: { limit } })
  return mapMonitorAlertsDto(raw)
}

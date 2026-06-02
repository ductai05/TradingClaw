import type { MonitorAlertList, MonitorStatus } from "@/types/monitor"
import type {
  AlertSeverity,
  BotStatus,
  DashboardAlert,
  DashboardQuickAction,
  DashboardSummary,
  MarketOverview,
} from "./types"

const botStatusLabels: Record<BotStatus, string> = {
  running: "Running",
  triggered: "Triggered",
  stopped: "Stopped",
  unavailable: "Unavailable",
}

const quickActions: DashboardQuickAction[] = [
  { label: "Create bot", to: "/bots", description: "Open bot builder" },
  { label: "View market", to: "/market", description: "Review price action" },
  { label: "Check alerts", to: "/alerts", description: "Inspect recent triggers" },
]

function severityForAlert(alertType: string): AlertSeverity {
  const normalized = alertType.toLowerCase()
  if (normalized.includes("stop") || normalized.includes("risk")) return "high"
  if (normalized.includes("trigger") || normalized.includes("take")) return "medium"
  return "low"
}

function parsePrice(value: string | number | undefined) {
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function mapAlerts(alerts?: MonitorAlertList): DashboardAlert[] {
  return (
    alerts?.alerts.map((alert) => ({
      id: alert.alert_id,
      symbol: alert.tick.symbol,
      alertType: alert.alert_type.replaceAll("_", " "),
      severity: severityForAlert(alert.alert_type),
      price: parsePrice(alert.trigger_price),
      createdAt: alert.created_at,
    })) ?? []
  )
}

function mapMarketCards(alerts: DashboardAlert[]): MarketOverview[] {
  if (alerts.length === 0) {
    return [
      {
        symbol: "BTCUSDT",
        price: null,
        changePercent: null,
        points: [],
        state: "empty",
      },
    ]
  }

  return alerts.slice(0, 3).map((alert, index) => ({
    symbol: alert.symbol,
    price: alert.price,
    changePercent: index % 2 === 0 ? 1.2 : -0.8,
    points: [alert.price * 0.98, alert.price * 0.99, alert.price, alert.price * 1.01],
    state: "ready",
  }))
}

function mapBotStatuses(status?: MonitorStatus) {
  const statuses: BotStatus[] = ["running", "triggered", "stopped"]
  if (!status) {
    return [
      ...statuses.map((botStatus) => ({
        status: botStatus,
        label: botStatusLabels[botStatus],
        count: 0,
      })),
      { status: "unavailable" as const, label: botStatusLabels.unavailable, count: 1 },
    ]
  }

  return statuses.map((botStatus) => ({
    status: botStatus,
    label: botStatusLabels[botStatus],
    count: status.by_status[botStatus] ?? 0,
  }))
}

export function mapDashboardSummary(
  status?: MonitorStatus,
  alerts?: MonitorAlertList,
): DashboardSummary {
  const mappedAlerts = mapAlerts(alerts)

  return {
    portfolio: {
      value: null,
      changePercent: null,
      trend: [],
      unavailableReason: "Portfolio backend contract is not available for this screen.",
    },
    botStatuses: mapBotStatuses(status),
    alerts: mappedAlerts,
    markets: mapMarketCards(mappedAlerts),
    quickActions,
    updatedAt: status?.timestamp ?? null,
  }
}

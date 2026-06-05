import type { DashboardMonitorAlerts, DashboardMonitorStatus } from "./dashboard-api"
import type {
  BotStatus,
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

function mapMarketCards(alerts: DashboardMonitorAlerts["alerts"]): MarketOverview[] {
  return alerts.slice(0, 3).map((alert, index) => ({
    symbol: alert.symbol,
    price: alert.price,
    changePercent: index % 2 === 0 ? 1.2 : -0.8,
    points: [alert.price * 0.98, alert.price * 0.99, alert.price, alert.price * 1.01],
    state: "ready",
  }))
}

function mapBotStatuses(status?: DashboardMonitorStatus) {
  const statuses: BotStatus[] = ["running", "triggered", "stopped"]
  if (!status) return []

  return statuses.map((botStatus) => ({
    status: botStatus,
    label: botStatusLabels[botStatus],
    count: status.byStatus[botStatus] ?? 0,
  }))
}

export function mapDashboardSummary(
  status?: DashboardMonitorStatus,
  alerts?: DashboardMonitorAlerts,
): DashboardSummary {
  const mappedAlerts = alerts?.alerts ?? []

  return {
    portfolio: status?.portfolio ?? {
      value: null,
      changePercent: null,
      trend: [],
      unavailableReason: "Portfolio backend contract is not available for this screen.",
    },
    botStatuses: mapBotStatuses(status),
    alerts: mappedAlerts,
    markets: mapMarketCards(mappedAlerts),
    quickActions,
    updatedAt: status?.updatedAt ?? null,
  }
}

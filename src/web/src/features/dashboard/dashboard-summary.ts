import type {
  DashboardAlert,
  DashboardAlerts,
  DashboardBotStatus,
  DashboardMarketTrend,
  DashboardSummary,
  MarketOverview,
  PortfolioValueSummary,
} from "./types"

const quickActions = [
  { label: "Create bot", to: "/bots", description: "Open bot builder" },
  { label: "View market", to: "/market", description: "Review price action" },
  { label: "Check alerts", to: "/alerts", description: "Inspect recent triggers" },
]

function mapMarketCards(alerts: DashboardAlert[]): MarketOverview[] {
  return alerts.slice(0, 3).map((alert, index) => ({
    symbol: alert.symbol,
    price: alert.price,
    changePercent: index % 2 === 0 ? 1.2 : -0.8,
    points: [alert.price * 0.98, alert.price * 0.99, alert.price, alert.price * 1.01],
    state: "ready",
  }))
}

export function mapDashboardSummary(
  portfolio?: PortfolioValueSummary,
  botStatus?: DashboardBotStatus,
  alerts?: DashboardAlerts,
  marketTrend?: DashboardMarketTrend | null,
): DashboardSummary {
  const mappedAlerts = alerts?.alerts ?? []

  return {
    portfolio: portfolio ?? {
      state: "unavailable",
      value: null,
      changePercent: null,
      trend: [],
      unavailableReason: "Portfolio snapshots are unavailable because no snapshot writer has produced user-owned values yet.",
    },
    botStatuses: botStatus?.statuses ?? [],
    alerts: mappedAlerts,
    markets: mapMarketCards(mappedAlerts),
    quickActions,
    updatedAt: portfolio?.lastUpdatedAt ?? botStatus?.lastUpdatedAt ?? alerts?.lastUpdatedAt ?? marketTrend?.lastUpdatedAt ?? null,
  }
}

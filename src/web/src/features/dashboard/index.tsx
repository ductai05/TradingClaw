import { PageHeader } from '@/components/shared/page-header'
import { MarketOverview } from './components/market-overview'
import { PortfolioValueCard } from './components/portfolio-value-card'
import { MarketTrend } from './components/market-trend'
import { RecentAlertsTimeline } from './components/recent-alerts-timeline'
import { mapDashboardSummary } from './dashboard-summary'
import {
  useDashboardAlerts,
  useDashboardBotStatus,
  useDashboardMarketTrend,
  useDashboardPortfolio,
  useDashboardPortfolioHistory,
} from "./hooks/use-dashboard-data"
import { useSandboxBalances } from "../market/hooks/use-sandbox"
import type { PortfolioValueSummary } from './types'

function errorOrNull(query: { isError: boolean; error: Error | null }) {
  return query.isError ? query.error : null
}

function historyFallback(error: Error): PortfolioValueSummary {
  return {
    changePercent: null,
    state: "unavailable",
    trend: [],
    unavailableReason: error.message,
    value: null,
  }
}

export default function Dashboard() {
  const portfolio = useDashboardPortfolio()
  const portfolioHistory = useDashboardPortfolioHistory(30)
  const botStatus = useDashboardBotStatus()
  const alerts = useDashboardAlerts(5)
  const marketTrend = useDashboardMarketTrend("BTCUSDT", "1h", 48)
  const sandboxBalances = useSandboxBalances()

  const summary = mapDashboardSummary(
    portfolio.data,
    botStatus.data,
    alerts.data,
    marketTrend.data,
  )

  const portfolioError = errorOrNull(portfolio)
  const alertsError = errorOrNull(alerts)
  const portfolioHistoryData = portfolioHistory.isError
    ? historyFallback(portfolioHistory.error)
    : portfolioHistory.data

  return (
    <div className="space-y-5 pb-2">
      <PageHeader title="Dashboard" subtitle="Portfolio, bot, alert, and market overview" />
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-4">
        {/* Row 1 */}
        <div className="min-w-0 lg:col-span-1">
          <PortfolioValueCard
            portfolioError={portfolioError}
            portfolioHistoryError={errorOrNull(portfolioHistory)}
            balancesError={errorOrNull(sandboxBalances)}
            portfolioLoading={portfolio.isLoading}
            portfolioHistoryLoading={portfolioHistory.isLoading}
            balancesLoading={sandboxBalances.isLoading}
            portfolioSummary={portfolio.data}
            portfolioHistory={portfolioHistoryData}
            balances={sandboxBalances.data}
            onRetry={() => {
              void portfolio.refetch()
              void portfolioHistory.refetch()
              void sandboxBalances.refetch()
            }}
          />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <MarketTrend />
        </div>

        {/* Row 2 */}
        <div className="min-w-0 lg:col-span-2">
          <RecentAlertsTimeline
            alerts={summary.alerts}
            error={alertsError}
            loading={alerts.isLoading}
            onRetry={() => void alerts.refetch()}
          />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <MarketOverview />
        </div>
      </div>
    </div>
  )
}

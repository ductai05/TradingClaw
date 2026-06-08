import { PageHeader } from '@/components/shared/page-header'
import { MarketOverview } from './components/market-overview'
import { PortfolioSummaryBar } from './components/portfolio-summary-bar'
import { PortfolioValueCard } from './components/portfolio-value-card'
import { MarketTrend } from './components/market-trend'
import { RecentAlertsTimeline } from './components/recent-alerts-timeline'
import { MlGatewayStatusCard } from '@/features/ml/components/ml-gateway-status-card'
import { mapDashboardSummary } from './dashboard-summary'
import {
  useDashboardAlerts,
  useDashboardBotStatus,
  useDashboardMarketTrend,
  useDashboardPortfolio,
  useDashboardPortfolioHistory,
} from "./hooks/use-dashboard-data"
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
      <PortfolioSummaryBar
        error={portfolioError}
        loading={portfolio.isLoading}
        onRetry={() => void portfolio.refetch()}
        summary={summary.portfolio}
        updatedAt={summary.updatedAt}
      />
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-4">
        {/* Row 1 */}
        <div className="min-w-0 lg:col-span-1">
          <PortfolioValueCard
            error={portfolioError}
            loading={portfolio.isLoading || portfolioHistory.isLoading}
            onRetry={() => {
              void portfolio.refetch()
              void portfolioHistory.refetch()
            }}
            summary={portfolioHistoryData}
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
        <div className="min-w-0 lg:col-span-1">
          <MlGatewayStatusCard />
        </div>
        <div className="min-w-0 lg:col-span-1">
          <MarketOverview />
        </div>
      </div>
    </div>
  )
}

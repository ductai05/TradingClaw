import { PageHeader } from '@/components/shared/page-header'
import { ActiveBotsGrid } from './components/active-bots-grid'
import { MarketOverview } from './components/market-overview'
import { PortfolioSummaryBar } from './components/portfolio-summary-bar'
import { PortfolioValueCard } from './components/portfolio-value-card'
import { MarketTrend } from './components/market-trend'
import { RecentAlertsTimeline } from './components/recent-alerts-timeline'
import { mapDashboardSummary } from './dashboard-summary'
import { useMonitorStatus, useRecentMonitorAlerts } from './hooks/use-dashboard-data'

export default function Dashboard() {
  const monitorStatus = useMonitorStatus()
  const monitorAlerts = useRecentMonitorAlerts(5)
  const summary = mapDashboardSummary(monitorStatus.data, monitorAlerts.data)
  const monitorStatusError = monitorStatus.isError ? monitorStatus.error : null
  const monitorAlertsError = monitorAlerts.isError ? monitorAlerts.error : null

  return (
    <div className="space-y-5 pb-2">
      <PageHeader title="Dashboard" subtitle="Portfolio, bot, alert, and market overview" />
      <PortfolioSummaryBar
        error={monitorStatusError}
        loading={monitorStatus.isLoading}
        onRetry={() => void monitorStatus.refetch()}
        summary={summary.portfolio}
        updatedAt={summary.updatedAt}
      />
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-4">
        {/* Row 1 */}
        <div className="min-w-0 lg:col-span-1">
          <PortfolioValueCard
            error={monitorStatusError}
            loading={monitorStatus.isLoading}
            onRetry={() => void monitorStatus.refetch()}
            summary={summary.portfolio}
          />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <MarketTrend />
        </div>

        {/* Row 2 */}
        <div className="min-w-0 lg:col-span-1">
          <ActiveBotsGrid
            error={monitorStatusError}
            loading={monitorStatus.isLoading}
            onRetry={() => void monitorStatus.refetch()}
            statuses={summary.botStatuses}
          />
        </div>
        <div className="min-w-0 lg:col-span-1">
          <RecentAlertsTimeline
            alerts={summary.alerts}
            error={monitorAlertsError}
            loading={monitorAlerts.isLoading}
            onRetry={() => void monitorAlerts.refetch()}
          />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <MarketOverview />
        </div>
      </div>
    </div>
  )
}

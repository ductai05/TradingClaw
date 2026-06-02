import { PageHeader } from '@/components/shared/page-header'
import { ErrorState } from '@/components/shared/error-state'
import { ActiveBotsGrid } from './components/active-bots-grid'
import { DashboardQuickActions } from './components/dashboard-quick-actions'
import { MarketOverviewCard } from './components/market-overview-card'
import { PortfolioValueCard } from './components/portfolio-value-card'
import { RecentAlertsTimeline } from './components/recent-alerts-timeline'
import { mapDashboardSummary } from './dashboard-summary'
import { useMonitorStatus, useRecentMonitorAlerts } from './hooks/use-forecast'

export default function Dashboard() {
  const monitorStatus = useMonitorStatus()
  const monitorAlerts = useRecentMonitorAlerts(5)
  const summary = mapDashboardSummary(monitorStatus.data, monitorAlerts.data)
  const hasError = monitorStatus.isError || monitorAlerts.isError

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" subtitle="Portfolio, bot, alert, and market overview" />
      {hasError ? (
        <ErrorState
          error={monitorStatus.error ?? monitorAlerts.error}
          title="Dashboard data unavailable"
          onRetry={() => {
            void monitorStatus.refetch()
            void monitorAlerts.refetch()
          }}
        />
      ) : null}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <div className="xl:col-span-2">
          <PortfolioValueCard
            loading={monitorStatus.isLoading || monitorAlerts.isLoading}
            summary={summary.portfolio}
          />
        </div>
        <ActiveBotsGrid loading={monitorStatus.isLoading} statuses={summary.botStatuses} />
        <DashboardQuickActions actions={summary.quickActions} />
        <div className="xl:col-span-2">
          <RecentAlertsTimeline loading={monitorAlerts.isLoading} alerts={summary.alerts} />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:col-span-2">
          {summary.markets.slice(0, 2).map((market) => (
            <MarketOverviewCard
              key={market.symbol}
              loading={monitorAlerts.isLoading}
              market={market}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

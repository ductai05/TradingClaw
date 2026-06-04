import { PageHeader } from '@/components/shared/page-header'
import { ActiveBotsGrid } from './components/active-bots-grid'
import { DashboardQuickActions } from './components/dashboard-quick-actions'
import { MarketOverviewCard } from './components/market-overview-card'
import { PortfolioSummaryBar } from './components/portfolio-summary-bar'
import { PortfolioValueCard } from './components/portfolio-value-card'
import { DashboardChartCard } from './components/dashboard-chart-card'
import { AiForecastCard } from './components/ai-forecast-card'
import { MorningBriefingCard } from './components/morning-briefing-card'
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
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-4">
        <div className="min-w-0 xl:col-span-2">
          <PortfolioValueCard
            error={monitorStatusError}
            loading={monitorStatus.isLoading}
            onRetry={() => void monitorStatus.refetch()}
            summary={summary.portfolio}
          />
        </div>
        <ActiveBotsGrid
          error={monitorStatusError}
          loading={monitorStatus.isLoading}
          onRetry={() => void monitorStatus.refetch()}
          statuses={summary.botStatuses}
        />
        <DashboardQuickActions actions={summary.quickActions} />
        <DashboardChartCard />
        <AiForecastCard />
        <MorningBriefingCard />
        <div className="min-w-0 xl:col-span-2">
          <RecentAlertsTimeline
            alerts={summary.alerts}
            error={monitorAlertsError}
            loading={monitorAlerts.isLoading}
            onRetry={() => void monitorAlerts.refetch()}
          />
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:col-span-2">
          {summary.markets.slice(0, 2).length > 0 ? (
            summary.markets.slice(0, 2).map((market) => (
              <MarketOverviewCard
                key={market.symbol}
                loading={monitorAlerts.isLoading}
                market={market}
              />
            ))
          ) : (
            <MarketOverviewCard loading={monitorAlerts.isLoading} />
          )}
        </div>
      </div>
    </div>
  )
}

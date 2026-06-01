import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Bell } from 'lucide-react'
import { useRecentMonitorAlerts } from '../hooks/use-forecast'

export function FearGreedWidget() {
  const { data, error, isError, isLoading, refetch } = useRecentMonitorAlerts(5)

  if (isLoading) {
    return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  }
  if (isError) {
    return <ErrorState error={error} title="Recent alerts unavailable" onRetry={() => void refetch()} />
  }
  if (!data) return null

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Bell className="h-4 w-4 text-primary" />
          Recent Alerts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No simulation alerts have been emitted yet.</p>
        ) : (
          data.alerts.map((alert) => (
            <div key={alert.alert_id} className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-sm font-medium">{alert.tick.symbol}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {alert.alert_type.replaceAll('_', ' ')} at {alert.trigger_price}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {new Date(alert.created_at).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

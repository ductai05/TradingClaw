import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Activity, Server } from 'lucide-react'
import { useMonitorStatus } from '../hooks/use-forecast'

export function AiForecastCard() {
  const { data, error, isError, isLoading, refetch } = useMonitorStatus()

  if (isLoading) {
    return <Card className="p-6 flex justify-center"><LoadingSpinner /></Card>
  }
  if (isError) {
    return <ErrorState error={error} title="Monitor status unavailable" onRetry={() => void refetch()} />
  }
  if (!data) return null

  const statuses = [
    ['Running', data.by_status.running ?? 0],
    ['Triggered', data.by_status.triggered ?? 0],
    ['Stopped', data.by_status.stopped ?? 0],
  ] as const

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Server className="h-4 w-4 text-primary" />
          Monitor Status
        </CardTitle>
        <Badge className="border bg-green-500/15 text-green-400 border-green-500/30">
          {data.components.backend ?? 'unknown'}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end gap-3">
          <span className="text-4xl font-bold tabular-nums">{data.total_simulations}</span>
          <span className="pb-1 text-sm text-muted-foreground">simulations tracked</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {statuses.map(([label, value]) => (
            <div key={label} className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {Object.entries(data.components).map(([name, status]) => (
            <div key={name} className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Activity className="h-3.5 w-3.5" />
                {name.replaceAll('_', ' ')}
              </span>
              <span className="font-medium text-foreground">{status}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Updated {new Date(data.timestamp).toLocaleString()}
        </p>
      </CardContent>
    </Card>
  )
}

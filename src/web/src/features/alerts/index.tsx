import { useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Card, CardContent } from '@/components/ui/card'
import { summarizeAlert } from '@/lib/api-mappers'
import { Bell } from 'lucide-react'
import { AlertLimitControls } from './components/alert-limit-controls'
import { useAlerts } from './hooks/use-alerts'

export default function Alerts() {
  const [limit, setLimit] = useState(50)
  const { data, error, isError, isLoading, refetch } = useAlerts(limit)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader title="Alerts" subtitle="Backend monitor alerts from simulation triggers" />
        <AlertLimitControls limit={limit} onLimitChange={setLimit} />
      </div>

      {isLoading && <div className="flex justify-center py-20"><LoadingSpinner /></div>}
      {isError && <ErrorState error={error} title="Alerts unavailable" onRetry={() => void refetch()} />}
      {!isLoading && !isError && data?.alerts.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No alerts emitted"
          description="Simulation alerts will appear here after a trailing stop or OCO trigger."
        />
      )}
      {!isLoading && !isError && data && data.alerts.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Showing {data.alerts.length} of {data.total} alerts
          </p>
          {data.alerts.map((alert) => (
            <Card key={alert.alert_id}>
              <CardContent className="py-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-medium">{summarizeAlert(alert)}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Simulation {alert.simulation_id}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

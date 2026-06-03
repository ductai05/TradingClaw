import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { summarizeAlert } from '@/lib/api-mappers'
import { Bell, GraduationCap, Loader2 } from 'lucide-react'
import { AlertLimitControls } from './components/alert-limit-controls'
import { useAlerts } from './hooks/use-alerts'
import { notifyRealtimeAlert } from '@/components/shared/toast-events'
import { explainAlert } from './tutor-api'
import type { TutorExplanation } from './types'
import type { AlertRecord } from '@/types/alerts'

function AlertCard({ alert }: { alert: AlertRecord }) {
  const [explanation, setExplanation] = useState<TutorExplanation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [expanded, setExpanded] = useState(false)

  async function handleExplain() {
    if (expanded) {
      setExpanded(false)
      return
    }
    
    if (explanation) {
      setExpanded(true)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const data = await explainAlert(alert.alert_id, alert.simulation_id)
      setExplanation(data)
      setExpanded(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Unable to load explanation."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="flex-1">
            <p className="font-medium">{summarizeAlert(alert)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Simulation {alert.simulation_id}
            </p>
          </div>
          
          <div className="flex flex-col items-end gap-2 shrink-0">
            <p className="text-sm text-muted-foreground">
              {new Date(alert.created_at).toLocaleString()}
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleExplain}
              disabled={loading}
              className="gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4 text-primary" />}
              {expanded ? "Hide Explanation" : "Explain"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm rounded-md">
            Failed to load explanation: {error.message}
          </div>
        )}

        {expanded && explanation && (
          <div className="mt-4 p-4 bg-muted/30 border border-border rounded-lg animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start gap-3">
              <GraduationCap className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-3 flex-1">
                <div>
                  <h4 className="text-sm font-semibold mb-1">Tutor Analysis</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{explanation.explanation}</p>
                </div>
                {explanation.recommendations.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-1">Recommendations</h4>
                    <ul className="list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                      {explanation.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function Alerts() {
  const [limit, setLimit] = useState(50)
  const latestAlertId = useRef<string | null>(null)
  const { data, error, isError, isLoading, refetch } = useAlerts(limit)

  useEffect(() => {
    const newest = data?.alerts[0]
    if (!newest) return
    if (!latestAlertId.current) {
      latestAlertId.current = newest.alert_id
      return
    }
    if (latestAlertId.current !== newest.alert_id) {
      latestAlertId.current = newest.alert_id
      notifyRealtimeAlert(summarizeAlert(newest))
    }
  }, [data])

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
            <AlertCard key={alert.alert_id} alert={alert} />
          ))}
        </div>
      )}
    </div>
  )
}

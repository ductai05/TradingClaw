import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FilterBar } from '@/components/shared/filter-bar'
import { StatusBadge, type StatusBadgeStatus } from '@/components/shared/status-badge'
import { summarizeAlert } from '@/lib/api-mappers'
import { Bell, CheckCircle2, GraduationCap, Loader2, Trash2 } from 'lucide-react'
import { AlertLimitControls } from './components/alert-limit-controls'
import { useAlerts } from './hooks/use-alerts'
import { notifyRealtimeAlert } from '@/components/shared/toast-events'
import { explainAlert } from './tutor-api'
import type { TutorExplanation } from './types'
import type { AlertRecord } from '@/types/alerts'

const allValue = "all"
const pageSize = 5

type AlertSeverity = Extract<StatusBadgeStatus, "critical" | "warning" | "info">

function metadataString(alert: AlertRecord, key: string) {
  const value = alert.metadata[key]
  return typeof value === "string" ? value : null
}

function getAlertSeverity(alert: AlertRecord): AlertSeverity {
  const severity = metadataString(alert, "severity")
  if (severity === "critical" || severity === "warning" || severity === "info") return severity
  if (alert.alert_type.toLowerCase().includes("critical")) return "critical"
  if (alert.alert_type.toLowerCase().includes("risk")) return "warning"
  return "info"
}

function alertDate(alert: AlertRecord) {
  return alert.created_at.slice(0, 10)
}

function labelFromValue(value: string) {
  return value.replaceAll("_", " ")
}

function unique(values: string[]) {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))
}

function AlertStatsBar({
  criticalCount,
  totalCount,
  unreadCount,
}: {
  criticalCount: number
  totalCount: number
  unreadCount: number
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        { label: "Total alerts", value: totalCount },
        { label: "Unread", value: unreadCount },
        { label: "Critical", value: criticalCount },
      ].map((stat) => (
        <Card className="border border-glass-border bg-card/80" key={stat.label}>
          <CardContent aria-label={`${stat.label}: ${stat.value}`} className="py-3">
            <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function AlertCard({ alert, unread }: { alert: AlertRecord; unread: boolean }) {
  const [explanation, setExplanation] = useState<TutorExplanation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [expanded, setExpanded] = useState(false)
  const severity = getAlertSeverity(alert)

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
    <Card className="border border-glass-border bg-card/80">
      <CardContent className="py-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={severity} />
              {unread ? <StatusBadge status="success" label="Unread" /> : <StatusBadge status="neutral" label="Read" />}
            </div>
            <p className="mt-2 font-medium">{summarizeAlert(alert)}</p>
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
                {(explanation.recommendations?.length ?? 0) > 0 && (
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
  const [typeFilter, setTypeFilter] = useState(allValue)
  const [severityFilter, setSeverityFilter] = useState(allValue)
  const [symbolFilter, setSymbolFilter] = useState(allValue)
  const [dateFilter, setDateFilter] = useState(allValue)
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set())
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(() => new Set())
  const [page, setPage] = useState(1)
  const latestAlertId = useRef<string | null>(null)
  const { data, error, isError, isLoading, refetch } = useAlerts(limit)
  const alerts = useMemo(() => data?.alerts ?? [], [data?.alerts])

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

  const activeAlerts = useMemo(
    () => alerts.filter((alert) => !dismissedIds.has(alert.alert_id)),
    [alerts, dismissedIds],
  )
  const types = unique(activeAlerts.map((alert) => alert.alert_type))
  const severities = unique(activeAlerts.map(getAlertSeverity))
  const symbols = unique(activeAlerts.map((alert) => alert.tick.symbol))
  const dates = unique(activeAlerts.map(alertDate))
  const filteredAlerts = activeAlerts.filter((alert) => {
    const matchesType = typeFilter === allValue || alert.alert_type === typeFilter
    const matchesSeverity = severityFilter === allValue || getAlertSeverity(alert) === severityFilter
    const matchesSymbol = symbolFilter === allValue || alert.tick.symbol === symbolFilter
    const matchesDate = dateFilter === allValue || alertDate(alert) === dateFilter
    return matchesType && matchesSeverity && matchesSymbol && matchesDate
  })
  const unreadCount = activeAlerts.filter((alert) => !acknowledgedIds.has(alert.alert_id)).length
  const criticalCount = activeAlerts.filter((alert) => getAlertSeverity(alert) === "critical").length
  const pageCount = Math.max(1, Math.ceil(filteredAlerts.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const paginatedAlerts = filteredAlerts.slice((safePage - 1) * pageSize, safePage * pageSize)

  function changeFilter(setFilter: (value: string) => void, value: string) {
    setFilter(value)
    setPage(1)
  }

  function clearFilters() {
    setTypeFilter(allValue)
    setSeverityFilter(allValue)
    setSymbolFilter(allValue)
    setDateFilter(allValue)
    setPage(1)
  }

  function acknowledgeVisible() {
    setAcknowledgedIds((current) => {
      const next = new Set(current)
      filteredAlerts.forEach((alert) => next.add(alert.alert_id))
      return next
    })
  }

  function dismissVisible() {
    setDismissedIds((current) => {
      const next = new Set(current)
      filteredAlerts.forEach((alert) => next.add(alert.alert_id))
      return next
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader title="Alerts" subtitle="Backend monitor alerts from simulation triggers" />
        <AlertLimitControls limit={limit} onLimitChange={setLimit} />
      </div>

      {isLoading && <div className="flex justify-center py-20"><LoadingSpinner /></div>}
      {isError && <ErrorState error={error} title="Alerts unavailable" onRetry={() => void refetch()} />}
      {!isLoading && !isError && alerts.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No alerts emitted"
          description="Simulation alerts will appear here after a trailing stop or OCO trigger."
        />
      )}
      {!isLoading && !isError && alerts.length > 0 && (
        <>
          <AlertStatsBar
            criticalCount={criticalCount}
            totalCount={activeAlerts.length}
            unreadCount={unreadCount}
          />

          <FilterBar
            filters={[
              {
                label: "Type",
                value: typeFilter,
                onChange: (value) => changeFilter(setTypeFilter, value),
                options: [
                  { label: "All types", value: allValue },
                  ...types.map((type) => ({ label: labelFromValue(type), value: type })),
                ],
              },
              {
                label: "Severity",
                value: severityFilter,
                onChange: (value) => changeFilter(setSeverityFilter, value),
                options: [
                  { label: "All severities", value: allValue },
                  ...severities.map((severity) => ({ label: labelFromValue(severity), value: severity })),
                ],
              },
              {
                label: "Symbol",
                value: symbolFilter,
                onChange: (value) => changeFilter(setSymbolFilter, value),
                options: [
                  { label: "All symbols", value: allValue },
                  ...symbols.map((symbol) => ({ label: symbol, value: symbol })),
                ],
              },
              {
                label: "Date",
                value: dateFilter,
                onChange: (value) => changeFilter(setDateFilter, value),
                options: [
                  { label: "All dates", value: allValue },
                  ...dates.map((date) => ({ label: date, value: date })),
                ],
              },
            ]}
            onClear={clearFilters}
          />

          <div className="flex flex-wrap gap-2">
            <Button className="gap-2" onClick={acknowledgeVisible} type="button" variant="outline">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Acknowledge all
            </Button>
            <Button className="gap-2" onClick={dismissVisible} type="button" variant="outline">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Dismiss all
            </Button>
          </div>

          {filteredAlerts.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No alerts match your filters"
              description="Clear filters or wait for new simulation alerts."
            />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Showing {paginatedAlerts.length} of {filteredAlerts.length} alerts
              </p>
              {paginatedAlerts.map((alert) => (
                <AlertCard key={alert.alert_id} alert={alert} unread={!acknowledgedIds.has(alert.alert_id)} />
              ))}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">Page {safePage} of {pageCount}</p>
                <div className="flex gap-2">
                  <Button
                    aria-label="Previous page"
                    disabled={safePage === 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    type="button"
                    variant="outline"
                  >
                    Previous
                  </Button>
                  <Button
                    aria-label="Next page"
                    disabled={safePage === pageCount}
                    onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                    type="button"
                    variant="outline"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

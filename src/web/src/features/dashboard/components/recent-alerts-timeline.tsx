import { useEffect, useRef } from "react"
import { Bell, Circle, ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { notifyDashboardAlert } from "@/components/shared/toast-events"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { NormalizedApiError } from "@/lib/api-errors"
import { cn } from "@/lib/utils"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { AlertSeverity, DashboardAlert } from "../types"

interface RecentAlertsTimelineProps {
  alerts?: DashboardAlert[]
  error?: NormalizedApiError | Error | null
  loading?: boolean
  onRetry?: () => void
}

const severityStyles: Record<AlertSeverity, string> = {
  low: "text-sky-600 dark:text-sky-300",
  medium: "text-amber-600 dark:text-amber-300",
  high: "text-rose-600 dark:text-rose-300",
}

export function RecentAlertsTimeline({
  alerts = [],
  error,
  loading,
  onRetry,
}: RecentAlertsTimelineProps) {
  const notifiedAlerts = useRef<Set<string>>(new Set())

  useEffect(() => {
    for (const alert of alerts) {
      if (notifiedAlerts.current.has(alert.id)) continue
      notifiedAlerts.current.add(alert.id)
      notifyDashboardAlert(`${alert.symbol} ${alert.alertType}`)
    }
  }, [alerts])

  if (loading) {
    return (
      <Card className="h-full flex flex-col shadow-sm border-glass-border overflow-hidden">
        <CardHeader>
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="flex-1 space-y-3 p-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    const status = mapDashboardErrorStatus(error)
    return (
      <ProtectedWorkflowState
        description={error.message}
        onRetry={status === "network-error" ? onRetry : undefined}
        status={status === "loading" || status === "ready" ? "error" : status}
        title={
          status === "unauthorized"
            ? "Dashboard alerts require authentication"
            : "Dashboard alerts unavailable"
        }
      />
    )
  }

  return (
    <Card className="h-full flex flex-col shadow-sm border-glass-border overflow-hidden">
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Bell className="h-4 w-4 text-primary" />
          Recent Alerts
        </CardTitle>
        <Link 
          to="/alerts"
          className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
        >
          View Alerts
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className={cn("flex-1 p-4", alerts.length === 0 ? "flex items-center justify-center" : "flex flex-col justify-start")}>
        {alerts.length === 0 ? (
          <div className="w-full flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground justify-center text-center">
            No simulation or system alerts received.
          </div>
        ) : (
          <ol className="space-y-3">
            {alerts.map((alert) => (
              <li key={alert.id} className="grid grid-cols-[18px_1fr] gap-3 rounded-lg border border-glass-border bg-background/30 p-2">
                <Circle
                  className={cn("mt-1 h-3 w-3 fill-current", severityStyles[alert.severity])}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{alert.symbol}</span>
                    <span className={cn("text-xs font-medium", severityStyles[alert.severity])}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {alert.alertType} at {alert.price}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

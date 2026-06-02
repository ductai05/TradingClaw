import { Bell, Circle } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { AlertSeverity, DashboardAlert } from "../types"

interface RecentAlertsTimelineProps {
  alerts?: DashboardAlert[]
  loading?: boolean
}

const severityStyles: Record<AlertSeverity, string> = {
  low: "text-sky-600 dark:text-sky-300",
  medium: "text-amber-600 dark:text-amber-300",
  high: "text-rose-600 dark:text-rose-300",
}

export function RecentAlertsTimeline({ alerts = [], loading }: RecentAlertsTimelineProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Bell className="h-4 w-4 text-primary" />
          Recent Alerts
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No alerts received.</p>
        ) : (
          <ol className="space-y-3">
            {alerts.map((alert) => (
              <li key={alert.id} className="grid grid-cols-[18px_1fr] gap-3">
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

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TableSkeleton } from "@/components/shared/skeletons"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import { mlStateLabel } from "@/features/ml/ml-api"
import type { AnomalyEvent, ReportPanelStatus } from "../types"

interface AnomalyDetectionPanelProps {
  data: AnomalyEvent[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
  status?: ReportPanelStatus
}

export function AnomalyDetectionPanel({
  data,
  error,
  isLoading,
  isMock,
  onRetry,
  status,
}: AnomalyDetectionPanelProps) {
  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <AlertTriangle className="h-4 w-4 text-primary" />
            Anomaly Detection (Isolation Forest)
          </CardTitle>
          <div className="flex flex-wrap justify-end gap-1.5">
            {status ? <Badge variant="outline">{mlStateLabel(status.state)}</Badge> : null}
            {status?.isStale ? <Badge variant="secondary">Stale</Badge> : null}
            {isMock || status?.isMock ? <Badge variant="outline">Demo fallback</Badge> : null}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={4} />
        ) : error ? (
          <ErrorState error={error} title="Anomaly data unavailable" onRetry={onRetry} />
        ) : data.length === 0 ? (
          <div className="space-y-2">
            <EmptyState
              icon={AlertTriangle}
              title={
                status && status.state !== "success" && status.state !== "empty"
                  ? "Isolation Forest unavailable"
                  : "No anomaly detected"
              }
              description={
                status?.message ??
                "The latest backend market feature vector did not produce an anomaly event."
              }
            />
            <p className="text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="rounded-md border border-border">
            <div className="grid grid-cols-4 bg-muted/50 p-2 text-xs font-medium text-muted-foreground">
              <div className="col-span-1">Time</div>
              <div className="col-span-1 text-right">Price</div>
              <div className="col-span-2 pl-4">Description</div>
            </div>
            <div className="divide-y divide-border">
              {data.map((anomaly) => (
                <div key={anomaly.id} className="grid grid-cols-4 items-center p-2 text-sm">
                  <div className="col-span-1 text-muted-foreground text-xs">
                    {new Date(anomaly.time * 1000).toLocaleString(undefined, { 
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                    })}
                  </div>
                  <div className="col-span-1 text-right font-medium">
                    {anomaly.price === null ? "Unavailable" : `$${anomaly.price.toLocaleString()}`}
                  </div>
                  <div className="col-span-2 pl-4 flex items-center gap-2 min-w-0">
                    <span className={cn(
                      "h-2 w-2 rounded-full flex-shrink-0",
                      anomaly.severity === "high" ? "bg-rose-500" : 
                      anomaly.severity === "medium" ? "bg-amber-500" : "bg-blue-500"
                    )} />
                    <span className="overflow-x-auto whitespace-nowrap custom-scrollbar-visible-hover pb-1 flex-1 min-w-0" title={anomaly.description}>
                      {anomaly.description}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {status?.generatedAt || status?.expiresAt ? (
            <p className="text-[11px] text-muted-foreground">
              {status?.generatedAt ? `Generated ${new Date(status.generatedAt).toLocaleString()}` : null}
              {status?.generatedAt && status?.expiresAt ? " | " : null}
              {status?.expiresAt ? `Expires ${new Date(status.expiresAt).toLocaleString()}` : null}
            </p>
          ) : null}
          <p className="text-[11px] text-muted-foreground">
            AI output is informational only and not trading advice.
          </p>
        </div>
        )}
      </CardContent>
    </Card>
  )
}

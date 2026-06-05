import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TableSkeleton } from "@/components/shared/skeletons"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { AnomalyEvent } from "../types"

interface AnomalyDetectionPanelProps {
  data: AnomalyEvent[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
}

export function AnomalyDetectionPanel({
  data,
  error,
  isLoading,
  onRetry,
}: AnomalyDetectionPanelProps) {
  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <AlertTriangle className="h-4 w-4 text-primary" />
          Anomaly Detection (Isolation Forest)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={4} />
        ) : error ? (
          <ErrorState error={error} title="Anomaly data unavailable" onRetry={onRetry} />
        ) : data.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No monitor alerts yet"
            description="Monitor alerts will appear here after simulations emit alerts."
          />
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
                    ${anomaly.price.toLocaleString()}
                  </div>
                  <div className="col-span-2 pl-4 flex items-center gap-2">
                    <span className={cn(
                      "h-2 w-2 rounded-full flex-shrink-0",
                      anomaly.severity === "high" ? "bg-rose-500" : 
                      anomaly.severity === "medium" ? "bg-amber-500" : "bg-blue-500"
                    )} />
                    <span className="truncate" title={anomaly.description}>
                      {anomaly.description}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        )}
      </CardContent>
    </Card>
  )
}

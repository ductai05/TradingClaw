import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { Activity } from "lucide-react"
import { cn } from "@/lib/utils"
import { mlStateLabel } from "@/features/ml/ml-api"
import type { ReportPanelStatus, SentimentPoint } from "../types"

interface SentimentTimelineProps {
  data: SentimentPoint[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
  status?: ReportPanelStatus
}

export function SentimentTimeline({
  data,
  error,
  isLoading,
  isMock,
  onRetry,
  status,
}: SentimentTimelineProps) {
  const latest = data[data.length - 1]

  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Activity className="h-4 w-4 text-primary" />
            Market Sentiment (FinBERT)
          </CardTitle>
          <div className="flex flex-wrap justify-end gap-1.5">
            {status ? <Badge variant="outline">{mlStateLabel(status.state)}</Badge> : null}
            {status?.isStale ? <Badge variant="secondary">Stale</Badge> : null}
            {isMock || status?.isMock ? <Badge variant="outline">Demo fallback</Badge> : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : error ? (
          <ErrorState error={error} title="Sentiment data unavailable" onRetry={onRetry} />
        ) : !latest ? (
          <div className="space-y-2">
            <EmptyState
              icon={Activity}
              title={
                status && status.state !== "success" && status.state !== "empty"
                  ? "FinBERT sentiment unavailable"
                  : "No sentiment result available"
              }
              description={
                status?.message ??
                "Sentiment will stay empty until a backend-approved text or news source exists."
              }
            />
            <p className="text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>
        ) : (
        <>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Current Sentiment</p>
            <p className={cn(
              "text-2xl font-bold",
              latest.score > 0 ? "text-emerald-500" : latest.score < 0 ? "text-rose-500" : "text-amber-500"
            )}>
              {latest.label} ({(latest.score * 100).toFixed(0)}%)
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Fear & Greed Index</p>
            <p className="text-2xl font-bold text-primary">{latest.fearGreedIndex} / 100</p>
          </div>
        </div>
        {status?.generatedAt || status?.expiresAt ? (
          <p className="text-[11px] text-muted-foreground">
            {status?.generatedAt ? `Generated ${new Date(status.generatedAt).toLocaleString()}` : null}
            {status?.generatedAt && status?.expiresAt ? " | " : null}
            {status?.expiresAt ? `Expires ${new Date(status.expiresAt).toLocaleString()}` : null}
          </p>
        ) : null}

        <div className="space-y-2">
          <p className="text-sm font-medium">14-Day Timeline</p>
          <div className="flex h-12 items-end gap-1">
            {data.map((s, i) => (
              <div key={i} className="group relative flex-1 flex flex-col justify-end h-full">
                <div 
                  className={cn(
                    "w-full rounded-t-sm transition-all",
                    s.score > 0 ? "bg-emerald-500/80" : s.score < 0 ? "bg-rose-500/80" : "bg-amber-500/80"
                  )}
                  style={{ height: `${Math.max(10, Math.abs(s.score) * 100)}%` }}
                />
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10 w-max bg-foreground text-background text-[10px] px-2 py-1 rounded">
                  {new Date(s.time * 1000).toLocaleDateString()}: {s.label} ({(s.score * 100).toFixed(0)}%)
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          AI output is informational only and not trading advice.
        </p>
        </>
        )}
      </CardContent>
    </Card>
  )
}

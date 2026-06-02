import { Bot, CircleAlert, CirclePause, RadioTower } from "lucide-react"

import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { NormalizedApiError } from "@/lib/api-errors"
import { cn } from "@/lib/utils"
import { mapDashboardErrorStatus } from "../dashboard-api"
import type { BotStatus, BotStatusSummary } from "../types"

interface ActiveBotsGridProps {
  error?: NormalizedApiError | Error | null
  onRetry?: () => void
  statuses?: BotStatusSummary[]
  loading?: boolean
}

const statusStyles: Record<BotStatus, string> = {
  running: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  triggered: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  stopped: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  unavailable: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
}

const statusIcons = {
  running: RadioTower,
  triggered: CircleAlert,
  stopped: CirclePause,
  unavailable: Bot,
}

export function ActiveBotsGrid({
  error,
  loading,
  onRetry,
  statuses = [],
}: ActiveBotsGridProps) {
  if (loading) {
    return (
      <Card className="min-h-full">
        <CardHeader>
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20" />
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
            ? "Bot status requires authentication"
            : "Bot status unavailable"
        }
      />
    )
  }

  return (
    <Card className="min-h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Bot className="h-4 w-4 text-primary" />
          Bot Status
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {statuses.length === 0 ? (
          <p className="col-span-2 text-sm text-muted-foreground">No bot status reported</p>
        ) : statuses.map((item) => {
          const Icon = statusIcons[item.status]
          return (
            <div
              key={item.status}
              className={cn("interactive-lift rounded-lg border p-3", statusStyles[item.status])}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span>{item.label}</span>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums">{item.count}</div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

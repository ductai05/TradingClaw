import { Bot, CircleAlert, CirclePause, RadioTower } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { BotStatus, BotStatusSummary } from "../types"

interface ActiveBotsGridProps {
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

export function ActiveBotsGrid({ loading, statuses = [] }: ActiveBotsGridProps) {
  if (loading) {
    return (
      <Card>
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

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Bot className="h-4 w-4 text-primary" />
          Bot Status
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {statuses.map((item) => {
          const Icon = statusIcons[item.status]
          return (
            <div
              key={item.status}
              className={cn("rounded-lg border p-3", statusStyles[item.status])}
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

import { Activity, Bell, Clock } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { BotPerformance } from "../types"

interface BotPerformanceSummaryProps {
  performance: BotPerformance
}

export function BotPerformanceSummary({ performance }: BotPerformanceSummaryProps) {
  const items = [
    { label: "Status", value: performance.status, icon: Activity },
    { label: "Alerts", value: String(performance.alertCount), icon: Bell },
    {
      label: "Last tick",
      value: performance.lastTickAt
        ? new Date(performance.lastTickAt).toLocaleString()
        : "No ticks",
      icon: Clock,
    },
  ]

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Performance</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        {items.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </div>
            <div className="mt-2 text-sm font-medium">{value}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

import { CheckCircle2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { priceLevelsForDraft } from "../bot-wizard"
import type { BotDraft } from "../types"

interface BotReviewSidebarProps {
  backendReady?: boolean
  draft: BotDraft
  loading?: boolean
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function estimatedExposure(draft: BotDraft) {
  const entry = Number(draft.entryPrice)
  const allocation = Number(draft.allocation)
  if (!Number.isFinite(entry) || !Number.isFinite(allocation)) return 0
  return entry * (allocation / 100)
}

export function BotReviewSidebar({
  backendReady,
  draft,
  loading,
}: BotReviewSidebarProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="grid gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Simulation Preview</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Symbol</span>
          <span className="font-semibold uppercase">{draft.symbol}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Strategy</span>
          <span>{draft.strategy === "trailing_stop" ? "Trailing stop" : "OCO"}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Risk</span>
          <Badge variant="outline" className="capitalize">
            {draft.riskLevel}
          </Badge>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Timeframe</span>
          <span>{draft.timeframe}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Estimated exposure</span>
          <span className="font-medium tabular-nums">
            {formatCurrency(estimatedExposure(draft))}
          </span>
        </div>
        <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3">
          {priceLevelsForDraft(draft).map((level) => (
            <div key={level.label} className="flex items-center justify-between gap-3">
              <span>{level.label}</span>
              <span className="font-medium tabular-nums">{level.value}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {backendReady ? "Simulation API ready" : "Simulation API pending"}
        </div>
      </CardContent>
    </Card>
  )
}

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { PriceLevel } from "../types"

interface BotPriceLevelsProps {
  levels: PriceLevel[]
}

const toneStyles: Record<PriceLevel["tone"], string> = {
  entry: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  profit: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  risk: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
}

export function BotPriceLevels({ levels }: BotPriceLevelsProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {levels.map((level) => (
        <div key={level.label} className="rounded-lg border border-border bg-card p-3">
          <Badge variant="outline" className={cn("mb-2 text-xs", toneStyles[level.tone])}>
            {level.label}
          </Badge>
          <div className="text-lg font-semibold tabular-nums">{level.value}</div>
        </div>
      ))}
    </div>
  )
}

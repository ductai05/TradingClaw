import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ExchangeStatus } from "../types"

interface ConnectedExchangesStatusProps {
  exchanges: ExchangeStatus[]
}

const statusClass: Record<ExchangeStatus["status"], string> = {
  connected: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  disconnected: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  error: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
}

export function ConnectedExchangesStatus({ exchanges }: ConnectedExchangesStatusProps) {
  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-medium">Exchanges</h2>
      {exchanges.map((exchange) => (
        <div key={exchange.id} className="flex items-center justify-between gap-3">
          <span className="text-sm">{exchange.name}</span>
          <Badge variant="outline" className={cn("capitalize", statusClass[exchange.status])}>
            {exchange.status}
          </Badge>
        </div>
      ))}
    </section>
  )
}

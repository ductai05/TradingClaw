import { useMemo, useState } from "react"
import { Bot as BotIcon, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { BotDetailDrawer } from "../../bots/components/bot-detail-drawer"
import { useBots } from "../../bots/hooks/use-bots"
import type { Bot } from "@/types/bot"

const allValue = "all"

function getNumericValue(val: unknown): number {
  if (val === null || val === undefined) return 0
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>
    if ('entry_price' in obj && obj.entry_price !== undefined) {
      return getNumericValue(obj.entry_price)
    }
    if ('value' in obj && obj.value !== undefined) {
      return getNumericValue(obj.value)
    }
    const values = Object.values(obj)
    if (values.length === 1) {
      return getNumericValue(values[0])
    }
    return 0
  }
  return Number(val)
}

function formatPnl(bot: Bot) {
  const entryPrice = getNumericValue(bot.simulation.config.entry_price)
  const peakPrice = getNumericValue(bot.simulation.runtime_state.peak_price ?? bot.simulation.config.entry_price)
  if (!Number.isFinite(entryPrice) || !Number.isFinite(peakPrice) || entryPrice <= 0) return "--"
  const percentage = ((peakPrice - entryPrice) / entryPrice) * 100
  const sign = percentage >= 0 ? "+" : ""
  return `${sign}${percentage.toFixed(2)}%`
}

export function MarketBotsPanel({ symbol, onCreateBot }: { symbol: string, onCreateBot: () => void }) {
  const { data: bots, error, isError, isLoading, refetch } = useBots()
  const [selected, setSelected] = useState<Bot | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>(allValue)

  const activeBots = useMemo(() => {
    if (!bots) return []
    return bots.filter((b) => b.symbol === symbol)
  }, [bots, symbol])

  const runningCount = useMemo(() => activeBots.filter((bot) => bot.status === "active").length, [activeBots])
  const triggeredCount = useMemo(() => activeBots.filter((bot) => bot.status === "triggered").length, [activeBots])
  const stoppedCount = useMemo(() => activeBots.filter((bot) => bot.status === "stopped").length, [activeBots])

  const filteredBots = useMemo(() => {
    return activeBots.filter((bot) => {
      return statusFilter === allValue || bot.status === statusFilter
    })
  }, [activeBots, statusFilter])

  return (
    <section className="rounded-lg border border-border/70 bg-card/50 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Bots</h2>
        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => onCreateBot()} aria-label="Create Bot">
          <Plus className="mr-1 h-3 w-3" />
          Create
        </Button>
      </div>

      <div className="mb-3 flex flex-wrap gap-2 select-none">
        <Badge
          variant="outline"
          className={cn(
            "cursor-pointer text-xs transition border-glass-border px-2 py-0.5",
            statusFilter === "active"
              ? "bg-green-500/15 text-green-400 border-green-500/30"
              : "hover:bg-muted/30 text-muted-foreground",
          )}
          onClick={() => setStatusFilter(statusFilter === "active" ? allValue : "active")}
        >
          Running ({runningCount})
        </Badge>
        <Badge
          variant="outline"
          className={cn(
            "cursor-pointer text-xs transition border-glass-border px-2 py-0.5",
            statusFilter === "triggered"
              ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/30"
              : "hover:bg-muted/30 text-muted-foreground",
          )}
          onClick={() => setStatusFilter(statusFilter === "triggered" ? allValue : "triggered")}
        >
          Trigger ({triggeredCount})
        </Badge>
        <Badge
          variant="outline"
          className={cn(
            "cursor-pointer text-xs transition border-glass-border px-2 py-0.5",
            statusFilter === "stopped"
              ? "bg-muted text-muted-foreground border-border"
              : "hover:bg-muted/30 text-muted-foreground",
          )}
          onClick={() => setStatusFilter(statusFilter === "stopped" ? allValue : "stopped")}
        >
          Stop ({stoppedCount})
        </Badge>
      </div>

      {isLoading && (
        <div className="flex justify-center p-4">
          <LoadingSpinner />
        </div>
      )}

      {isError && (
        <ErrorState error={error} title="Bots unavailable" onRetry={() => void refetch()} />
      )}

      {!isLoading && !isError && filteredBots.length === 0 && (
        <div className="py-4">
          <EmptyState
            icon={BotIcon}
            title={statusFilter === allValue ? "No bots for this asset" : "No bots match status"}
            description={statusFilter === allValue ? "Create a bot to automate your trading strategy." : "Try clearing or selecting a different status filter."}
          />
        </div>
      )}

      {!isLoading && !isError && filteredBots.length > 0 && (
        <div className="grid grid-cols-1 gap-2">
          {filteredBots.map((bot) => (
            <button
              key={bot.id}
              className="grid gap-1 rounded-lg border border-border/70 bg-background/35 p-2 text-left transition hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-ring"
              type="button"
              onClick={() => setSelected(bot)}
            >
              <span className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold">{bot.name}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      bot.status === "active"
                        ? "bg-green-500"
                        : bot.status === "triggered"
                          ? "bg-yellow-500"
                          : "bg-muted-foreground/50",
                    )}
                  />
                  <span className="capitalize">{bot.status}</span>
                </span>
              </span>
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {bot.symbol} &bull; {bot.strategy}
                </span>
                <span
                  className={cn(
                    "font-medium",
                    formatPnl(bot).startsWith("+")
                      ? "text-emerald-500"
                      : formatPnl(bot).startsWith("-")
                        ? "text-red-500"
                        : "text-muted-foreground",
                  )}
                >
                  {formatPnl(bot)}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      <BotDetailDrawer bot={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

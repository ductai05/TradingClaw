import { useMemo, useState } from 'react'
import { CardSkeleton } from '@/components/shared/card-skeleton'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { BotCreationWizard } from './components/bot-creation-wizard'
import { BotDetailDrawer } from './components/bot-detail-drawer'
import { useBots } from './hooks/use-bots'
import { type Bot } from '@/types/bot'
import { Bot as BotIcon, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const allValue = "all"

function formatPnl(bot: Bot) {
  const entryPrice = Number(bot.simulation.config.entry_price ?? 0)
  const peakPrice = Number(bot.simulation.runtime_state.peak_price ?? bot.simulation.config.entry_price ?? 0)
  if (!Number.isFinite(entryPrice) || !Number.isFinite(peakPrice) || entryPrice <= 0) return "--"
  const percentage = ((peakPrice - entryPrice) / entryPrice) * 100
  const sign = percentage >= 0 ? "+" : ""
  return `${sign}${percentage.toFixed(2)}%`
}

export default function Bots() {
  const { data: bots, error, isError, isLoading, refetch } = useBots()
  const [selected, setSelected] = useState<Bot | null>(null)
  const [statusFilter, setStatusFilter] = useState(allValue)
  const [createOpen, setCreateOpen] = useState(false)

  const botList = useMemo(() => bots ?? [], [bots])

  const runningCount = useMemo(() => botList.filter((bot) => bot.status === "active").length, [botList])
  const triggeredCount = useMemo(() => botList.filter((bot) => bot.status === "triggered").length, [botList])
  const stoppedCount = useMemo(() => botList.filter((bot) => bot.status === "stopped").length, [botList])

  const filteredBots = useMemo(
    () =>
      botList.filter((bot) => {
        const matchesStatus = statusFilter === allValue || bot.status === statusFilter
        return matchesStatus
      }),
    [botList, statusFilter],
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <PageHeader title="Bots" subtitle="Manage and monitor your AI trading strategies" />
          <Button
            className="gap-2 md:mt-1"
            onClick={() => setCreateOpen(true)}
            type="button"
            aria-label="Create Bot"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            + Create
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <CardSkeleton count={4} ariaLabel="Loading bot card" />
        </div>
        {createOpen ? (
          <BotCreationWizard
            open={createOpen}
            onOpenChange={setCreateOpen}
            onCreated={(bot) => {
              setSelected(bot)
            }}
          />
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader title="Bots" subtitle="Create and monitor backend bot simulations" />
        <Button
          className="gap-2 md:mt-1"
          onClick={() => setCreateOpen(true)}
          type="button"
          aria-label="Create Bot"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          + Create
        </Button>
      </div>

      {createOpen ? (
        <BotCreationWizard
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreated={(bot) => {
            setSelected(bot)
          }}
        />
      ) : null}

      {isError && <ErrorState error={error} title="Bot simulations unavailable" onRetry={() => void refetch()} />}

      {!isError && (!bots || bots.length === 0) && (
        <EmptyState
          icon={BotIcon}
          title="No simulations yet"
          description="Create a trailing stop or OCO simulation to start local backend testing."
        />
      )}

      {!isError && bots && bots.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 py-1">
            <Badge
              variant="outline"
              className={cn(
                "cursor-pointer border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300 transition-all hover:bg-emerald-500/20",
                statusFilter === "active" && "ring-2 ring-emerald-500 ring-offset-2 ring-offset-background"
              )}
              onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
              role="button"
              tabIndex={0}
            >
              <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Running: {runningCount}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "cursor-pointer border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300 transition-all hover:bg-amber-500/20",
                statusFilter === "triggered" && "ring-2 ring-amber-500 ring-offset-2 ring-offset-background"
              )}
              onClick={() => setStatusFilter(statusFilter === "triggered" ? "all" : "triggered")}
              role="button"
              tabIndex={0}
            >
              <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
              Trigger: {triggeredCount}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "cursor-pointer border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-all hover:bg-muted/80",
                statusFilter === "stopped" && "ring-2 ring-ring ring-offset-2 ring-offset-background"
              )}
              onClick={() => setStatusFilter(statusFilter === "stopped" ? "all" : "stopped")}
              role="button"
              tabIndex={0}
            >
              <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
              Stop: {stoppedCount}
            </Badge>
          </div>

          {filteredBots.length === 0 ? (
            <EmptyState
              icon={BotIcon}
              title="No bots match your filters"
              description="Click on a status badge or create a new bot to see results."
            />
          ) : (
            <div className="grid gap-2">
              {filteredBots.map((bot) => {
                const pnl = formatPnl(bot)
                const pnlPositive = pnl.includes("+")

                return (
                  <button
                    key={bot.id}
                    className={cn(
                      "grid gap-1 w-full rounded-lg border border-border/70 bg-background/35 p-3 text-left transition hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-ring",
                      selected?.id === bot.id && "border-primary/40 bg-primary/10",
                    )}
                    type="button"
                    onClick={() => setSelected(bot)}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-foreground">
                        {bot.name}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground capitalize">
                        <span className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          bot.status === "active"
                            ? "bg-emerald-500 animate-pulse"
                            : bot.status === "triggered"
                              ? "bg-amber-500"
                              : "bg-muted-foreground/60"
                        )} />
                        {bot.status === "active" ? "running" : bot.status === "triggered" ? "triggered" : "stopped"}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        {bot.symbol} · {bot.strategy === "trailing_stop" ? "Trailing Stop" : bot.strategy === "oco" ? "OCO" : bot.strategy}
                      </span>
                      <span className={cn(
                        "font-semibold",
                        pnlPositive ? "text-emerald-500 dark:text-emerald-400" : "text-muted-foreground"
                      )}>
                        {pnl}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}

      <BotDetailDrawer bot={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

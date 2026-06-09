import { useMemo, useState } from 'react'
import { CardSkeleton } from '@/components/shared/card-skeleton'
import { DataTable } from '@/components/shared/data-table'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { FilterBar } from '@/components/shared/filter-bar'
import { StatusBadge } from '@/components/shared/status-badge'
import { ViewModeToggle, type ViewMode } from '@/components/shared/view-mode-toggle'
import { BotCard } from './components/bot-card'
import { BotCreationWizard } from './components/bot-creation-wizard'
import { BotDetailDrawer } from './components/bot-detail-drawer'
import { useBots } from './hooks/use-bots'
import { type Bot } from '@/types/bot'
import { Bot as BotIcon, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

const allValue = "all"

function uniqueOptions(values: string[]) {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))
}

function botMatchesSearch(bot: Bot, search: string) {
  const normalized = search.trim().toLowerCase()
  if (!normalized) return true
  return [bot.name, bot.symbol, bot.strategy].some((value) => value.toLowerCase().includes(normalized))
}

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
  const [strategyFilter, setStrategyFilter] = useState(allValue)
  const [symbolFilter, setSymbolFilter] = useState(allValue)
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>("grid")

  const botList = useMemo(() => bots ?? [], [bots])
  const strategies = useMemo(
    () => uniqueOptions(botList.map((bot) => bot.simulation.simulation_type)),
    [botList],
  )
  const symbols = useMemo(() => uniqueOptions(botList.map((bot) => bot.symbol)), [botList])
  const filteredBots = useMemo(
    () =>
      botList.filter((bot) => {
        const matchesStatus = statusFilter === allValue || bot.status === statusFilter
        const matchesStrategy = strategyFilter === allValue || bot.simulation.simulation_type === strategyFilter
        const matchesSymbol = symbolFilter === allValue || bot.symbol === symbolFilter
        return matchesStatus && matchesStrategy && matchesSymbol && botMatchesSearch(bot, search)
      }),
    [botList, search, statusFilter, strategyFilter, symbolFilter],
  )

  function clearFilters() {
    setStatusFilter(allValue)
    setStrategyFilter(allValue)
    setSymbolFilter(allValue)
    setSearch("")
  }

  if (isLoading) {
    return (
      <div>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <PageHeader title="Bots" subtitle="Manage and monitor your AI trading strategies" />
          <Button className="gap-2 md:mt-1" onClick={() => setCreateOpen(true)} type="button">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Bot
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
        <Button className="gap-2 md:mt-1" onClick={() => setCreateOpen(true)} type="button">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Bot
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
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <FilterBar
              className="flex-1"
              filters={[
                {
                  label: "Status",
                  value: statusFilter,
                  onChange: setStatusFilter,
                  options: [
                    { label: "All statuses", value: allValue },
                    { label: "Active", value: "active" },
                    { label: "Triggered", value: "triggered" },
                    { label: "Stopped", value: "stopped" },
                  ],
                },
                {
                  label: "Strategy",
                  value: strategyFilter,
                  onChange: setStrategyFilter,
                  options: [
                    { label: "All strategies", value: allValue },
                    ...strategies.map((strategy) => ({
                      label: strategy === "trailing_stop" ? "Trailing stop" : "OCO",
                      value: strategy,
                    })),
                  ],
                },
                {
                  label: "Symbol",
                  value: symbolFilter,
                  onChange: setSymbolFilter,
                  options: [
                    { label: "All symbols", value: allValue },
                    ...symbols.map((symbol) => ({ label: symbol, value: symbol })),
                  ],
                },
              ]}
              onClear={clearFilters}
              search={{
                label: "Search bots",
                placeholder: "Search name, symbol, strategy",
                value: search,
                onChange: setSearch,
              }}
            />
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>

          {filteredBots.length === 0 ? (
            <EmptyState
              icon={BotIcon}
              title="No bots match your filters"
              description="Clear filters or adjust the search text to recover the bot list."
            />
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {filteredBots.map((bot) => (
                <BotCard key={bot.id} bot={bot} onClick={() => setSelected(bot)} />
              ))}
            </div>
          ) : (
            <DataTable
              ariaLabel="Bot list"
              columns={[
                { key: "name", header: "Bot" },
                { key: "status", header: "Status", render: (bot) => <StatusBadge status={bot.status} /> },
                { key: "strategy", header: "Strategy" },
                { key: "symbol", header: "Symbol" },
                { key: "pnl", header: "PnL", align: "right", render: (bot) => formatPnl(bot) },
                { key: "alertCount", header: "Alerts", align: "right" },
              ]}
              onRowClick={setSelected}
              rows={filteredBots}
            />
          )}
        </>
      )}

      <BotDetailDrawer bot={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

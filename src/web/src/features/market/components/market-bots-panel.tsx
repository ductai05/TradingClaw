import { useMemo, useState } from "react"
import { Bot as BotIcon, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { BotCard } from "../../bots/components/bot-card"
import { BotDetailDrawer } from "../../bots/components/bot-detail-drawer"
import { useBots } from "../../bots/hooks/use-bots"
import type { Bot } from "@/types/bot"

export function MarketBotsPanel({ symbol, onCreateBot }: { symbol: string, onCreateBot: () => void }) {
  const { data: bots, error, isError, isLoading, refetch } = useBots()
  const [selected, setSelected] = useState<Bot | null>(null)

  const activeBots = useMemo(() => {
    if (!bots) return []
    return bots.filter((b) => b.symbol === symbol)
  }, [bots, symbol])

  return (
    <section className="rounded-lg border border-border/70 bg-card/50 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Active bots</h2>
        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onCreateBot}>
          <Plus className="mr-1 h-3 w-3" />
          Create
        </Button>
      </div>

      {isLoading && (
        <div className="flex justify-center p-4">
          <LoadingSpinner />
        </div>
      )}

      {isError && (
        <ErrorState error={error} title="Bots unavailable" onRetry={() => void refetch()} />
      )}

      {!isLoading && !isError && activeBots.length === 0 && (
        <div className="py-4">
          <EmptyState
            icon={BotIcon}
            title="No bots for this asset"
            description="Create a bot to automate your trading strategy."
          />
        </div>
      )}

      {!isLoading && !isError && activeBots.length > 0 && (
        <div className="grid grid-cols-1 gap-3">
          {activeBots.map((bot) => (
            <BotCard key={bot.id} bot={bot} onClick={() => setSelected(bot)} />
          ))}
        </div>
      )}

      <BotDetailDrawer bot={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

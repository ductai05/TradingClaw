import { useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { BotCard } from './components/bot-card'
import { BotCreationWizard } from './components/bot-creation-wizard'
import { BotDetailDrawer } from './components/bot-detail-drawer'
import { useBots } from './hooks/use-bots'
import { type Bot } from '@/types/bot'
import { Bot as BotIcon } from 'lucide-react'

export default function Bots() {
  const { data: bots, error, isError, isLoading, refetch } = useBots()
  const [selected, setSelected] = useState<Bot | null>(null)

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Bots" subtitle="Manage and monitor your AI trading strategies" />
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Bots" subtitle="Create and monitor backend bot simulations" />

      <BotCreationWizard onCreated={setSelected} />

      {isError && <ErrorState error={error} title="Bot simulations unavailable" onRetry={() => void refetch()} />}

      {!isError && (!bots || bots.length === 0) && (
        <EmptyState
          icon={BotIcon}
          title="No simulations yet"
          description="Create a trailing stop or OCO simulation to start local backend testing."
        />
      )}

      {!isError && bots && bots.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bots.map((bot) => (
            <BotCard key={bot.id} bot={bot} onClick={() => setSelected(bot)} />
          ))}
        </div>
      )}

      <BotDetailDrawer bot={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

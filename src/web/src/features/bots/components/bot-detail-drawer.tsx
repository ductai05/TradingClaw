import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { type Bot } from '@/types/bot'
import { cn } from '@/lib/utils'
import { isApiError } from '@/lib/api-errors'
import { useProcessBotTick, useStopBotSimulation, useStartBotSimulation, useDeleteBotSimulation } from '../hooks/use-bots'
import { simulationEventsFromAlerts } from '../bot-wizard'
import type { PriceLevel } from '../types'
import { BotPriceLevels } from './bot-price-levels'
import { SimulationHistoryTimeline } from './simulation-history-timeline'

interface BotDetailDrawerProps {
  bot: Bot | null
  onClose: () => void
}

const statusStyle: Record<Bot['status'], string> = {
  active: 'bg-green-500/15 text-green-400 border-green-500/30',
  triggered: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  stopped: 'bg-muted text-muted-foreground border-border',
}

function getPriceValue(val: unknown): string {
  if (val === null || val === undefined) return 'n/a'
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>
    if ('entry_price' in obj && obj.entry_price !== undefined) {
      return getPriceValue(obj.entry_price)
    }
    if ('value' in obj && obj.value !== undefined) {
      return getPriceValue(obj.value)
    }
    const values = Object.values(obj)
    if (values.length === 1) {
      return getPriceValue(values[0])
    }
    return JSON.stringify(val)
  }
  return String(val)
}

function priceLevelsFromBot(bot: Bot): PriceLevel[] {
  const config = bot.simulation.config as Record<string, unknown>
  const entry = getPriceValue(config.entry_price)
  if (bot.simulation.simulation_type === 'trailing_stop') {
    return [
      { label: 'Entry', value: entry, tone: 'entry' },
      { label: 'Trail', value: getPriceValue(config.trailing_distance), tone: 'risk' },
    ]
  }
  return [
    { label: 'Entry', value: entry, tone: 'entry' },
    { label: 'Take profit', value: getPriceValue(config.take_profit_price), tone: 'profit' },
    { label: 'Stop loss', value: getPriceValue(config.stop_loss_price), tone: 'risk' },
  ]
}


export function BotDetailDrawer({ bot, onClose }: BotDetailDrawerProps) {
  const [tickPrice, setTickPrice] = useState('53000.00')
  const tickMutation = useProcessBotTick(bot?.id ?? '')
  const stopMutation = useStopBotSimulation(bot?.id ?? '')
  const startMutation = useStartBotSimulation(bot?.id ?? '')
  const deleteMutation = useDeleteBotSimulation()

  function handleTick(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bot) return
    tickMutation.mutate({
      symbol: bot.symbol,
      price: tickPrice,
      timestamp: new Date().toISOString(),
    })
  }

  const mutationError = tickMutation.error ?? stopMutation.error ?? startMutation.error ?? deleteMutation.error
  const message = mutationError
    ? isApiError(mutationError)
      ? mutationError.message
      : 'Backend mutation failed.'
    : null

  return (
    <Sheet open={!!bot} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-96 overflow-y-auto">
        {bot && (
          <>
            <SheetHeader className="mb-2">
              <SheetTitle>{bot.name}</SheetTitle>
              <SheetDescription>{bot.strategy}</SheetDescription>
            </SheetHeader>

            <div className="space-y-4 px-4 pb-4 text-sm">
              <Row label="Status">
                <Badge className={cn('text-xs border capitalize', statusStyle[bot.status])}>
                  {bot.status}
                </Badge>
              </Row>
              <Row label="Symbol">{bot.symbol}</Row>
              <Row label="Alerts">{bot.alertCount}</Row>
              <Row label="Last tick">
                {bot.lastTickAt ? new Date(bot.lastTickAt).toLocaleString() : 'No ticks'}
              </Row>
              <BotPriceLevels levels={priceLevelsFromBot(bot)} />
              <SimulationHistoryTimeline
                events={simulationEventsFromAlerts(bot.simulation.alerts)}
              />

              <form className="rounded-lg border border-border p-3" onSubmit={handleTick}>
                <label className="text-sm">
                  <span className="mb-1 block text-xs text-muted-foreground">Manual tick price</span>
                  <input
                    className="h-9 w-full rounded-md border border-border bg-background px-2"
                    value={tickPrice}
                    onChange={(event) => setTickPrice(event.target.value)}
                    disabled={bot.status !== 'active'}
                  />
                </label>
                <Button className="mt-3 w-full" type="submit" disabled={bot.status !== 'active' || tickMutation.isPending}>
                  {tickMutation.isPending ? 'Submitting' : 'Submit tick'}
                </Button>
              </form>

              {tickMutation.data && (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                  Tick processed: {tickMutation.data.tick_processed ? 'yes' : 'no'}
                  {tickMutation.data.alert && (
                    <p className="mt-1 text-muted-foreground">
                      Alert: {tickMutation.data.alert.alert_type} at {tickMutation.data.alert.trigger_price}
                    </p>
                  )}
                </div>
              )}

              {bot.status === 'active' && (
                <Button
                  className="w-full"
                  variant="outline"
                  disabled={stopMutation.isPending}
                  onClick={() => stopMutation.mutate()}
                >
                  {stopMutation.isPending ? 'Stopping' : 'Stop simulation'}
                </Button>
              )}

              {bot.status === 'stopped' && (
                <Button
                  className="w-full"
                  variant="outline"
                  disabled={startMutation.isPending}
                  onClick={() => startMutation.mutate()}
                >
                  {startMutation.isPending ? 'Starting' : 'Start simulation'}
                </Button>
              )}

              <Button
                className="w-full"
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (confirm("Are you sure you want to delete this bot?")) {
                    deleteMutation.mutate(bot.id, {
                      onSuccess: () => onClose(),
                    })
                  }
                }}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Bot'}
              </Button>

              {message && <p className="text-sm text-destructive">{message}</p>}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  )
}

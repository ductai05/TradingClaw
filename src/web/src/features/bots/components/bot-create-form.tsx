import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { isApiError } from '@/lib/api-errors'
import type { Bot, CreateSimulationInput } from '@/types/bot'
import { useCreateBotSimulation } from '../hooks/use-bots'

interface BotCreateFormProps {
  onCreated: (bot: Bot) => void
}

export function BotCreateForm({ onCreated }: BotCreateFormProps) {
  const [simulationType, setSimulationType] = useState<'trailing_stop' | 'oco'>('trailing_stop')
  const [symbol, setSymbol] = useState('BTCUSDT')
  const [entryPrice, setEntryPrice] = useState('50000.00')
  const [trailingDistance, setTrailingDistance] = useState('2000.00')
  const [takeProfitPrice, setTakeProfitPrice] = useState('55000.00')
  const [stopLossPrice, setStopLossPrice] = useState('48000.00')
  const createSimulation = useCreateBotSimulation()

  function buildInput(): CreateSimulationInput {
    if (simulationType === 'trailing_stop') {
      return {
        simulation_type: simulationType,
        symbol,
        config: {
          entry_price: entryPrice,
          trailing_distance: trailingDistance,
        },
      }
    }
    return {
      simulation_type: simulationType,
      symbol,
      config: {
        entry_price: entryPrice,
        take_profit_price: takeProfitPrice,
        stop_loss_price: stopLossPrice,
      },
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    createSimulation.mutate(buildInput(), {
      onSuccess: onCreated,
    })
  }

  const message = createSimulation.error
    ? isApiError(createSimulation.error)
      ? createSimulation.error.message
      : 'Simulation could not be created.'
    : null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Simulation</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid grid-cols-1 gap-3 md:grid-cols-6" onSubmit={handleSubmit}>
          <label className="text-sm md:col-span-2">
            <span className="mb-1 block text-xs text-muted-foreground">Type</span>
            <select
              className="h-9 w-full rounded-md border border-border bg-background px-2"
              value={simulationType}
              onChange={(event) => setSimulationType(event.target.value as 'trailing_stop' | 'oco')}
            >
              <option value="trailing_stop">Trailing stop</option>
              <option value="oco">OCO</option>
            </select>
          </label>
          <TextField label="Symbol" value={symbol} onChange={setSymbol} />
          <TextField label="Entry" value={entryPrice} onChange={setEntryPrice} />
          {simulationType === 'trailing_stop' ? (
            <TextField label="Trail" value={trailingDistance} onChange={setTrailingDistance} />
          ) : (
            <>
              <TextField label="Take profit" value={takeProfitPrice} onChange={setTakeProfitPrice} />
              <TextField label="Stop loss" value={stopLossPrice} onChange={setStopLossPrice} />
            </>
          )}
          <div className="flex items-end">
            <Button className="w-full" type="submit" disabled={createSimulation.isPending}>
              {createSimulation.isPending ? 'Creating' : 'Create'}
            </Button>
          </div>
          {message && <p className="text-sm text-destructive md:col-span-6">{message}</p>}
        </form>
      </CardContent>
    </Card>
  )
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-xs text-muted-foreground">{label}</span>
      <input
        className="h-9 w-full rounded-md border border-border bg-background px-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

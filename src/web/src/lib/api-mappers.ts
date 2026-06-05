import type { AlertRecord } from '@/types/alerts'
import type { Bot, BotSimulation } from '@/types/bot'
import type { BackendCandle, BackendTicker, CandleBar, Ticker } from '@/types/market'
import type { MarketTickerFrame } from './ws-client'

function toNumber(value: string | number | null | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

export function mapBackendTicker(ticker: BackendTicker | MarketTickerFrame): Ticker {
  return {
    symbol: ticker.symbol,
    provider: ticker.provider,
    price: toNumber(ticker.price),
    change: 0,
    changePct: toNumber(ticker.change_24h_pct),
    volume: toNumber(ticker.volume_24h),
    high: toNumber(ticker.high_24h),
    low: toNumber(ticker.low_24h),
    timestamp: ticker.timestamp,
  }
}

export function mapBackendCandle(candle: BackendCandle): CandleBar {
  return {
    time: Math.floor(new Date(candle.timestamp).getTime() / 1000),
    open: toNumber(candle.open),
    high: toNumber(candle.high),
    low: toNumber(candle.low),
    close: toNumber(candle.close),
    volume: toNumber(candle.volume),
  }
}

export function mapSimulationToBot(simulation: BotSimulation): Bot {
  const status = simulation.status === 'RUNNING'
    ? 'active'
    : simulation.status === 'TRIGGERED'
      ? 'triggered'
      : 'stopped'

  return {
    id: simulation.simulation_id,
    name: `${simulation.symbol} ${simulation.simulation_type === 'trailing_stop' ? 'Trailing Stop' : 'OCO'}`,
    symbol: simulation.symbol,
    strategy: simulation.simulation_type === 'trailing_stop' ? 'Trailing stop simulation' : 'OCO simulation',
    status,
    alertCount: simulation.alerts.length,
    lastTickAt: simulation.last_tick_at,
    createdAt: simulation.created_at,
    simulation,
  }
}

export function summarizeAlert(alert: AlertRecord) {
  return `${alert.tick.symbol} ${alert.alert_type.replaceAll('_', ' ')} at ${alert.trigger_price}`
}

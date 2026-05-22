import { apiAdapter } from '@/lib/api/adapter'
import { CandleBarSchema, SignalSchema, TickerSchema } from '@/types/market'
import { z } from 'zod'

export async function fetchCandles(symbol: string) {
  const raw = await apiAdapter.get(`/api/market/${symbol}/candles`)
  return z.array(CandleBarSchema).parse(raw)
}

export async function fetchTicker(symbol: string) {
  const raw = await apiAdapter.get(`/api/market/${symbol}/ticker`)
  return TickerSchema.parse(raw)
}

export async function fetchSignal(symbol: string) {
  const raw = await apiAdapter.get(`/api/market/${symbol}/signal`)
  return SignalSchema.parse(raw)
}

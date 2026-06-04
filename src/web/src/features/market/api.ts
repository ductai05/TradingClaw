import { api } from '@/lib/api-client'
import { mapBackendCandle, mapBackendTicker } from '@/lib/api-mappers'
import { BackendCandleSchema, BackendTickerSchema, CandleBarSchema, TickerSchema } from '@/types/market'
import { z } from 'zod'

export async function fetchCandles(symbol: string, provider = 'binance', interval = '1h', limit = 1000) {
  const raw = await api.get(`/market-data/${provider}/ohlcv/${symbol}`, {
    params: { interval, limit },
  })
  const candles = z.array(BackendCandleSchema).parse(raw).map(mapBackendCandle)
  return z.array(CandleBarSchema).parse(candles)
}

export async function fetchTicker(symbol: string, provider = 'binance') {
  const raw = await api.get(`/market-data/${provider}/ticker/${symbol}`)
  return TickerSchema.parse(mapBackendTicker(BackendTickerSchema.parse(raw)))
}

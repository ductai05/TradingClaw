import { z } from 'zod'

export const BackendTickerSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  price: z.string(),
  volume_24h: z.string(),
  change_24h_pct: z.string(),
  high_24h: z.string(),
  low_24h: z.string(),
  timestamp: z.string(),
})

export const BackendCandleSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  timestamp: z.string(),
  open: z.string(),
  high: z.string(),
  low: z.string(),
  close: z.string(),
  volume: z.string(),
})

export const CandleBarSchema = z.object({
  time: z.number(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
})

export const SignalSchema = z.object({
  symbol: z.string(),
  action: z.enum(['BUY', 'SELL', 'HOLD']),
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
  targetPrice: z.number().optional(),
  timestamp: z.string(),
})

export const TickerSchema = z.object({
  symbol: z.string(),
  provider: z.string(),
  price: z.number(),
  change: z.number(),
  changePct: z.number(),
  volume: z.number(),
  high: z.number(),
  low: z.number(),
  timestamp: z.string(),
})

export type BackendTicker = z.infer<typeof BackendTickerSchema>
export type BackendCandle = z.infer<typeof BackendCandleSchema>
export type CandleBar = z.infer<typeof CandleBarSchema>
export type Signal = z.infer<typeof SignalSchema>
export type Ticker = z.infer<typeof TickerSchema>

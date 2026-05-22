import { z } from 'zod'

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
  price: z.number(),
  change: z.number(),
  changePct: z.number(),
  volume: z.number(),
})

export type CandleBar = z.infer<typeof CandleBarSchema>
export type Signal = z.infer<typeof SignalSchema>
export type Ticker = z.infer<typeof TickerSchema>

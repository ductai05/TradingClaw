import { z } from 'zod'

export const AiForecastSchema = z.object({
  symbol: z.string(),
  action: z.enum(['BUY', 'SELL', 'HOLD']),
  confidence: z.number().min(0).max(1),
  summary: z.string(),
  evidence: z.array(z.string()),
  timestamp: z.string(),
})

export const FearGreedSchema = z.object({
  value: z.number().min(0).max(100),
  label: z.enum(['Extreme Fear', 'Fear', 'Neutral', 'Greed', 'Extreme Greed']),
  updatedAt: z.string(),
})

export type AiForecast = z.infer<typeof AiForecastSchema>
export type FearGreed = z.infer<typeof FearGreedSchema>

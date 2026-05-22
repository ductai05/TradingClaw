import { z } from 'zod'

export const BotStatusSchema = z.enum(['active', 'paused', 'error', 'stopped'])

export const BotSchema = z.object({
  id: z.string(),
  name: z.string(),
  symbol: z.string(),
  strategy: z.string(),
  status: BotStatusSchema,
  pnl: z.number(),
  pnlPct: z.number(),
  trades: z.number(),
  createdAt: z.string(),
})

export type BotStatus = z.infer<typeof BotStatusSchema>
export type Bot = z.infer<typeof BotSchema>

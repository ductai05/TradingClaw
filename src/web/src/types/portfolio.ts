import { z } from 'zod'

export const PositionSchema = z.object({
  symbol: z.string(),
  quantity: z.number(),
  avgCost: z.number(),
  currentPrice: z.number(),
  pnl: z.number(),
  pnlPct: z.number(),
})

export const PortfolioSummarySchema = z.object({
  totalValue: z.number(),
  dayChange: z.number(),
  dayChangePct: z.number(),
  positions: z.array(PositionSchema),
})

export type Position = z.infer<typeof PositionSchema>
export type PortfolioSummary = z.infer<typeof PortfolioSummarySchema>

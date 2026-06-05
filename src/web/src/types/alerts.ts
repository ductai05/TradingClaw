import { z } from 'zod'

export const AlertRecordSchema = z.object({
  alert_id: z.string(),
  simulation_id: z.string(),
  alert_type: z.string(),
  trigger_price: z.string(),
  tick: z.object({
    symbol: z.string(),
    price: z.string(),
    timestamp: z.string(),
  }),
  metadata: z.record(z.string(), z.unknown()),
  mode: z.string(),
  created_at: z.string(),
})

export const AlertListSchema = z.object({
  alerts: z.array(AlertRecordSchema),
  total: z.number(),
  limit: z.number(),
})

export interface AlertPageState {
  limit: number
}

export type AlertRecord = z.infer<typeof AlertRecordSchema>
export type AlertList = z.infer<typeof AlertListSchema>

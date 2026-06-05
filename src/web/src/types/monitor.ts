import { z } from 'zod'
import { AlertRecordSchema } from './alerts'

export const MonitorStatusSchema = z.object({
  total_simulations: z.number(),
  by_status: z.record(z.string(), z.number()),
  components: z.record(z.string(), z.string()),
  timestamp: z.string(),
})

export const MonitorAlertListSchema = z.object({
  alerts: z.array(AlertRecordSchema),
  total: z.number(),
  limit: z.number(),
})

export type MonitorStatus = z.infer<typeof MonitorStatusSchema>
export type MonitorAlertList = z.infer<typeof MonitorAlertListSchema>

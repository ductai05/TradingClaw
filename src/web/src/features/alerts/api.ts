import { api } from '@/lib/api-client'
import { AlertListSchema } from '@/types/alerts'

export async function fetchAlerts(limit: number) {
  const raw = await api.get('/monitor/alerts', { params: { limit } })
  return AlertListSchema.parse(raw)
}

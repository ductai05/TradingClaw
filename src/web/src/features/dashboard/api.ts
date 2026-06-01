import { api } from '@/lib/api-client'
import { MonitorAlertListSchema, MonitorStatusSchema } from '@/types/monitor'

export async function fetchMonitorStatus() {
  const raw = await api.get('/monitor/status')
  return MonitorStatusSchema.parse(raw)
}

export async function fetchMonitorAlerts(limit = 5) {
  const raw = await api.get('/monitor/alerts', { params: { limit } })
  return MonitorAlertListSchema.parse(raw)
}

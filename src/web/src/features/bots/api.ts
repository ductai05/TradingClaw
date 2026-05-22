import { apiAdapter } from '@/lib/api/adapter'
import { BotSchema } from '@/types/bot'
import { z } from 'zod'

export async function fetchBots() {
  const raw = await apiAdapter.get('/api/bots')
  return z.array(BotSchema).parse(raw)
}

export async function fetchBot(id: string) {
  const raw = await apiAdapter.get(`/api/bots/${id}`)
  return BotSchema.parse(raw)
}

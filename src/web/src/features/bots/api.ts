import { api } from '@/lib/api-client'
import { getBotSimulation, listBotSimulations } from './bot-simulations-api'
import {
  StopResponseSchema,
  TickResponseSchema,
  type TickInput,
} from '@/types/bot'

export { createBotSimulation } from './bot-simulations-api'

export async function fetchBots() {
  return listBotSimulations()
}

export async function fetchBot(id: string) {
  return getBotSimulation(id)
}

export async function processBotTick(simulationId: string, input: TickInput) {
  const raw = await api.post(`/bots/simulations/${simulationId}/ticks`, input)
  return TickResponseSchema.parse(raw)
}

export async function stopBotSimulation(simulationId: string) {
  const raw = await api.post(`/bots/simulations/${simulationId}/stop`)
  return StopResponseSchema.parse(raw)
}

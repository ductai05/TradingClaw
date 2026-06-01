import { api } from '@/lib/api-client'
import { mapSimulationToBot } from '@/lib/api-mappers'
import {
  BotSchema,
  BotSimulationSchema,
  StopResponseSchema,
  TickResponseSchema,
  type CreateSimulationInput,
  type TickInput,
} from '@/types/bot'
import { z } from 'zod'

export async function fetchBots() {
  const raw = await api.get('/bots/simulations')
  const simulations = z.array(BotSimulationSchema).parse(raw)
  return z.array(BotSchema).parse(simulations.map(mapSimulationToBot))
}

export async function fetchBot(id: string) {
  const raw = await api.get(`/bots/simulations/${id}`)
  return BotSchema.parse(mapSimulationToBot(BotSimulationSchema.parse(raw)))
}

export async function createBotSimulation(input: CreateSimulationInput) {
  const raw = await api.post('/bots/simulations', input)
  return BotSchema.parse(mapSimulationToBot(BotSimulationSchema.parse(raw)))
}

export async function processBotTick(simulationId: string, input: TickInput) {
  const raw = await api.post(`/bots/simulations/${simulationId}/ticks`, input)
  return TickResponseSchema.parse(raw)
}

export async function stopBotSimulation(simulationId: string) {
  const raw = await api.post(`/bots/simulations/${simulationId}/stop`)
  return StopResponseSchema.parse(raw)
}

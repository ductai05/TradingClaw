import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import {
  statusFromError,
  type ProtectedWorkflowStatus,
} from "@/lib/protected-workflow-state"
import { mapSimulationToBot } from "@/lib/api-mappers"
import {
  BotSchema,
  BotSimulationSchema,
  type Bot,
  type CreateSimulationInput,
} from "@/types/bot"
import { z } from "zod"

export function mapBotSimulationDto(dto: unknown): Bot {
  return BotSchema.parse(mapSimulationToBot(BotSimulationSchema.parse(dto)))
}

export function mapBotSimulationListDto(dto: unknown): Bot[] {
  return z.array(BotSchema).parse(
    z.array(BotSimulationSchema).parse(dto).map(mapSimulationToBot),
  )
}

export async function listBotSimulations() {
  const raw = await api.get<unknown>(API_ENDPOINTS.botSimulations)
  return mapBotSimulationListDto(raw)
}

export async function getBotSimulation(simulationId: string) {
  const raw = await api.get<unknown>(`${API_ENDPOINTS.botSimulations}/${simulationId}`)
  return mapBotSimulationDto(raw)
}

export async function retryBotSimulation(simulationId: string) {
  return getBotSimulation(simulationId)
}

export async function createBotSimulation(input: CreateSimulationInput) {
  const raw = await api.post<unknown>(API_ENDPOINTS.botSimulations, input)
  return mapBotSimulationDto(raw)
}

export async function startBotSimulation(simulationId: string) {
  const raw = await api.post<unknown>(`${API_ENDPOINTS.botSimulations}/${simulationId}/start`)
  return mapBotSimulationDto(raw)
}

export async function deleteBotSimulation(simulationId: string) {
  await api.delete(`${API_ENDPOINTS.botSimulations}/${simulationId}`)
}

export function mapBotSimulationErrorStatus(
  error: NormalizedApiError | Error,
): ProtectedWorkflowStatus {
  return statusFromError(error)
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { DASHBOARD_STATUS_QUERY_KEY } from "@/features/dashboard/hooks/use-dashboard-data"
import type { CreateSimulationInput } from "@/types/bot"
import {
  createBotSimulation,
  getBotSimulation,
  listBotSimulations,
  retryBotSimulation,
} from "./bot-simulations-api"

export const BOT_SIMULATIONS_QUERY_KEY = ["bot-simulations"] as const

function useInvalidateBotSimulationCaches() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: BOT_SIMULATIONS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ["bots"] })
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_STATUS_QUERY_KEY })
  }
}

export function useBotSimulations() {
  return useQuery({
    queryFn: listBotSimulations,
    queryKey: BOT_SIMULATIONS_QUERY_KEY,
    retry: false,
    staleTime: 30_000,
  })
}

export function useBotSimulation(simulationId: string) {
  return useQuery({
    enabled: Boolean(simulationId),
    queryFn: () => getBotSimulation(simulationId),
    queryKey: [...BOT_SIMULATIONS_QUERY_KEY, simulationId],
    retry: false,
    staleTime: 30_000,
  })
}

export function useCreateBotSimulation() {
  const invalidate = useInvalidateBotSimulationCaches()
  return useMutation({
    mutationFn: (input: CreateSimulationInput) => createBotSimulation(input),
    onSuccess: invalidate,
    retry: false,
  })
}

export function useRetryBotSimulation(simulationId: string) {
  const invalidate = useInvalidateBotSimulationCaches()
  return useMutation({
    mutationFn: () => retryBotSimulation(simulationId),
    onSuccess: invalidate,
    retry: false,
  })
}

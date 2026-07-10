import { useMutation } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'
import { processBotTick, stopBotSimulation } from '../api'
import { startBotSimulation, deleteBotSimulation } from '../bot-simulations-api'
import {
  BOT_SIMULATIONS_QUERY_KEY,
  useBotSimulation,
  useBotSimulations,
  useCreateBotSimulation,
} from '../use-bot-simulations'
import type { TickInput } from '@/types/bot'

export function useBots() {
  return useBotSimulations()
}

export function useBot(id: string) {
  return useBotSimulation(id)
}

export function useProcessBotTick(simulationId: string) {
  return useMutation({
    mutationFn: (input: TickInput) => processBotTick(simulationId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOT_SIMULATIONS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: [...BOT_SIMULATIONS_QUERY_KEY, simulationId] })
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

export function useStopBotSimulation(simulationId: string) {
  return useMutation({
    mutationFn: () => stopBotSimulation(simulationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOT_SIMULATIONS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: [...BOT_SIMULATIONS_QUERY_KEY, simulationId] })
    },
  })
}

export { useCreateBotSimulation }

export function useStartBotSimulation(simulationId: string) {
  return useMutation({
    mutationFn: () => startBotSimulation(simulationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOT_SIMULATIONS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: [...BOT_SIMULATIONS_QUERY_KEY, simulationId] })
    },
  })
}

export function useDeleteBotSimulation() {
  return useMutation({
    mutationFn: (simulationId: string) => deleteBotSimulation(simulationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOT_SIMULATIONS_QUERY_KEY })
    },
  })
}

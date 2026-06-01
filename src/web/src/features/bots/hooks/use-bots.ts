import { useMutation, useQuery } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'
import { createBotSimulation, fetchBot, fetchBots, processBotTick, stopBotSimulation } from '../api'
import type { CreateSimulationInput, TickInput } from '@/types/bot'

export function useBots() {
  return useQuery({ queryKey: ['bots'], queryFn: fetchBots, staleTime: 30_000 })
}

export function useBot(id: string) {
  return useQuery({ queryKey: ['bots', id], queryFn: () => fetchBot(id), staleTime: 30_000, enabled: !!id })
}

export function useCreateBotSimulation() {
  return useMutation({
    mutationFn: (input: CreateSimulationInput) => createBotSimulation(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bots'] })
      void queryClient.invalidateQueries({ queryKey: ['monitor-status'] })
    },
  })
}

export function useProcessBotTick(simulationId: string) {
  return useMutation({
    mutationFn: (input: TickInput) => processBotTick(simulationId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bots'] })
      void queryClient.invalidateQueries({ queryKey: ['bots', simulationId] })
      void queryClient.invalidateQueries({ queryKey: ['monitor-alerts'] })
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })
}

export function useStopBotSimulation(simulationId: string) {
  return useMutation({
    mutationFn: () => stopBotSimulation(simulationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bots'] })
      void queryClient.invalidateQueries({ queryKey: ['bots', simulationId] })
      void queryClient.invalidateQueries({ queryKey: ['monitor-status'] })
    },
  })
}

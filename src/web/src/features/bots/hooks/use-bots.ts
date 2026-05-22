import { useQuery } from '@tanstack/react-query'
import { fetchBots, fetchBot } from '../api'

export function useBots() {
  return useQuery({ queryKey: ['bots'], queryFn: fetchBots, staleTime: 30_000 })
}

export function useBot(id: string) {
  return useQuery({ queryKey: ['bots', id], queryFn: () => fetchBot(id), staleTime: 30_000, enabled: !!id })
}

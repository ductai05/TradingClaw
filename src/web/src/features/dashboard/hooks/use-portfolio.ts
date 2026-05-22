import { useQuery } from '@tanstack/react-query'
import { fetchPortfolio } from '../api'

export function usePortfolio() {
  return useQuery({ queryKey: ['portfolio'], queryFn: fetchPortfolio, staleTime: 30_000 })
}

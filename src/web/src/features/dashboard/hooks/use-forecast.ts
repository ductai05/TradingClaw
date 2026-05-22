import { useQuery } from '@tanstack/react-query'
import { fetchForecast, fetchFearGreed } from '../api'

export function useForecast() {
  return useQuery({ queryKey: ['forecast'], queryFn: fetchForecast, staleTime: 60_000 })
}

export function useFearGreed() {
  return useQuery({ queryKey: ['fear-greed'], queryFn: fetchFearGreed, staleTime: 60_000 })
}

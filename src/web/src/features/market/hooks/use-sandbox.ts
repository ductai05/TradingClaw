import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  fetchSandboxBalances,
  fetchSandboxOrderDetail,
  fetchSandboxOrderHistory,
  placeSandboxOrder,
} from "../sandbox-api"
import type { SandboxOrderRequest } from "../types"

export function useSandboxBalances(options?: { enabled?: boolean; refetchInterval?: number }) {
  return useQuery({
    queryKey: ["sandbox-balances"],
    queryFn: fetchSandboxBalances,
    staleTime: 1000 * 30, // 30s
    ...options,
  })
}

export function useSandboxOrderHistory(symbol?: string) {
  return useQuery({
    queryKey: ["sandbox-orders", symbol ?? "all"],
    queryFn: () => fetchSandboxOrderHistory(symbol, { limit: 25 }),
    staleTime: 1000 * 20,
  })
}

export function useSandboxOrderDetail(orderId?: string | null) {
  return useQuery({
    queryKey: ["sandbox-orders", "detail", orderId],
    queryFn: () => fetchSandboxOrderDetail(orderId ?? ""),
    enabled: Boolean(orderId),
    staleTime: 1000 * 30,
  })
}

export function usePlaceSandboxOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (order: SandboxOrderRequest) => placeSandboxOrder(order),
    onSuccess: () => {
      // Invalidate balances after a trade
      queryClient.invalidateQueries({ queryKey: ["sandbox-balances"] })
      queryClient.invalidateQueries({ queryKey: ["sandbox-orders"] })
    }
  })
}

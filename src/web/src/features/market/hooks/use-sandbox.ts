import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { fetchSandboxBalances, placeSandboxOrder } from "../sandbox-api"
import type { SandboxOrderRequest } from "../types"

export function useSandboxBalances() {
  return useQuery({
    queryKey: ["sandbox-balances"],
    queryFn: fetchSandboxBalances,
    staleTime: 1000 * 30, // 30s
  })
}

export function usePlaceSandboxOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (order: SandboxOrderRequest) => placeSandboxOrder(order),
    onSuccess: () => {
      // Invalidate balances after a trade
      queryClient.invalidateQueries({ queryKey: ["sandbox-balances"] })
    }
  })
}

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { SandboxBalance, SandboxOrderRequest, SandboxOrderResult } from "./types"

const isMock = import.meta.env.VITE_ENABLE_MOCKS === "true"

export async function fetchSandboxBalances(): Promise<SandboxBalance[]> {
  if (isMock) {
    await new Promise(r => setTimeout(r, 800))
    return [
      { asset: "USDT", free: "10000.00", locked: "0.00" },
      { asset: "BTC", free: "0.50000", locked: "0.00" },
      { asset: "ETH", free: "5.0000", locked: "0.00" }
    ]
  }

  const response = await apiClient.get<{ balances: SandboxBalance[] }>(API_ENDPOINTS.sandboxBalances)
  return response.data.balances
}

export async function placeSandboxOrder(order: SandboxOrderRequest): Promise<SandboxOrderResult> {
  if (isMock) {
    await new Promise(r => setTimeout(r, 1200))
    return {
      orderId: `mock-${Date.now()}`,
      status: "FILLED",
      symbol: order.symbol,
      side: order.side,
      executedQty: order.quantity || order.quote_order_qty || "0",
      price: order.price || "68500.00"
    }
  }

  const response = await apiClient.post<SandboxOrderResult>(API_ENDPOINTS.sandboxOrders, order)
  return response.data
}

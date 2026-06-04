import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"

export type SignalDirection = "BUY" | "SELL"

export interface TradingSignal {
  id: string
  asset_symbol: string
  timeframe: string
  direction: SignalDirection
  confidence_score: string | number
  forecasted_at: string
  factors?: ShapFactor[]
}

export interface ShapFactor {
  feature_name: string
  feature_value?: string | null
  shap_value: string | number
  rank: number
}

export interface SignalExplanation {
  signal_id: string
  language: "vi"
  explanation: string
  factors: ShapFactor[]
  fallback_used: boolean
}

export interface SignalOrderPreview {
  signal_id: string
  mode: "sandbox"
  asset_symbol: string
  direction: SignalDirection
  quantity: string | number
  order_type: "MARKET" | "LIMIT"
  warning: string
}

export async function getSignals(assetSymbol = "BTCUSDT", limit = 5) {
  const response = await api.get<{ items: TradingSignal[]; total: number }>(
    API_ENDPOINTS.signals,
    { params: { asset_symbol: assetSymbol, limit } },
  )
  return response
}

export async function getSignalExplanation(signalId: string) {
  return api.get<SignalExplanation>(API_ENDPOINTS.signalExplanation(signalId))
}

export async function createSignalOrderPreview(signalId: string, quantity: number) {
  return api.post<SignalOrderPreview>(API_ENDPOINTS.signalOrderPreview(signalId), {
    quantity,
    order_type: "MARKET",
  })
}

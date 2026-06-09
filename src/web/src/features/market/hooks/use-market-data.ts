import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import {
  fetchAssetSummaries,
  fetchOrderBook,
  fetchRecentTrades,
} from "../api"

export function useAssetSummaries(provider = "binance") {
  return useQuery({
    queryKey: ["market-asset-summaries", provider],
    queryFn: () => fetchAssetSummaries(provider, { limit: 50, quoteAsset: "USDT" }),
    staleTime: 1000 * 30,
  })
}

export function useSelectedAssetSummary(symbol: string, provider = "binance") {
  const summaries = useAssetSummaries(provider)
  const selectedAsset = useMemo(
    () =>
      summaries.data?.assets.find(
        (asset) => asset.symbol.toUpperCase() === symbol.toUpperCase(),
      ) ?? null,
    [summaries.data?.assets, symbol],
  )

  return {
    ...summaries,
    selectedAsset,
  }
}

export function useOrderBook(symbol: string, provider = "binance", depth = 20) {
  return useQuery({
    queryKey: ["market-order-book", provider, symbol, depth],
    queryFn: () => fetchOrderBook(symbol, provider, depth),
    staleTime: 1000 * 10,
    enabled: Boolean(symbol),
  })
}

export function useRecentTrades(symbol: string, provider = "binance", limit = 30) {
  return useQuery({
    queryKey: ["market-recent-trades", provider, symbol, limit],
    queryFn: () => fetchRecentTrades(symbol, provider, limit),
    staleTime: 1000 * 10,
    enabled: Boolean(symbol),
  })
}

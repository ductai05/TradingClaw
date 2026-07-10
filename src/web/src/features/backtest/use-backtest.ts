import { useMutation, useQuery } from "@tanstack/react-query"
import { queryClient } from "@/lib/query-client"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import { normalizeApiError } from "@/lib/api-errors"
import { getBacktestResult, listBacktestResults, runBacktest } from "./api"
import type { BacktestRequest } from "./types"

export const BACKTEST_RESULTS_QUERY_KEY = ["backtest", "results"] as const

export function useBacktestResults() {
  return useQuery({
    queryKey: BACKTEST_RESULTS_QUERY_KEY,
    queryFn: listBacktestResults,
  })
}

export function useBacktestResult(id: string | null) {
  return useQuery({
    queryKey: [...BACKTEST_RESULTS_QUERY_KEY, id],
    queryFn: () => getBacktestResult(id as string),
    enabled: Boolean(id),
  })
}

export function useRunBacktest() {
  return useMutation({
    mutationFn: (request: BacktestRequest) => runBacktest(request),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: BACKTEST_RESULTS_QUERY_KEY })
      notifySuccess(
        "Backtest complete",
        `${result.symbol} · ${result.metrics.num_trades} trades · ${result.metrics.total_return_pct.toFixed(2)}% return`,
      )
    },
    onError: (error) => {
      const normalized = normalizeApiError(error)
      notifyError("Backtest failed", normalized.message)
    },
  })
}

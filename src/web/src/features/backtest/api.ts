import { api } from "@/lib/api-client"
import {
  BacktestResultSchema,
  BacktestResultSummarySchema,
  type BacktestRequest,
  type BacktestResult,
  type BacktestResultSummary,
} from "./types"

export async function runBacktest(request: BacktestRequest): Promise<BacktestResult> {
  const raw = await api.post("/backtest/run", request)
  return BacktestResultSchema.parse(raw)
}

export async function listBacktestResults(): Promise<BacktestResultSummary[]> {
  const raw = await api.get<unknown[]>("/backtest/results")
  return BacktestResultSummarySchema.array().parse(raw)
}

export async function getBacktestResult(id: string): Promise<BacktestResult> {
  const raw = await api.get(`/backtest/results/${id}`)
  return BacktestResultSchema.parse(raw)
}

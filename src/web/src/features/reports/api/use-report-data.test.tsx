import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  useReportAnomalies,
  useReportForecast,
  useReportSentiment,
  useReportSignals,
} from "./use-report-data"

const alertDto = {
  alert_id: "alert-1",
  simulation_id: "sim-1",
  alert_type: "take_profit_triggered",
  trigger_price: "69000.00",
  tick: {
    symbol: "BTCUSDT",
    price: "69000.00",
    timestamp: "2026-06-03T00:00:00.000Z",
  },
  metadata: {},
  mode: "simulation",
  created_at: "2026-06-03T00:01:00.000Z",
}

const simulationDto = {
  alerts: [alertDto],
  config: { entry_price: "50000.00", take_profit_price: "69000.00", stop_loss_price: "48000.00" },
  created_at: "2026-06-02T00:00:00.000Z",
  execution_intent: { enabled: false },
  last_tick_at: "2026-06-03T00:01:00.000Z",
  order_execution: null,
  runtime_state: {},
  simulation_id: "sim-1",
  simulation_type: "oco",
  status: "TRIGGERED",
  symbol: "BTCUSDT",
  updated_at: "2026-06-03T00:01:00.000Z",
  user_id: "user-1",
}

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function Probe({ period = "this-week" }: { period?: "this-week" | "last-week" | "this-month" | "custom" }) {
  const forecast = useReportForecast("BTCUSDT", period)
  const anomalies = useReportAnomalies("BTCUSDT", period)
  const signals = useReportSignals()
  const sentiment = useReportSentiment()

  return (
    <div>
      <div data-testid="forecast-state">
        {forecast.isError ? "error" : forecast.isLoading ? "loading" : forecast.data?.data.length ? "ready" : "empty"}
      </div>
      <div data-testid="forecast-count">{forecast.data?.data.length ?? 0}</div>
      <div data-testid="anomaly-count">{anomalies.data?.data.length ?? 0}</div>
      <div data-testid="signal-count">{signals.data?.length ?? 0}</div>
      <div data-testid="sentiment-count">{sentiment.data?.data.length ?? 0}</div>
      <div data-testid="sentiment-state">{sentiment.data?.status.state ?? "loading"}</div>
    </div>
  )
}

function renderProbe(period?: "this-week" | "last-week" | "this-month" | "custom") {
  return render(
    <QueryClientProvider client={createTestClient()}>
      <Probe period={period} />
    </QueryClientProvider>,
  )
}

describe("report data hooks", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
    vi.unstubAllEnvs()
  })

  it("returns explicit mock data without backend requests", async () => {
    vi.stubEnv("VITE_USE_MOCK_DATA", "true")
    let calls = 0
    installApiMock(() => {
      calls += 1
      return []
    })

    renderProbe()

    await waitFor(() => expect(screen.getByTestId("forecast-state").textContent).toBe("ready"))
    expect(Number(screen.getByTestId("forecast-count").textContent)).toBeGreaterThan(0)
    expect(Number(screen.getByTestId("anomaly-count").textContent)).toBeGreaterThan(0)
    expect(Number(screen.getByTestId("signal-count").textContent)).toBeGreaterThan(0)
    expect(Number(screen.getByTestId("sentiment-count").textContent)).toBeGreaterThan(0)
    expect(calls).toBe(0)
  })

  it("loads real report data through backend hooks when mock mode is disabled", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.mlKronosForecastHistory) {
        return {
          state: "available",
          source: "ml_result_persistence",
          count: 1,
          limit: 1,
          forecasts: [
            {
              id: "22222222-2222-4222-8222-222222222222",
              model_run_id: "11111111-1111-4111-8111-111111111111",
              visibility: "public_market",
              symbol: "BTCUSDT",
              timeframe: "4h",
              horizon: 12,
              forecast_points: [{ timestamp: "2026-06-03T04:00:00.000Z", close: "69000.00" }],
              source_candle_window: { candle_count: 96 },
              advisory: "not_trading_advice",
              generated_at: "2026-06-03T00:02:00.000Z",
              expires_at: "2026-06-03T04:02:00.000Z",
              is_stale: false,
              metadata: {},
            },
          ],
        }
      }
      if (config.url === API_ENDPOINTS.mlIsolationForestAnomalyHistory) {
        return {
          state: "available",
          source: "ml_result_persistence",
          count: 1,
          limit: 10,
          anomalies: [
            {
              id: "44444444-4444-4444-8444-444444444444",
              model_run_id: "11111111-1111-4111-8111-111111111111",
              visibility: "public_market",
              symbol: "BTCUSDT",
              timeframe: "4h",
              anomaly_score: "0.91",
              threshold: "0.80",
              is_anomaly: true,
              severity: "high",
              source_feature_window: { latest_close: "68500.00" },
              generated_at: "2026-06-03T00:02:00.000Z",
              is_stale: false,
              metadata: {},
            },
          ],
        }
      }
      if (config.url === API_ENDPOINTS.mlFinbertSentimentHistory) {
        return {
          state: "empty",
          source: "ml_result_persistence",
          count: 0,
          limit: 14,
          sentiment: [],
          message: "No persisted sentiment.",
        }
      }
      if (config.url === "/bots/simulations") return [simulationDto]
      return []
    })

    renderProbe("this-month")

    await waitFor(() => expect(screen.getByTestId("forecast-state").textContent).toBe("ready"))
    expect(screen.getByTestId("forecast-count").textContent).toBe("1")
    expect(screen.getByTestId("anomaly-count").textContent).toBe("1")
    expect(screen.getByTestId("signal-count").textContent).toBe("1")
    expect(screen.getByTestId("sentiment-count").textContent).toBe("0")
    expect(screen.getByTestId("sentiment-state").textContent).toBe("unavailable")
  })

  it("surfaces real API failures instead of silently using mocks", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.mlKronosForecastHistory) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        })
      }
      return []
    })

    renderProbe()

    await waitFor(() => expect(screen.getByTestId("forecast-state").textContent).toBe("error"))
    expect(screen.getByTestId("forecast-count").textContent).toBe("0")
  })
})

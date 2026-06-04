import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  useReportAlerts,
  useReportForecast,
  useReportSentiment,
  useReportSignals,
} from "./use-report-data"

const candleDto = {
  symbol: "BTCUSDT",
  provider: "binance",
  timestamp: "2026-06-03T00:00:00.000Z",
  open: "68000.00",
  high: "69000.00",
  low: "67000.00",
  close: "68500.00",
  volume: "120.5",
}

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
  const alerts = useReportAlerts()
  const signals = useReportSignals()
  const sentiment = useReportSentiment()

  return (
    <div>
      <div data-testid="forecast-state">
        {forecast.isError ? "error" : forecast.isLoading ? "loading" : forecast.data?.length ? "ready" : "empty"}
      </div>
      <div data-testid="forecast-count">{forecast.data?.length ?? 0}</div>
      <div data-testid="alert-count">{alerts.data?.length ?? 0}</div>
      <div data-testid="signal-count">{signals.data?.length ?? 0}</div>
      <div data-testid="sentiment-count">{sentiment.data?.length ?? 0}</div>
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
    expect(Number(screen.getByTestId("alert-count").textContent)).toBeGreaterThan(0)
    expect(Number(screen.getByTestId("signal-count").textContent)).toBeGreaterThan(0)
    expect(Number(screen.getByTestId("sentiment-count").textContent)).toBeGreaterThan(0)
    expect(calls).toBe(0)
  })

  it("loads real report data through backend hooks when mock mode is disabled", async () => {
    installApiMock((config) => {
      if (config.url?.includes("/ohlcv/")) return [candleDto]
      if (config.url === "/monitor/alerts") return { alerts: [alertDto], total: 1, limit: 10 }
      if (config.url === "/bots/simulations") return [simulationDto]
      return []
    })

    renderProbe("this-month")

    await waitFor(() => expect(screen.getByTestId("forecast-state").textContent).toBe("ready"))
    expect(screen.getByTestId("forecast-count").textContent).toBe("1")
    expect(screen.getByTestId("alert-count").textContent).toBe("1")
    expect(screen.getByTestId("signal-count").textContent).toBe("1")
    expect(screen.getByTestId("sentiment-count").textContent).toBe("0")
  })

  it("surfaces real API failures instead of silently using mocks", async () => {
    installApiMock((config) => {
      if (config.url?.includes("/ohlcv/")) {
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

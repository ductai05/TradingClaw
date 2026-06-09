import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import Reports from "."

vi.mock("lightweight-charts", () => ({
  ColorType: { Solid: "Solid" },
  LineSeries: "LineSeries",
  createChart: () => ({
    addSeries: () => ({ setData: vi.fn() }),
    applyOptions: vi.fn(),
    remove: vi.fn(),
    timeScale: () => ({ fitContent: vi.fn() }),
  }),
}))

vi.mock("@/hooks/use-theme", () => ({
  useTheme: () => ({ theme: "light" }),
}))

const alertDto = {
  alert_id: "alert-1",
  simulation_id: "sim-1",
  alert_type: "trailing_stop_triggered",
  trigger_price: "50900.00",
  tick: {
    symbol: "BTCUSDT",
    price: "50900.00",
    timestamp: "2026-06-03T00:00:00.000Z",
  },
  metadata: {},
  mode: "simulation",
  created_at: "2026-06-03T00:01:00.000Z",
}

const simulationDto = {
  alerts: [alertDto],
  config: { entry_price: "50000.00", trailing_distance: "2000.00" },
  created_at: "2026-06-02T00:00:00.000Z",
  execution_intent: { enabled: false },
  last_tick_at: "2026-06-03T00:01:00.000Z",
  order_execution: null,
  runtime_state: { peak_price: "53000.00" },
  simulation_id: "sim-1",
  simulation_type: "trailing_stop",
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

function renderReports() {
  return render(
    <QueryClientProvider client={createTestClient()}>
      <Reports />
    </QueryClientProvider>,
  )
}

describe("Reports page", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
    vi.unstubAllEnvs()
  })

  it("renders fallback data when VITE_USE_MOCK_DATA is true", async () => {
    vi.stubEnv("VITE_USE_MOCK_DATA", "true")

    renderReports()

    expect(await screen.findByText("Machine Learning Reports")).toBeDefined()
    expect(screen.getAllByText(/Demo fallback/i).length).toBeGreaterThan(0)
    expect(screen.getByText("Market Sentiment (FinBERT)")).toBeDefined()
    expect((await screen.findAllByText(/BTCUSDT/)).length).toBeGreaterThan(0)
  })

  it("renders real mapped report data and a real-mode sentiment empty state", async () => {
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
              timeframe: "1h",
              horizon: 12,
              forecast_points: [{ timestamp: "2026-06-03T01:00:00.000Z", close: "69000.00" }],
              source_candle_window: { candle_count: 96 },
              advisory: "not_trading_advice",
              generated_at: "2026-06-03T00:02:00.000Z",
              expires_at: "2026-06-03T01:02:00.000Z",
              is_stale: true,
              metadata: { model_name: "kronos" },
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
              timeframe: "1h",
              anomaly_score: "0.91",
              threshold: "0.80",
              is_anomaly: true,
              severity: "high",
              source_feature_window: {},
              generated_at: "2026-06-03T00:02:00.000Z",
              is_stale: false,
              metadata: { model_name: "isolation-forest" },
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

    renderReports()

    expect(await screen.findByText(/Isolation Forest anomaly/i)).toBeDefined()
    expect(screen.getByText(/Simulation triggered/i)).toBeDefined()
    expect(screen.getByText(/FinBERT sentiment unavailable/i)).toBeDefined()
    expect(screen.getByText("Stale")).toBeDefined()
    expect(screen.getAllByText(/informational only and not trading advice/i).length).toBeGreaterThan(0)
    expect(screen.getByText("Simulation Signal History")).toBeDefined()
  })

  it("lets users open and change the period selector", async () => {
    vi.stubEnv("VITE_USE_MOCK_DATA", "true")
    const user = userEvent.setup()

    renderReports()

    await user.click(await screen.findByRole("button", { name: /report period/i }))
    const listbox = screen.getByRole("listbox")
    expect(within(listbox).getByText("Last Week")).toBeDefined()

    await user.click(within(listbox).getByText("This Month"))
    expect(screen.getAllByText(/This Month/i).length).toBeGreaterThan(0)
  })

  it("renders API error states without substituting fallback data in real mode", async () => {
    installApiMock((config) => {
      if (
        config.url === API_ENDPOINTS.mlKronosForecastHistory ||
        config.url === API_ENDPOINTS.mlIsolationForestAnomalyHistory
      ) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        })
      }
      if (config.url === API_ENDPOINTS.mlFinbertSentimentHistory) {
        return {
          state: "empty",
          source: "ml_result_persistence",
          count: 0,
          limit: 14,
          sentiment: [],
        }
      }
      if (config.url === "/bots/simulations") return []
      return []
    })

    renderReports()

    expect(await screen.findByText("Forecast data unavailable")).toBeDefined()
    expect(screen.queryByText(/Demo fallback/i)).toBeNull()
    expect(screen.getByText("Anomaly data unavailable")).toBeDefined()
    expect(screen.getByText("No bot simulations yet")).toBeDefined()
  })
})

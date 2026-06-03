import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { ThemeProvider } from "@/providers/theme-provider"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import Dashboard from "."

vi.mock("@/components/shared/toast-events", () => ({
  notifyDashboardAlert: vi.fn(),
}))

vi.mock("lightweight-charts", () => ({
  CandlestickSeries: "CandlestickSeries",
  ColorType: { Solid: "solid" },
  HistogramSeries: "HistogramSeries",
  createChart: vi.fn(() => ({
    addSeries: vi.fn(() => ({ setData: vi.fn() })),
    applyOptions: vi.fn(),
    priceScale: vi.fn(() => ({ applyOptions: vi.fn() })),
    remove: vi.fn(),
    timeScale: vi.fn(() => ({ fitContent: vi.fn() })),
  })),
}))

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function renderDashboard() {
  return render(
    <ThemeProvider>
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  )
}

describe("Dashboard page", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({
        addListener: vi.fn(),
        addEventListener: vi.fn(),
        matches: false,
        removeListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    })
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("keeps alert widgets usable when monitor status fails", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.monitorStatus) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Status unavailable.",
          retryable: true,
        })
      }
      return {
        total: 1,
        limit: 5,
        alerts: [
          {
            alert_id: "alert-1",
            simulation_id: "sim-1",
            alert_type: "stop_loss_triggered",
            trigger_price: "68420",
            tick: { symbol: "BTCUSDT", price: "68420", timestamp: "2026-06-02T00:00:00.000Z" },
            metadata: {},
            mode: "paper",
            created_at: "2026-06-02T00:01:00.000Z",
          },
        ],
      }
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Bot status unavailable")).toBeDefined()
      expect(screen.getAllByText("BTCUSDT").length).toBeGreaterThan(0)
      expect(screen.getByText("stop loss triggered at 68420")).toBeDefined()
    })
  })

  it("keeps bot status usable when monitor alerts fail", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.monitorAlerts) {
        throw new NormalizedApiError({
          code: "unauthorized",
          message: "Alerts require auth.",
          retryable: false,
          status: 401,
        })
      }
      return {
        total_simulations: 3,
        by_status: { running: 2, triggered: 1, stopped: 0 },
        components: { backend: "ok" },
        timestamp: "2026-06-02T00:00:00.000Z",
      }
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Running")).toBeDefined()
      expect(screen.getByText("2")).toBeDefined()
      expect(screen.getByText("Dashboard alerts require authentication")).toBeDefined()
    })
  })
})

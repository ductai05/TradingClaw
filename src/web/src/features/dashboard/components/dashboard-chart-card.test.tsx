import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { ThemeProvider } from "@/providers/theme-provider"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { DashboardChartCard } from "./dashboard-chart-card"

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

function renderCard() {
  return render(
    <ThemeProvider>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <DashboardChartCard />
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  )
}

describe("DashboardChartCard", () => {
  beforeEach(() => {
    restoreApiMock()
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    })
  })

  it("renders BUY and SELL signal markers", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.signals)
      return {
        total: 2,
        items: [
          { id: "sig-1", asset_symbol: "BTCUSDT", timeframe: "1h", direction: "BUY", confidence_score: 0.82, forecasted_at: "2026-06-04T00:00:00Z" },
          { id: "sig-2", asset_symbol: "BTCUSDT", timeframe: "1h", direction: "SELL", confidence_score: 0.68, forecasted_at: "2026-06-04T01:00:00Z" },
        ],
      }
    })

    renderCard()

    await waitFor(() => {
      expect(screen.getByText("BUY 82%")).toBeDefined()
      expect(screen.getByText("SELL 68%")).toBeDefined()
    })
  })
})

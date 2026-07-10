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

function responseFor(url?: string) {
  if (url === API_ENDPOINTS.dashboardPortfolio) {
    return {
      state: "available",
      source: "portfolio_snapshots",
      items: [
        {
          exchange: "binance",
          state: "available",
          base_currency: "USD",
          total_value: "125000",
          absolute_change: "2400",
          percent_change: "1.8",
          last_updated_at: "2026-06-02T00:00:00.000Z",
          trend: [],
        },
      ],
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  if (url === API_ENDPOINTS.sandboxBalances) {
    return {
      balances: [
        { asset: "USDT", free: "10000.00", locked: "0.00" },
        { asset: "BTC", free: "0.50000", locked: "0.00" },
        { asset: "ETH", free: "5.0000", locked: "0.00" },
      ],
    }
  }
  if (url === API_ENDPOINTS.dashboardPortfolioHistory) {
    return {
      state: "available",
      source: "portfolio_snapshots",
      base_currency: "USD",
      points: [
        {
          id: "550e8400-e29b-41d4-a716-446655440000",
          timestamp: "2026-06-01T00:00:00.000Z",
          total_value: "100000",
          base_currency: "USD",
          source: "portfolio_snapshots",
        },
        {
          id: "550e8400-e29b-41d4-a716-446655440001",
          timestamp: "2026-06-02T00:00:00.000Z",
          total_value: "125000",
          base_currency: "USD",
          source: "portfolio_snapshots",
        },
      ],
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  if (url && url.startsWith(API_ENDPOINTS.dashboardMarketTrend)) {
    const symbol = url.split("/").pop() || "BTCUSDT"
    return {
      state: "available",
      symbol: symbol,
      provider: "binance",
      source: "binance_testnet",
      interval: "1h",
      ticker: {
        symbol: symbol,
        provider: "binance",
        price: "68420.50",
        volume_24h: "1234.5",
        change_24h_pct: "1.25",
        high_24h: "69000",
        low_24h: "67100",
        timestamp: "2026-06-02T02:00:00.000Z",
      },
      candles: [
        {
          symbol: symbol,
          provider: "binance",
          timestamp: "2026-06-02T00:00:00.000Z",
          open: 68000,
          high: 68500,
          low: 67900,
          close: 68200,
          volume: 10,
        },
        {
          symbol: symbol,
          provider: "binance",
          timestamp: "2026-06-02T01:00:00.000Z",
          open: 68200,
          high: 68600,
          low: 68100,
          close: 68420,
          volume: 15,
        },
      ],
      unsupported: {},
      last_updated_at: "2026-06-02T02:00:00.000Z",
    }
  }
  if (url === API_ENDPOINTS.dashboardBotStatus) {
    return {
      state: "available",
      source: "simulation_store",
      mode: "in_memory_simulation",
      durable: false,
      total_simulations: 3,
      by_status: { running: 2, triggered: 1, stopped: 0 },
      message: "Bot status reflects current in-memory simulations only.",
      last_updated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  if (url === API_ENDPOINTS.dashboardAlerts) {
    return {
      state: "available",
      source: "simulation_store",
      scope: "simulation_system_alerts",
      durable: false,
      total: 1,
      limit: 5,
      message: "Recent alerts are simulation/system alerts only.",
      last_updated_at: "2026-06-02T00:00:00.000Z",
      alerts: [
        {
          alert_id: "alert-1",
          simulation_id: "sim-1",
          alert_type: "stop_loss_triggered",
          trigger_price: "68420",
          tick: {
            symbol: "BTCUSDT",
            price: "68420",
            timestamp: "2026-06-02T00:00:00.000Z",
          },
          metadata: {},
          mode: "simulation",
          created_at: "2026-06-02T00:01:00.000Z",
        },
      ],
    }
  }
  if (url === API_ENDPOINTS.dashboardNews) {
    return {
      state: "available",
      articles: [
        {
          id: "news-1",
          title: "Bitcoin climbs above $69,000 as ETF inflows resume",
          snippet: "Bitcoin rallied after institutional investors resumed massive buying of spot Bitcoin exchange-traded funds.",
          source: "https://www.reuters.com/technology/bitcoin-climbs-above-69000-etf-inflows-resume-2024-03-25/",
          publishedAt: "2026-06-02T00:00:00.000Z",
          sentiment: "positive",
          confidence: 0.85,
          mentionedAssets: ["BTCUSDT"],
        },
      ],
    }
  }
  if (url === API_ENDPOINTS.mlStatus) {
    return {
      state: "available",
      gateway_status: "available",
      kronos: {
        state: "available",
        model_name: "kronos",
        model_version: "safe",
      },
      finbert: {
        state: "unavailable",
        reason: "ml_service_not_configured",
        message: "FinBERT unavailable.",
      },
      isolation_forest: {
        state: "available",
        model_name: "isolation-forest",
      },
      checked_at: "2026-06-02T00:00:00.000Z",
      message: "ML gateway is available.",
    }
  }
  if (url === API_ENDPOINTS.mlFinbertSentiment) {
    return {
      state: "available",
      label: "positive",
      score: "0.95",
      confidence: "0.95",
      probabilities: { positive: 0.95, neutral: 0.03, negative: 0.02 },
      model_name: "finbert",
      model_version: "1.0",
      generated_at: "2026-06-02T00:00:00.000Z",
    }
  }
  return {
    state: "connected",
    components: [],
    unsupported: {},
    checked_at: "2026-06-02T00:00:00.000Z",
  }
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

  it("renders Phase E0 dashboard layout and data successfully", async () => {
    installApiMock((config) => responseFor(config.url))

    renderDashboard()

    await waitFor(() => {
      expect(screen.getAllByText("$125,000.00").length).toBeGreaterThan(0)
      expect(screen.getByText("Portfolio Value")).toBeDefined()
      expect(screen.getByText("Market Trend")).toBeDefined()
      expect(screen.getByText("Recent Alerts")).toBeDefined()
      expect(screen.getByText("Financial News")).toBeDefined()
      expect(screen.getByText("stop loss triggered at 68420")).toBeDefined()
    })
  })

  it("renders unavailable portfolio and empty history without fake values", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          base_currency: "USD",
          total_value: null,
          absolute_change: null,
          percent_change: null,
          unavailable_reason: "portfolio_snapshot_writer_missing",
          message: null,
        }
      }
      if (config.url === API_ENDPOINTS.dashboardPortfolioHistory) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          base_currency: "USD",
          points: [],
          unavailable_reason: "portfolio_snapshot_writer_missing",
          message: "Portfolio history is unavailable.",
        }
      }
      return responseFor(config.url)
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Portfolio value unavailable")).toBeDefined()
      expect(screen.getByText("Portfolio snapshots are unavailable because no snapshot writer has produced user-owned values yet.")).toBeDefined()
    })
    expect(screen.queryByText("$125,000.00")).toBeNull()
  })

  it("renders stale portfolio state from the backend contract", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        return {
          state: "stale",
          source: "portfolio_snapshots",
          items: [
            {
              exchange: "binance",
              state: "stale",
              base_currency: "USD",
              total_value: "125000",
              absolute_change: null,
              percent_change: null,
              last_updated_at: "2026-06-01T00:00:00.000Z",
              trend: [],
              message: "Portfolio snapshot is stale.",
            },
          ],
          last_updated_at: "2026-06-01T00:00:00.000Z",
          message: "Portfolio snapshot is stale.",
        }
      }
      return responseFor(config.url)
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getAllByText("stale").length).toBeGreaterThan(0)
      expect(screen.getAllByText("Change unavailable").length).toBeGreaterThan(0)
    })
  })

  it("keeps independent widgets usable when portfolio endpoint fails", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Portfolio unavailable.",
          retryable: true,
        })
      }
      return responseFor(config.url)
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Portfolio value unavailable")).toBeDefined()
      expect(screen.getByText("Recent Alerts")).toBeDefined()
      expect(screen.getByText("Market Trend")).toBeDefined()
    })
  })

  it("renders empty alerts timeline state", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardAlerts) {
        return {
          state: "empty",
          source: "simulation_store",
          scope: "simulation_system_alerts",
          durable: false,
          total: 0,
          limit: 5,
          message: "No simulation or system alerts received.",
          last_updated_at: "2026-06-02T00:00:00.000Z",
          alerts: [],
        }
      }
      return responseFor(config.url)
    })

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("No simulation or system alerts received.")).toBeDefined()
    })
  })

  it("renders zero balance layout when exchange credentials are not configured", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          items: [],
          unavailable_reason: "portfolio_snapshot_writer_missing",
          message: "Portfolio value is unavailable because no API credentials are configured.",
        }
      }
      if (config.url === API_ENDPOINTS.dashboardPortfolioHistory) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          base_currency: "USD",
          points: [],
          unavailable_reason: "portfolio_snapshot_writer_missing",
          message: "Portfolio history is unavailable.",
        }
      }
      if (String(config.url).includes("/sandbox/balances")) {
        throw new NormalizedApiError({
          code: "not_found",
          message: "Exchange credential not found.",
          status: 404,
          retryable: false,
        })
      }
      return responseFor(config.url)
    })

    renderDashboard()

    await waitFor(() => {
      // PortfolioValueCard should show $0.00 total and 0.00 USDT
      const balanceElements = screen.getAllByText((content) => content.includes("0.00"))
      expect(balanceElements.length).toBeGreaterThan(0)
    })
    expect(screen.queryByText("Portfolio value unavailable")).toBeNull()
  })
})

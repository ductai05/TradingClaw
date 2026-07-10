import { beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  getDashboardAlerts,
  getDashboardBotStatus,
  getDashboardMarketTrend,
  getDashboardPortfolio,
  getDashboardPortfolioHistory,
  getDashboardRecentActivity,
  getDashboardStatus,
  getDashboardNews,
  mapDashboardBackendStatusDto,
  mapDashboardBotStatusDto,
  mapDashboardErrorStatus,
  mapDashboardMarketTrendDto,
  mapDashboardPortfolioDto,
  mapDashboardPortfolioHistoryDto,
  mapDashboardRecentActivityDto,
} from "./dashboard-api"

const unsupported = {
  ai_prediction: {
    state: "unavailable",
    reason: "phase_f_not_implemented",
    source: "not_implemented",
    message: "AI prediction remains unavailable until a backend-mediated Phase F ML contract exists.",
  },
  news: {
    state: "unavailable",
    reason: "news_contract_not_implemented",
    source: "not_implemented",
    message: "News is unavailable because no sanitized backend news source exists.",
  },
  sentiment: {
    state: "unavailable",
    reason: "phase_f_not_implemented",
    source: "not_implemented",
    message: "Sentiment is unavailable until backend mediation exists.",
  },
  ml: {
    state: "unavailable",
    reason: "ml_gateway_not_implemented",
    source: "not_implemented",
    message: "ML gateway data is unavailable in Phase E0.",
  },
}

function marketTrendDto() {
  return {
    state: "available",
    symbol: "BTCUSDT",
    provider: "binance",
    source: "binance_testnet",
    interval: "1h",
    ticker: {
      symbol: "BTCUSDT",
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
        symbol: "BTCUSDT",
        provider: "binance",
        timestamp: "2026-06-02T00:00:00.000Z",
        open: "68000",
        high: "68500",
        low: "67900",
        close: "68400",
        volume: "21.5",
      },
      {
        symbol: "BTCUSDT",
        provider: "binance",
        timestamp: "2026-06-02T01:00:00.000Z",
        open: "68400",
        high: "68600",
        low: "68100",
        close: "68420.50",
        volume: "18.25",
      },
    ],
    unsupported,
    last_updated_at: "2026-06-02T02:00:00.000Z",
  }
}

describe("dashboard-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("maps unavailable portfolio summary without fabricating values", () => {
    const mapped = mapDashboardPortfolioDto({
      state: "unavailable",
      source: "portfolio_snapshots",
      base_currency: "USD",
      total_value: null,
      absolute_change: null,
      percent_change: null,
      last_updated_at: null,
      unavailable_reason: "portfolio_snapshot_writer_missing",
      message: "Portfolio value is unavailable because no current portfolio snapshot exists for this user.",
    })

    expect(mapped).toMatchObject({
      state: "unavailable",
      source: "portfolio_snapshots",
      items: [],
    })
    expect(mapped.unavailableReason).toBe("Portfolio value is unavailable because no current portfolio snapshot exists for this user.")
  })

  it("maps portfolio history points and empty history state", () => {
    expect(
      mapDashboardPortfolioHistoryDto({
        state: "available",
        source: "portfolio_snapshots",
        base_currency: "USD",
        points: [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            timestamp: "2026-06-01T00:00:00.000Z",
            total_value: "1000",
            base_currency: "USD",
            source: "portfolio_snapshots",
          },
          {
            id: "550e8400-e29b-41d4-a716-446655440001",
            timestamp: "2026-06-02T00:00:00.000Z",
            total_value: "1100",
            base_currency: "USD",
            source: "portfolio_snapshots",
          },
        ],
      }).trend,
    ).toEqual([
      { label: "2026-06-01T00:00:00.000Z", value: 1000 },
      { label: "2026-06-02T00:00:00.000Z", value: 1100 },
    ])

    expect(
      mapDashboardPortfolioHistoryDto({
        state: "unavailable",
        source: "portfolio_snapshots",
        base_currency: "USD",
        points: [],
        unavailable_reason: "portfolio_snapshot_writer_missing",
        message: "Portfolio history is unavailable.",
      }).unavailableReason,
    ).toBe("Portfolio history is unavailable.")
  })

  it("maps ticker and OHLCV-backed BTCUSDT market trend without fake AI or news", () => {
    const mapped = mapDashboardMarketTrendDto(marketTrendDto())

    expect(mapped).toMatchObject({
      interval: "1h",
      source: "binance_testnet",
      state: "available",
      symbol: "BTCUSDT",
    })
    expect(mapped.ticker?.price).toBe(68420.5)
    expect(mapped.candles).toHaveLength(2)
    expect(mapped.unsupported.ai_prediction.state).toBe("unavailable")
    expect(JSON.stringify(mapped)).not.toMatch(/BUY|FinBERT|inflation cools/i)
  })

  it("maps bot status, recent sandbox activity, and backend status safely", () => {
    expect(
      mapDashboardBotStatusDto({
        state: "available",
        source: "simulation_store",
        mode: "in_memory_simulation",
        durable: false,
        total_simulations: 2,
        by_status: { running: 1, triggered: 1, stopped: 0 },
        message: "Bot status reflects current in-memory simulations only.",
        last_updated_at: "2026-06-02T00:00:00.000Z",
      }),
    ).toMatchObject({
      durable: false,
      mode: "in_memory_simulation",
      statuses: [
        { status: "running", count: 1 },
        { status: "triggered", count: 1 },
        { status: "stopped", count: 0 },
      ],
    })

    const activity = mapDashboardRecentActivityDto({
      state: "available",
      source: "binance_testnet",
      account_mode: "sandbox",
      orders: [
        {
          id: "550e8400-e29b-41d4-a716-446655440002",
          exchange_order_id: "123",
          client_order_id: "test-order",
          symbol: "BTCUSDT",
          side: "BUY",
          type: "MARKET",
          status: "FILLED",
          source: "binance_testnet",
          account_mode: "sandbox",
          price: "68420.50",
          orig_qty: "0.01",
          executed_qty: "0.01",
          cumulative_quote_qty: "684.205",
          fills_count: 1,
          created_at: "2026-06-02T00:00:00.000Z",
          unsafe_extra_field: "must-not-leak",
        },
      ],
      next_cursor: null,
      limit: 8,
      last_updated_at: "2026-06-02T00:00:00.000Z",
    })
    expect(activity.orders[0]).toMatchObject({
      accountMode: "sandbox",
      source: "binance_testnet",
      symbol: "BTCUSDT",
    })
    expect(JSON.stringify(activity)).not.toContain("must-not-leak")

    expect(
      mapDashboardBackendStatusDto({
        state: "degraded",
        components: [
          {
            name: "market_data_service",
            state: "connected",
            source: "monitor_status",
            message: "market_data_service is healthy.",
          },
          {
            name: "bot_engine",
            state: "unavailable",
            source: "monitor_status",
            message: "bot_engine is unavailable.",
          },
        ],
        unsupported,
        checked_at: "2026-06-02T00:00:00.000Z",
      }),
    ).toMatchObject({
      state: "degraded",
      unsupported: {
        ml: { state: "unavailable" },
        news: { state: "unavailable" },
      },
    })
  })

  it("calls Phase E0 dashboard endpoints through the shared API client", async () => {
    const seenRequests: Array<{ method?: string; params?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, params: config.params, url: config.url })
      if (config.url === API_ENDPOINTS.dashboardPortfolio) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          base_currency: "USD",
          unavailable_reason: "portfolio_snapshot_writer_missing",
        }
      }
      if (config.url === API_ENDPOINTS.dashboardPortfolioHistory) {
        return {
          state: "unavailable",
          source: "portfolio_snapshots",
          base_currency: "USD",
          points: [],
        }
      }
      if (config.url === `${API_ENDPOINTS.dashboardMarketTrend}/BTCUSDT`) {
        return marketTrendDto()
      }
      if (config.url === API_ENDPOINTS.dashboardBotStatus) {
        return {
          state: "available",
          source: "simulation_store",
          mode: "in_memory_simulation",
          durable: false,
          total_simulations: 0,
          by_status: {},
          message: "Bot status reflects current in-memory simulations only.",
          last_updated_at: "2026-06-02T00:00:00.000Z",
        }
      }
      if (config.url === API_ENDPOINTS.dashboardAlerts) {
        return {
          state: "empty",
          source: "simulation_store",
          scope: "simulation_system_alerts",
          durable: false,
          alerts: [],
          total: 0,
          limit: 3,
          message: "No simulation alerts have been emitted.",
          last_updated_at: "2026-06-02T00:00:00.000Z",
        }
      }
      if (config.url === API_ENDPOINTS.dashboardRecentActivity) {
        return {
          state: "empty",
          source: "binance_testnet",
          account_mode: "sandbox",
          orders: [],
          next_cursor: null,
          limit: 8,
          last_updated_at: "2026-06-02T00:00:00.000Z",
        }
      }
      return {
        state: "connected",
        components: [],
        unsupported,
        checked_at: "2026-06-02T00:00:00.000Z",
      }
    })

    await expect(getDashboardPortfolio()).resolves.toMatchObject({ state: "unavailable" })
    await expect(getDashboardPortfolioHistory(12)).resolves.toMatchObject({ trend: [] })
    await expect(getDashboardMarketTrend("BTCUSDT", "1h", 48)).resolves.toMatchObject({
      symbol: "BTCUSDT",
    })
    await expect(getDashboardBotStatus()).resolves.toMatchObject({ mode: "in_memory_simulation" })
    await expect(getDashboardAlerts(3)).resolves.toMatchObject({ scope: "simulation_system_alerts" })
    await expect(getDashboardRecentActivity(8)).resolves.toMatchObject({ accountMode: "sandbox" })
    await expect(getDashboardStatus()).resolves.toMatchObject({ state: "connected" })

    expect(seenRequests).toEqual([
      { method: "get", params: undefined, url: API_ENDPOINTS.dashboardPortfolio },
      { method: "get", params: { limit: 12 }, url: API_ENDPOINTS.dashboardPortfolioHistory },
      {
        method: "get",
        params: { interval: "1h", limit: 48 },
        url: `${API_ENDPOINTS.dashboardMarketTrend}/BTCUSDT`,
      },
      { method: "get", params: undefined, url: API_ENDPOINTS.dashboardBotStatus },
      { method: "get", params: { limit: 3 }, url: API_ENDPOINTS.dashboardAlerts },
      { method: "get", params: { limit: 8 }, url: API_ENDPOINTS.dashboardRecentActivity },
      { method: "get", params: undefined, url: API_ENDPOINTS.dashboardStatus },
    ])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("classifies dashboard backend errors for protected workflow states", () => {
    expect(
      mapDashboardErrorStatus(
        new NormalizedApiError({
          code: "unauthorized",
          message: "Sign in required.",
          retryable: false,
          status: 401,
        }),
      ),
    ).toBe("unauthorized")
    expect(
      mapDashboardErrorStatus(
        new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        }),
      ),
    ).toBe("network-error")
  })

  it("calls the dashboard news endpoint and parses the response", async () => {
    const mockNewsResponse = {
      state: "available",
      articles: [
        {
          id: "news-123",
          title: "Test News Title",
          snippet: "Test news snippet.",
          summary: undefined,
          source: "https://coindesk.com/test",
          url: "",
          publishedAt: "2026-06-02T00:00:00.000Z",
          sentiment: "positive",
          confidence: 0.9,
          mentionedAssets: ["BTCUSDT"],
        },
      ],
    }

    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.dashboardNews) {
        return mockNewsResponse
      }
      return { state: "unavailable" }
    })

    const res = await getDashboardNews(10)
    expect(res).toEqual(mockNewsResponse)
  })
})

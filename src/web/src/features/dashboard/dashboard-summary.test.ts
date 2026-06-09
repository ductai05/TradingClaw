import { describe, expect, it } from "vitest"

import { mapDashboardSummary } from "./dashboard-summary"

describe("mapDashboardSummary", () => {
  it("maps Phase E0 dashboard contract data into dashboard cards", () => {
    const portfolio = {
      state: "available" as const,
      source: "portfolio_snapshots",
      items: [
        {
          exchange: "binance",
          state: "available" as const,
          totalValue: 125000,
          changePercent: 1.8,
          trend: [],
          lastUpdatedAt: "2026-06-02T00:00:00.000Z",
        },
      ],
      lastUpdatedAt: "2026-06-02T00:00:00.000Z",
    }
    const botStatus = {
      byStatus: { running: 2, triggered: 1, stopped: 1 },
      durable: false,
      lastUpdatedAt: "2026-06-02T00:00:00.000Z",
      message: "Bot status reflects current in-memory simulations only.",
      mode: "in_memory_simulation" as const,
      source: "simulation_store" as const,
      state: "available" as const,
      statuses: [
        { status: "running" as const, label: "Running", count: 2 },
        { status: "triggered" as const, label: "Triggered", count: 1 },
        { status: "stopped" as const, label: "Stopped", count: 1 },
      ],
      totalSimulations: 4,
    }
    const alerts = {
      alerts: [
        {
          alertType: "stop loss triggered",
          createdAt: "2026-06-02T00:01:00.000Z",
          id: "alert-1",
          price: 68420,
          severity: "high" as const,
          symbol: "BTCUSDT",
        },
      ],
      durable: false,
      lastUpdatedAt: "2026-06-02T00:01:00.000Z",
      limit: 5,
      message: "Simulation alerts only.",
      scope: "simulation_system_alerts" as const,
      source: "simulation_store" as const,
      state: "available" as const,
      total: 1,
    }
    const marketTrend = {
      candles: [{ close: 68420, high: 68500, low: 67900, open: 68000, timestamp: "2026-06-02T00:00:00.000Z", volume: 12 }],
      interval: "1h",
      lastUpdatedAt: "2026-06-02T00:00:00.000Z",
      provider: "binance",
      source: "binance_testnet",
      state: "available" as const,
      symbol: "BTCUSDT",
      ticker: {
        changePercent: 1.2,
        high24h: 69000,
        low24h: 67000,
        price: 68420,
        symbol: "BTCUSDT",
        timestamp: "2026-06-02T00:00:00.000Z",
        volume24h: 1000,
      },
      unsupported: {},
    }
    const summary = mapDashboardSummary(portfolio, botStatus, alerts, marketTrend)

    expect(summary.botStatuses).toEqual([
      { status: "running", label: "Running", count: 2 },
      { status: "triggered", label: "Triggered", count: 1 },
      { status: "stopped", label: "Stopped", count: 1 },
    ])
    expect(summary.alerts[0]).toMatchObject({
      id: "alert-1",
      symbol: "BTCUSDT",
      severity: "high",
      price: 68420,
    })
    expect(summary.markets[0]).toMatchObject({ symbol: "BTCUSDT", state: "ready" })
    expect(summary.portfolio.items![0].totalValue).toBe(125000)
  })

  it("returns explicit unavailable portfolio without fabricated monitor values", () => {
    const summary = mapDashboardSummary()

    expect(summary.portfolio).toMatchObject({
      state: "unavailable",
      items: [],
    })
    expect(summary.portfolio.unavailableReason).toContain("Portfolio snapshots are unavailable")
    expect(summary.botStatuses).toEqual([])
    expect(summary.markets).toEqual([])
  })
})

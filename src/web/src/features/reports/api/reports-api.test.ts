import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  buildCandleQuery,
  getReportAlerts,
  getReportCandles,
  getReportSentiment,
  getReportSignals,
  isReportsMockDataEnabled,
  mapAlertsToAnomalies,
  mapCandlesToForecast,
  mapSimulationsToSignals,
  REPORT_PERIODS,
} from "./reports-api"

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

describe("reports-api", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
  })

  it("enables Reports mock data only through VITE_USE_MOCK_DATA", () => {
    vi.stubEnv("VITE_USE_MOCK_DATA", "true")
    expect(isReportsMockDataEnabled()).toBe(true)

    vi.stubEnv("VITE_USE_MOCK_DATA", "false")
    vi.stubEnv("VITE_ENABLE_MOCKS", "true")
    expect(isReportsMockDataEnabled()).toBe(false)
  })

  it("defines the required report periods and candle query settings", () => {
    expect(REPORT_PERIODS.map((period) => period.value)).toEqual([
      "this-week",
      "last-week",
      "this-month",
      "custom",
    ])
    expect(buildCandleQuery("this-week")).toMatchObject({ interval: "1h", limit: 168 })
    expect(buildCandleQuery("last-week")).toMatchObject({ interval: "1h", limit: 168 })
    expect(buildCandleQuery("this-month")).toMatchObject({ interval: "4h", limit: 180 })
    expect(buildCandleQuery("custom")).toMatchObject({ interval: "1h", limit: 168 })
  })

  it("maps backend candles into forecast chart values without using mock prices", () => {
    const forecast = mapCandlesToForecast([
      candleDto,
      { ...candleDto, timestamp: "2026-06-03T01:00:00.000Z", close: "68600.00" },
    ])

    expect(forecast).toHaveLength(2)
    expect(forecast[0]).toMatchObject({
      price: 68500,
      predictedPrice: 68500,
      upperBand: 69000,
      lowerBand: 67000,
    })
    expect(forecast[1].time).toBeGreaterThan(forecast[0].time)
  })

  it("maps monitor alerts into report anomalies", () => {
    const anomalies = mapAlertsToAnomalies({ alerts: [alertDto], total: 1, limit: 10 })

    expect(anomalies).toEqual([
      expect.objectContaining({
        description: "BTCUSDT trailing stop triggered",
        id: "alert-1",
        price: 50900,
        severity: "medium",
      }),
    ])
  })

  it("maps bot simulations into report signal history", () => {
    const signals = mapSimulationsToSignals([simulationDto])

    expect(signals).toEqual([
      expect.objectContaining({
        confidence: 0.8,
        id: "sim-1",
        model: "Bot simulation",
        symbol: "BTCUSDT",
        type: "SELL",
      }),
    ])
    expect(signals[0].explanation).toContain("trailing stop")
  })

  it("calls report backend sources through the shared API client", async () => {
    const seenRequests: Array<{ method?: string; params?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, params: config.params, url: config.url })
      if (config.url?.includes("/ohlcv/")) return [candleDto]
      if (config.url === "/monitor/alerts") return { alerts: [alertDto], total: 1, limit: 10 }
      if (config.url === "/bots/simulations") return [simulationDto]
      return []
    })

    await expect(getReportCandles("BTCUSDT", "this-week")).resolves.toHaveLength(1)
    await expect(getReportAlerts()).resolves.toHaveLength(1)
    await expect(getReportSignals()).resolves.toHaveLength(1)
    await expect(getReportSentiment()).resolves.toEqual([])

    expect(seenRequests).toEqual([
      {
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      { method: "get", params: { limit: 10 }, url: "/monitor/alerts" },
      { method: "get", params: undefined, url: "/bots/simulations" },
    ])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("throws on malformed report responses", () => {
    expect(() => mapCandlesToForecast([{ ...candleDto, close: null }])).toThrow()
    expect(() => mapAlertsToAnomalies({ alerts: [{ ...alertDto, alert_id: 42 }], total: 1, limit: 10 })).toThrow()
    expect(() => mapSimulationsToSignals([{ ...simulationDto, status: "BROKEN" }])).toThrow()
  })
})

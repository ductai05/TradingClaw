import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  buildCandleQuery,
  getReportAlerts,
  getReportCandles,
  getReportIsolationAnomaly,
  getReportKronosForecast,
  getReportSentiment,
  getReportSignals,
  isReportsMockDataEnabled,
  mapAlertsToAnomalies,
  mapCandlesToForecast,
  mapIsolationAnomalyToReportData,
  mapKronosForecastToReportData,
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

const kronosResponse = {
  state: "available",
  symbol: "BTCUSDT",
  interval: "1h",
  horizon: 12,
  points: [
    {
      timestamp: "2026-06-03T01:00:00.000Z",
      close: "69000.00",
      high: "69200.00",
      low: "68600.00",
    },
  ],
  confidence: "0.72",
  model_name: "kronos",
  generated_at: "2026-06-03T00:02:00.000Z",
  advisory: "not_trading_advice",
}

const anomalyResponse = {
  state: "available",
  symbol: "BTCUSDT",
  interval: "1h",
  is_anomaly: true,
  anomaly_score: "0.91",
  threshold: "0.80",
  severity: "high",
  model_name: "isolation-forest",
  generated_at: "2026-06-03T00:02:00.000Z",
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

  it("maps ML gateway Kronos responses into forecast chart values", () => {
    const candles = [
      { time: 1780444800, open: 68000, high: 69000, low: 67000, close: 68500, volume: 120 },
    ]
    const forecast = mapKronosForecastToReportData(candles, {
      advisory: "not_trading_advice",
      confidence: 0.72,
      generatedAt: "2026-06-03T00:02:00.000Z",
      horizon: 12,
      interval: "1h",
      message: null,
      modelName: "kronos",
      modelVersion: null,
      points: [{ timestamp: "2026-06-03T01:00:00.000Z", close: 69000, high: 69200, low: 68600, open: null, volume: null }],
      state: "available",
      symbol: "BTCUSDT",
      uiState: "success",
      unavailableReason: null,
    })

    expect(forecast.status).toMatchObject({ state: "success", advisory: "not_trading_advice" })
    expect(forecast.data).toHaveLength(2)
    expect(forecast.data[1]).toMatchObject({ price: 0, predictedPrice: 69000 })
  })

  it("keeps unavailable ML responses explicit instead of producing fake chart data", () => {
    const forecast = mapKronosForecastToReportData([], {
      advisory: "not_trading_advice",
      confidence: null,
      generatedAt: "2026-06-03T00:02:00.000Z",
      horizon: 12,
      interval: "1h",
      message: "Kronos unavailable.",
      modelName: null,
      modelVersion: null,
      points: [],
      state: "unavailable",
      symbol: "BTCUSDT",
      uiState: "unavailable",
      unavailableReason: "ml_service_not_configured",
    })

    expect(forecast.data).toEqual([])
    expect(forecast.status).toMatchObject({
      state: "unavailable",
      message: "Kronos unavailable.",
    })
  })

  it("maps Isolation Forest anomalies from ML gateway responses", () => {
    const anomaly = mapIsolationAnomalyToReportData(
      [{ time: 1780444800, open: 68000, high: 69000, low: 67000, close: 68500, volume: 120 }],
      {
        anomalyScore: 0.91,
        generatedAt: "2026-06-03T00:02:00.000Z",
        interval: "1h",
        isAnomaly: true,
        message: null,
        modelName: "isolation-forest",
        modelVersion: null,
        severity: "high",
        state: "available",
        symbol: "BTCUSDT",
        threshold: 0.8,
        uiState: "success",
        unavailableReason: null,
      },
    )

    expect(anomaly.data).toHaveLength(1)
    expect(anomaly.data[0]).toMatchObject({
      price: 68500,
      severity: "high",
    })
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
      if (config.url === API_ENDPOINTS.mlKronosForecast) return kronosResponse
      if (config.url === API_ENDPOINTS.mlIsolationForestAnomaly) return anomalyResponse
      if (config.url === "/bots/simulations") return [simulationDto]
      return []
    })

    await expect(getReportCandles("BTCUSDT", "this-week")).resolves.toHaveLength(1)
    await expect(getReportKronosForecast("BTCUSDT", "this-week")).resolves.toMatchObject({
      status: { state: "success", advisory: "not_trading_advice" },
    })
    await expect(getReportIsolationAnomaly("BTCUSDT", "this-week")).resolves.toMatchObject({
      status: { state: "success" },
    })
    await expect(getReportAlerts()).resolves.toHaveLength(1)
    await expect(getReportSignals()).resolves.toHaveLength(1)
    await expect(getReportSentiment()).resolves.toMatchObject({
      data: [],
      status: { state: "unavailable" },
    })

    expect(seenRequests).toEqual([
      {
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      {
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      {
        method: "post",
        params: undefined,
        url: API_ENDPOINTS.mlKronosForecast,
      },
      {
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      {
        method: "post",
        params: undefined,
        url: API_ENDPOINTS.mlIsolationForestAnomaly,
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

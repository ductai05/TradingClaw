import { beforeEach, describe, expect, it, vi } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import {
  mapMlFinBertSentimentHistoryDto,
  mapMlForecastHistoryDto,
  mapMlIsolationForestAnomalyHistoryDto,
} from "@/features/ml/ml-api"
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
  mapFinBertHistoryToReportData,
  mapIsolationHistoryToReportData,
  mapIsolationAnomalyToReportData,
  mapKronosHistoryToReportData,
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

const newsArticleDto = {
  id: "news-1",
  title: "Bitcoin rallies on ETF inflows",
  snippet: "BTC up",
  source: "TestWire",
  url: "https://example.com/a",
  publishedAt: "2026-06-03T00:00:00.000Z",
  sentiment: "positive",
  confidence: 0.8,
  mentionedAssets: ["BTCUSDT"],
}

const kronosHistoryResponse = {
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
      metadata: { model_name: "kronos", model_version: "1.0" },
    },
  ],
}

const sentimentHistoryResponse = {
  state: "available",
  source: "ml_result_persistence",
  count: 1,
  limit: 14,
  sentiment: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      model_run_id: "11111111-1111-4111-8111-111111111111",
      visibility: "public_market",
      symbol: "BTCUSDT",
      source_type: "news_article",
      source_reference: "source-hash-1",
      sanitized_title: "Sanitized BTC market update",
      text_hash: "b".repeat(64),
      label: "positive",
      score: "0.82",
      confidence: "0.88",
      probabilities: { positive: "0.82", neutral: "0.16", negative: "0.02" },
      generated_at: "2026-06-03T00:02:00.000Z",
      retention_expires_at: "2026-09-01T00:02:00.000Z",
      is_stale: false,
      metadata: { model_name: "finbert" },
    },
  ],
}

const anomalyHistoryResponse = {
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
      source_feature_window: { latest_close: "68500.00" },
      generated_at: "2026-06-03T00:02:00.000Z",
      is_stale: false,
      metadata: { model_name: "isolation-forest" },
    },
  ],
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

  it("maps persisted Kronos history into report forecast data with stale metadata", () => {
    const forecast = mapKronosHistoryToReportData(mapMlForecastHistoryDto(kronosHistoryResponse))

    expect(forecast.data).toEqual([
      expect.objectContaining({
        price: 0,
        predictedPrice: 69000,
      }),
    ])
    expect(forecast.status).toMatchObject({
      advisory: "not_trading_advice",
      isStale: true,
      modelName: "kronos",
      source: "ml_result_persistence",
      state: "success",
    })
  })

  it("maps persisted FinBERT history without raw source text", () => {
    const sentiment = mapFinBertHistoryToReportData(
      mapMlFinBertSentimentHistoryDto({
        ...sentimentHistoryResponse,
        sentiment: [
        {
          ...sentimentHistoryResponse.sentiment[0],
          unexpected_field: "[redacted-extra-field]",
        },
      ],
    }),
    )
    const serialized = JSON.stringify(sentiment)

    expect(sentiment.data).toEqual([
      expect.objectContaining({
        fearGreedIndex: 94,
        label: "Bullish",
        score: 0.88,
      }),
    ])
    expect(serialized).not.toContain("[redacted-extra-field]")
    expect(serialized).not.toContain("unexpected_field")
  })

  it("maps persisted Isolation Forest history without inventing missing prices", () => {
    const anomaly = mapIsolationHistoryToReportData(mapMlIsolationForestAnomalyHistoryDto(anomalyHistoryResponse))

    expect(anomaly.data).toEqual([
      expect.objectContaining({
        description: "BTCUSDT Isolation Forest anomaly 0.9100",
        price: 68500,
        severity: "high",
      }),
    ])

    const missingPrice = mapIsolationHistoryToReportData(
      mapMlIsolationForestAnomalyHistoryDto({
        ...anomalyHistoryResponse,
        anomalies: [{ ...anomalyHistoryResponse.anomalies[0], source_feature_window: {} }],
      }),
    )
    expect(missingPrice.data[0].price).toBeNull()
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
      if (config.url === API_ENDPOINTS.mlKronosForecastHistory) return kronosHistoryResponse
      if (config.url === API_ENDPOINTS.mlIsolationForestAnomalyHistory) return anomalyHistoryResponse
      if (config.url === API_ENDPOINTS.dashboardNews) return {
        state: "available",
        articles: [newsArticleDto],
      }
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
      status: { state: "success", source: "dashboard_news" },
    })

    expect(seenRequests).toEqual([
      {
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      {
        method: "get",
        params: { include_expired: true, limit: 1, symbol: "BTCUSDT", timeframe: "1h" },
        url: API_ENDPOINTS.mlKronosForecastHistory,
      },
      {
        // Forecast now overlays realized price history for ground-truth context.
        method: "get",
        params: { interval: "1h", limit: 168 },
        url: "/market-data/binance/ohlcv/BTCUSDT",
      },
      {
        method: "get",
        params: { include_expired: true, limit: 10, symbol: "BTCUSDT", timeframe: "1h" },
        url: API_ENDPOINTS.mlIsolationForestAnomalyHistory,
      },
      { method: "get", params: { limit: 10 }, url: "/monitor/alerts" },
      { method: "get", params: undefined, url: "/bots/simulations" },
      {
        method: "get",
        params: { limit: 50 },
        url: API_ENDPOINTS.dashboardNews,
      },
    ])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("throws on malformed report responses", () => {
    expect(() => mapCandlesToForecast([{ ...candleDto, close: null }])).toThrow()
    expect(() => mapAlertsToAnomalies({ alerts: [{ ...alertDto, alert_id: 42 }], total: 1, limit: 10 })).toThrow()
    expect(() => mapSimulationsToSignals([{ ...simulationDto, status: "BROKEN" }])).toThrow()
  })
})

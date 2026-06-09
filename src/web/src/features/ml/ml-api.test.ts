import { beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { apiClient } from "@/lib/api-client"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  buildIsolationFeaturesFromBars,
  buildKronosCandlesFromBars,
  getFinBertSentiment,
  getIsolationForestAnomaly,
  getKronosForecast,
  getMlFinBertSentimentHistory,
  getMlIsolationForestAnomalyHistory,
  getMlKronosForecastHistory,
  getMlModelRunHistory,
  getMlStatus,
} from "./ml-api"

const candle = {
  time: 1780444800,
  open: 68000,
  high: 69000,
  low: 67000,
  close: 68500,
  volume: 120.5,
}

describe("ml-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("fetches ML status through the shared API client and maps availability", async () => {
    const seen: string[] = []
    installApiMock((config) => {
      seen.push(String(config.url))
      return {
        state: "available",
        gateway_status: "available",
        kronos: { state: "available", model_name: "kronos", model_version: "1" },
        finbert: { state: "degraded", reason: "upstream_error", message: "Sentiment degraded." },
        isolation_forest: { state: "unavailable", reason: "ml_service_not_configured" },
        checked_at: "2026-06-03T00:00:00.000Z",
        message: "ML gateway reachable.",
      }
    })

    await expect(getMlStatus()).resolves.toMatchObject({
      uiState: "success",
      kronos: { uiState: "success", modelName: "kronos" },
      finbert: { uiState: "upstream_error" },
      isolationForest: { uiState: "unavailable" },
    })
    expect(seen).toEqual([API_ENDPOINTS.mlStatus])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("maps unavailable ML status without exposing service URLs or keys", async () => {
    installApiMock(() => ({
      state: "unavailable",
      gateway_status: "unavailable",
      kronos: { state: "unavailable", reason: "ml_service_not_configured" },
      finbert: { state: "unavailable", reason: "ml_service_not_configured" },
      isolation_forest: { state: "unavailable", reason: "ml_service_not_configured" },
      checked_at: "2026-06-03T00:00:00.000Z",
      unavailable_reason: "ml_service_not_configured",
      message: "ML service is not configured.",
    }))

    const status = await getMlStatus()
    const serialized = JSON.stringify(status).toLowerCase()

    expect(status.uiState).toBe("unavailable")
    expect(serialized).not.toContain("api_key")
    expect(serialized).not.toContain("service_base_url")
    expect(serialized).not.toContain("ml_service_api_key")
  })

  it("posts Kronos forecast requests and maps success and model-error states", async () => {
    const request = {
      symbol: "BTCUSDT",
      interval: "1h",
      horizon: 12,
      candles: buildKronosCandlesFromBars([candle]),
    }
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlKronosForecast)
      expect(config.method).toBe("post")
      return {
        state: "available",
        symbol: "BTCUSDT",
        interval: "1h",
        horizon: 12,
        points: [{ timestamp: "2026-06-03T01:00:00.000Z", close: "69000.00" }],
        confidence: "0.72",
        model_name: "kronos",
        generated_at: "2026-06-03T00:02:00.000Z",
        advisory: "not_trading_advice",
      }
    })

    await expect(getKronosForecast(request)).resolves.toMatchObject({
      advisory: "not_trading_advice",
      confidence: 0.72,
      points: [{ close: 69000 }],
      uiState: "success",
    })

    installApiMock(() => ({
      state: "unavailable",
      symbol: "BTCUSDT",
      interval: "1h",
      horizon: 12,
      points: [],
      generated_at: "2026-06-03T00:02:00.000Z",
      unavailable_reason: "model_error",
      message: "Kronos model failed safely.",
      advisory: "not_trading_advice",
    }))

    await expect(getKronosForecast(request)).resolves.toMatchObject({
      points: [],
      uiState: "model_error",
      message: "Kronos model failed safely.",
    })
  })

  it("posts FinBERT sentiment requests and maps success and upstream errors", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlFinbertSentiment)
      expect(config.method).toBe("post")
      return {
        state: "available",
        label: "positive",
        score: "0.88",
        confidence: "0.91",
        probabilities: { positive: "0.88", neutral: "0.10", negative: "0.02" },
        model_name: "finbert",
        generated_at: "2026-06-03T00:02:00.000Z",
      }
    })

    await expect(getFinBertSentiment({ text: "Bitcoin volatility eased.", source_ref: "test" })).resolves.toMatchObject({
      confidence: 0.91,
      label: "positive",
      probabilities: { positive: 0.88 },
      uiState: "success",
    })

    installApiMock(() => ({
      state: "unavailable",
      label: "unknown",
      generated_at: "2026-06-03T00:02:00.000Z",
      unavailable_reason: "upstream_error",
      message: "FinBERT upstream failed safely.",
    }))

    await expect(getFinBertSentiment({ text: "Bitcoin volatility eased." })).resolves.toMatchObject({
      label: "unknown",
      uiState: "upstream_error",
    })
  })

  it("posts Isolation Forest anomaly requests and maps success and timeout states", async () => {
    const features = buildIsolationFeaturesFromBars([
      { ...candle, close: 68000 },
      candle,
    ])
    expect(features).not.toBeNull()

    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlIsolationForestAnomaly)
      expect(config.method).toBe("post")
      return {
        state: "available",
        symbol: "BTCUSDT",
        interval: "1h",
        is_anomaly: false,
        anomaly_score: "0.12",
        threshold: "0.80",
        severity: "low",
        model_name: "isolation-forest",
        generated_at: "2026-06-03T00:02:00.000Z",
      }
    })

    await expect(
      getIsolationForestAnomaly({ symbol: "BTCUSDT", interval: "1h", features: features ?? [] }),
    ).resolves.toMatchObject({
      anomalyScore: 0.12,
      isAnomaly: false,
      uiState: "success",
    })

    installApiMock(() => ({
      state: "timeout",
      symbol: "BTCUSDT",
      interval: "1h",
      generated_at: "2026-06-03T00:02:00.000Z",
      unavailable_reason: "timeout",
      message: "Isolation Forest timed out.",
    }))

    await expect(
      getIsolationForestAnomaly({ symbol: "BTCUSDT", interval: "1h", features: features ?? [] }),
    ).resolves.toMatchObject({
      message: "Isolation Forest timed out.",
      uiState: "timeout",
    })
  })

  it("fetches ML model run history with safe filters through the shared API client", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlHistoryRuns)
      expect(config.method).toBe("get")
      expect(config.params).toMatchObject({
        include_expired: true,
        limit: 2,
        model_family: "kronos",
        status: "success",
        visibility: "public_market",
      })
      return {
        state: "available",
        source: "ml_result_persistence",
        count: 1,
        limit: 2,
        next_cursor: null,
        runs: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            visibility: "public_market",
            model_family: "kronos",
            model_name: "kronos",
            model_version: "1.0",
            status: "success",
            latency_ms: 120,
            request_hash: "a".repeat(64),
            input_summary: { symbol: "BTCUSDT" },
            output_summary: { points: 1 },
            generated_at: "2026-06-03T00:00:00.000Z",
            is_stale: false,
            metadata: {},
          },
        ],
      }
    })

    await expect(
      getMlModelRunHistory({
        includeExpired: true,
        limit: 2,
        modelFamily: "kronos",
        status: "success",
        visibility: "public_market",
      }),
    ).resolves.toMatchObject({
      runs: [{ modelFamily: "kronos" }],
      uiState: "success",
    })
  })

  it("fetches stale Kronos forecast history and maps empty states explicitly", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlKronosForecastHistory)
      expect(config.method).toBe("get")
      expect(config.params).toMatchObject({
        include_expired: true,
        limit: 1,
        symbol: "BTCUSDT",
        timeframe: "1h",
      })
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
            generated_at: "2026-06-03T00:00:00.000Z",
            expires_at: "2026-06-03T01:00:00.000Z",
            is_stale: true,
            metadata: { model_name: "kronos" },
          },
        ],
      }
    })

    await expect(
      getMlKronosForecastHistory({ includeExpired: true, limit: 1, symbol: "BTCUSDT", timeframe: "1h" }),
    ).resolves.toMatchObject({
      forecasts: [{ forecastPoints: [{ close: 69000 }], isStale: true }],
      uiState: "success",
    })

    installApiMock(() => ({
      state: "empty",
      source: "ml_result_persistence",
      count: 0,
      limit: 1,
      forecasts: [],
      message: "No persisted forecasts.",
    }))

    await expect(getMlKronosForecastHistory({ limit: 1 })).resolves.toMatchObject({
      forecasts: [],
      message: "No persisted forecasts.",
      uiState: "unavailable",
    })
  })

  it("fetches FinBERT sentiment history without retaining raw text fields", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlFinbertSentimentHistory)
      expect(config.method).toBe("get")
      expect(config.params).toMatchObject({ limit: 14, symbol: "BTCUSDT" })
      return {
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
            sanitized_snippet: "Volatility eased.",
            text_hash: "b".repeat(64),
            label: "positive",
            score: "0.82",
            confidence: "0.88",
            probabilities: { positive: "0.82", neutral: "0.16", negative: "0.02" },
            generated_at: "2026-06-03T00:00:00.000Z",
            retention_expires_at: "2026-09-01T00:00:00.000Z",
            is_stale: false,
            metadata: {},
            unexpected_field: "[redacted-extra-field]",
          },
        ],
      }
    })

    const result = await getMlFinBertSentimentHistory({ limit: 14, symbol: "BTCUSDT" })
    const serialized = JSON.stringify(result)

    expect(result.sentiment[0]).toMatchObject({
      confidence: 0.88,
      label: "positive",
      sanitizedTitle: "Sanitized BTC market update",
      textHash: "b".repeat(64),
    })
    expect(serialized).not.toContain("[redacted-extra-field]")
    expect(serialized).not.toContain("unexpected_field")
  })

  it("fetches Isolation Forest anomaly history and unavailable states", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlIsolationForestAnomalyHistory)
      expect(config.method).toBe("get")
      expect(config.params).toMatchObject({
        include_expired: true,
        limit: 1,
        severity: "high",
        symbol: "BTCUSDT",
        timeframe: "1h",
      })
      return {
        state: "available",
        source: "ml_result_persistence",
        count: 1,
        limit: 1,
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
            generated_at: "2026-06-03T00:00:00.000Z",
            is_stale: false,
            metadata: {},
          },
        ],
      }
    })

    await expect(
      getMlIsolationForestAnomalyHistory({
        includeExpired: true,
        limit: 1,
        severity: "high",
        symbol: "BTCUSDT",
        timeframe: "1h",
      }),
    ).resolves.toMatchObject({
      anomalies: [{ anomalyScore: 0.91, isAnomaly: true }],
      uiState: "success",
    })

    installApiMock(() => ({
      state: "unavailable",
      source: "ml_result_persistence",
      count: 0,
      limit: 1,
      unavailable_reason: "persistence_unavailable",
      message: "ML persistence unavailable.",
      anomalies: [],
    }))

    await expect(getMlIsolationForestAnomalyHistory({ limit: 1 })).resolves.toMatchObject({
      anomalies: [],
      unavailableReason: "persistence_unavailable",
      uiState: "unavailable",
    })
  })
})

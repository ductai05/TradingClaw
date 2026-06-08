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
})

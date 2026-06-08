import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { AiSignalPanel } from "./ai-signal-panel"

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

function createClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function renderSignalPanel() {
  return render(
    <QueryClientProvider client={createClient()}>
      <AiSignalPanel symbol="BTCUSDT" timeframe="1h" />
    </QueryClientProvider>,
  )
}

describe("AiSignalPanel ML integration", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders a loading state while the safe candle window is loading", () => {
    installApiMock(() => new Promise(() => undefined))

    const { container } = renderSignalPanel()

    expect(screen.getByText("ML Signal")).toBeDefined()
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })

  it("renders Kronos and Isolation Forest success states without presenting advice", async () => {
    installApiMock((config) => {
      if (config.url?.includes("/ohlcv/")) return [candleDto, { ...candleDto, timestamp: "2026-06-03T01:00:00.000Z", close: "68600.00" }]
      if (config.url === API_ENDPOINTS.mlKronosForecast) {
        return {
          state: "available",
          symbol: "BTCUSDT",
          interval: "1h",
          horizon: 12,
          points: [{ timestamp: "2026-06-03T02:00:00.000Z", close: "69000.00" }],
          confidence: "0.72",
          model_name: "kronos",
          generated_at: "2026-06-03T01:02:00.000Z",
          advisory: "not_trading_advice",
        }
      }
      if (config.url === API_ENDPOINTS.mlIsolationForestAnomaly) {
        return {
          state: "available",
          symbol: "BTCUSDT",
          interval: "1h",
          is_anomaly: false,
          anomaly_score: "0.12",
          threshold: "0.80",
          severity: "low",
          model_name: "isolation-forest",
          generated_at: "2026-06-03T01:02:00.000Z",
        }
      }
      return []
    })

    renderSignalPanel()

    expect(await screen.findByText("Latest forecast close")).toBeDefined()
    expect(screen.getByText("$69,000")).toBeDefined()
    expect(screen.getByText("Not detected")).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
    expect(screen.getByText(/does not place orders/i)).toBeDefined()
  })

  it("renders unavailable and model-error states from backend ML responses", async () => {
    installApiMock((config) => {
      if (config.url?.includes("/ohlcv/")) return [candleDto]
      if (config.url === API_ENDPOINTS.mlKronosForecast) {
        return {
          state: "unavailable",
          symbol: "BTCUSDT",
          interval: "1h",
          horizon: 12,
          points: [],
          generated_at: "2026-06-03T01:02:00.000Z",
          unavailable_reason: "model_error",
          message: "Kronos model failed safely.",
          advisory: "not_trading_advice",
        }
      }
      if (config.url === API_ENDPOINTS.mlIsolationForestAnomaly) {
        return {
          state: "timeout",
          symbol: "BTCUSDT",
          interval: "1h",
          generated_at: "2026-06-03T01:02:00.000Z",
          unavailable_reason: "timeout",
          message: "Isolation Forest timed out.",
        }
      }
      return []
    })

    renderSignalPanel()

    await waitFor(() => {
      expect(screen.getByText("Kronos model failed safely.")).toBeDefined()
      expect(screen.getByText("Isolation Forest timed out.")).toBeDefined()
      expect(screen.getByText("Model error")).toBeDefined()
      expect(screen.getByText("Timeout")).toBeDefined()
    })
  })
})

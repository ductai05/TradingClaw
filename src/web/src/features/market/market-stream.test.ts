import { describe, expect, it } from "vitest"

import {
  buildMarketStreamEndpoint,
  marketStreamStatusLabel,
  parseMarketStreamPayload,
  streamAlertDescription,
} from "./market-stream"

describe("market-stream", () => {
  it("builds VITE_WS_URL-derived endpoints and normalizes symbols", () => {
    expect(buildMarketStreamEndpoint("btcusdt", "wss://stream.example.test/ws/market/")).toBe(
      "wss://stream.example.test/ws/market/BTCUSDT",
    )
  })

  it("parses ticker frames into display-safe numeric fields", () => {
    const parsed = parseMarketStreamPayload({
      change_24h_pct: "1.25",
      high_24h: "69000",
      low_24h: "66000",
      price: "68420.50",
      provider: "binance",
      symbol: "btcusdt",
      timestamp: "2026-06-02T00:00:00.000Z",
      volume_24h: "1234",
    })

    expect(parsed).toMatchObject({
      ticker: {
        changePct: 1.25,
        price: 68420.5,
        symbol: "BTCUSDT",
      },
      type: "ticker",
    })
  })

  it("returns null for pings and malformed frames without throwing", () => {
    expect(parseMarketStreamPayload({ type: "ping" })).toBeNull()
    expect(parseMarketStreamPayload({ symbol: "BTCUSDT" })).toBeNull()
    expect(parseMarketStreamPayload("not-json")).toBeNull()
  })

  it("parses stream alert messages for centralized toasts", () => {
    const parsed = parseMarketStreamPayload({
      message: "risk threshold breached",
      symbol: "ETHUSDT",
      type: "alert",
    })

    expect(parsed).toEqual({
      description: "ETHUSDT risk threshold breached",
      type: "alert",
    })
    expect(streamAlertDescription(parsed)).toBe("ETHUSDT risk threshold breached")
  })

  it("maps stream states to controlled workspace status labels", () => {
    expect(marketStreamStatusLabel("open")).toBe("connected")
    expect(marketStreamStatusLabel("connecting")).toBe("checking")
    expect(marketStreamStatusLabel("stale")).toBe("slow response")
    expect(marketStreamStatusLabel("closed")).toBe("disconnected")
    expect(marketStreamStatusLabel("error")).toBe("error")
  })
})

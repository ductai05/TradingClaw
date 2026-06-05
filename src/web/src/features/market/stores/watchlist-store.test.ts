import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { resetWatchlistStore, useWatchlistStore } from "./watchlist-store"

describe("watchlist store", () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetWatchlistStore(["BTCUSDT", "ETHUSDT", "SOLUSDT"])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("prevents duplicate symbols", () => {
    useWatchlistStore.getState().addSymbol("btcusdt")

    expect(useWatchlistStore.getState().symbols).toEqual(["BTCUSDT", "ETHUSDT", "SOLUSDT"])
  })

  it("reorders symbols and persists the new order", () => {
    useWatchlistStore.getState().reorderSymbols("SOLUSDT", "BTCUSDT")

    expect(useWatchlistStore.getState().symbols).toEqual(["SOLUSDT", "BTCUSDT", "ETHUSDT"])
    expect(JSON.parse(window.localStorage.getItem("tradingclaw-market-watchlist") ?? "[]")).toEqual([
      "SOLUSDT",
      "BTCUSDT",
      "ETHUSDT",
    ])
  })

  it("records persistence failures", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota")
    })

    useWatchlistStore.getState().addSymbol("ADAUSDT")

    expect(useWatchlistStore.getState().symbols).toContain("ADAUSDT")
    expect(useWatchlistStore.getState().error).toBe("Unable to save watchlist changes.")
  })

  it("accepts backend stream updates and stale metadata", () => {
    useWatchlistStore.getState().updateStream("btcusdt", {
      lastPrice: 68420,
      lastUpdatedAt: "2026-06-02T00:00:00.000Z",
      status: "stale",
    })

    expect(useWatchlistStore.getState().streams.BTCUSDT).toMatchObject({
      lastPrice: 68420,
      status: "stale",
    })
  })
})

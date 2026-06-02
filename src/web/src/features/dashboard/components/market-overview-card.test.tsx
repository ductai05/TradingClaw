import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { MarketOverviewCard } from "./market-overview-card"

describe("MarketOverviewCard", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders ready market state with symbol and change", () => {
    render(
      <MarketOverviewCard
        market={{
          symbol: "BTCUSDT",
          price: 68420,
          changePercent: 1.2,
          points: [67000, 67600, 68420],
          state: "ready",
        }}
      />,
    )

    expect(screen.getByText("BTCUSDT")).toBeDefined()
    expect(screen.getByText("1.2%")).toBeDefined()
  })

  it("renders waiting state when market data is empty", () => {
    render(
      <MarketOverviewCard
        market={{
          symbol: "BTCUSDT",
          price: null,
          changePercent: null,
          points: [],
          state: "empty",
        }}
      />,
    )

    expect(screen.getByText("Market overview is waiting for alert data.")).toBeDefined()
  })
})

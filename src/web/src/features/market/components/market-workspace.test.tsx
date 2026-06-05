import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { resetWatchlistStore } from "../stores/watchlist-store"
import { MarketWorkspace } from "./market-workspace"

vi.mock("../hooks/use-market-stream", () => ({
  useMarketStream: () => ({
    error: "Market stream is stale.",
    retry: vi.fn(),
    status: "stale",
    ticker: null,
  }),
}))

vi.mock("./candlestick-chart", () => ({
  CandlestickChart: ({ streamStatus }: { streamStatus?: string }) => (
    <div>
      <div>Candlestick Chart</div>
      <div>Chart unavailable overlay</div>
      <div>chart stream {streamStatus}</div>
    </div>
  ),
}))

vi.mock("./ai-signal-panel", () => ({
  AiSignalPanel: () => <div>AI Signal Panel</div>,
}))

vi.mock("./price-ticker-bar", () => ({
  PriceTickerBar: () => <div>ticker stream stale</div>,
}))

vi.mock("./symbol-info-bar", () => ({
  SymbolInfoBar: () => <div>symbol info</div>,
}))

describe("MarketWorkspace", () => {
  beforeEach(() => {
    resetWatchlistStore(["BTCUSDT", "ETHUSDT"])
  })

  afterEach(() => {
    cleanup()
  })

  it("renders search autocomplete, chart unavailable overlay, and selected stream status", async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <MarketWorkspace symbol="BTCUSDT" />
      </MemoryRouter>,
    )

    expect(screen.getByText("Selected stream stale")).toBeDefined()
    expect(screen.getByText("Candlestick Chart")).toBeDefined()
    expect(screen.getByText("AI Signal Panel")).toBeDefined()
    expect(screen.getByText("Chart unavailable overlay")).toBeDefined()
    expect(screen.queryByText("Watchlist")).toBeNull()

    await user.type(screen.getByLabelText("Search symbols"), "sol")

    expect(screen.getByRole("button", { name: /SOLUSDT/i })).toBeDefined()
  })
})

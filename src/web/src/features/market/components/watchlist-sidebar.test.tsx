import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { resetWatchlistStore } from "../stores/watchlist-store"
import { WatchlistSidebar } from "./watchlist-sidebar"

const retryMock = vi.hoisted(() => vi.fn())
const streamBySymbol = vi.hoisted(
  () =>
    new Map([
      ["BTCUSDT", { error: null, retry: retryMock, status: "open", ticker: null }],
      ["ETHUSDT", { error: "Market stream stale.", retry: retryMock, status: "stale", ticker: null }],
      ["SOLUSDT", { error: "Market stream closed.", retry: retryMock, status: "closed", ticker: null }],
    ]),
)

vi.mock("../hooks/use-market-stream", () => ({
  useMarketStream: (symbol: string) => streamBySymbol.get(symbol),
}))

describe("WatchlistSidebar", () => {
  beforeEach(() => {
    resetWatchlistStore(["BTCUSDT", "ETHUSDT", "SOLUSDT"])
    retryMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("renders live rows, drag handles, stale state, and retry state without changing row shape", async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <WatchlistSidebar selectedSymbol="ETHUSDT" />
      </MemoryRouter>,
    )

    expect(screen.getByLabelText("Drag ETHUSDT")).toBeDefined()
    expect(screen.getByTestId("watchlist-row-ETHUSDT")).toBeDefined()
    expect(screen.getByText("stream stale")).toBeDefined()
    await user.click(screen.getByRole("button", { name: "Retry SOLUSDT stream" }))

    expect(retryMock).toHaveBeenCalledTimes(1)
  })
})

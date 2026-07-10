import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { PriceTickerBar } from "./price-ticker-bar"

const streamBySymbol = vi.hoisted(
  () =>
    new Map([
      ["BTCUSDT", { status: "open", ticker: null, error: null, retry: vi.fn() }],
      ["ETHUSDT", { status: "stale", ticker: null, error: null, retry: vi.fn() }],
      ["SOLUSDT", { status: "connecting", ticker: null, error: null, retry: vi.fn() }],
      ["ADAUSDT", { status: "closed", ticker: null, error: null, retry: vi.fn() }],
      ["BNBUSDT", { status: "error", ticker: null, error: "failed", retry: vi.fn() }],
      ["XRPUSDT", { status: "unauthorized", ticker: null, error: "auth", retry: vi.fn() }],
    ]),
)

vi.mock("../hooks/use-market-stream", () => ({
  useMarketStream: (symbol: string) => streamBySymbol.get(symbol),
}))

vi.mock("../hooks/use-candles", () => ({
  useTicker: (symbol: string) => ({
    data: {
      symbol,
      provider: "binance",
      price: 100,
      change: 1,
      changePct: 1,
      volume: 1000,
      high: 110,
      low: 90,
      timestamp: "2026-06-02T00:00:00.000Z",
    },
  }),
}))

describe("PriceTickerBar", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders all connection state labels", () => {
    render(
      <MemoryRouter>
        <PriceTickerBar symbols={["BTCUSDT", "ETHUSDT", "SOLUSDT", "ADAUSDT", "BNBUSDT"]} />
      </MemoryRouter>,
    )

    expect(screen.getByText("live")).toBeDefined()
    expect(screen.getByText("stale")).toBeDefined()
    expect(screen.getByText("reconnecting")).toBeDefined()
    expect(screen.getByText("closed")).toBeDefined()
    expect(screen.getByText("error")).toBeDefined()
  })

  it("renders unauthorized, malformed, and retry states", () => {
    render(
      <MemoryRouter>
        <PriceTickerBar symbols={["XRPUSDT", "BNBUSDT"]} />
      </MemoryRouter>,
    )

    expect(screen.getByText("unauthorized")).toBeDefined()
    expect(screen.getByText("failed")).toBeDefined()
    expect(screen.getByRole("button", { name: "Retry BNBUSDT stream" })).toBeDefined()
  })
})

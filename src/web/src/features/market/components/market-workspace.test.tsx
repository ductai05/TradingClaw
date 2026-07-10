import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { resetWatchlistStore } from "../stores/watchlist-store"
import { MarketWorkspace } from "./market-workspace"

vi.mock("../hooks/use-market-stream", () => ({
  useMarketDataStatus: () => "slow response",
  useMarketStream: () => ({
    error: "Market stream is stale.",
    retry: vi.fn(),
    status: "stale",
    ticker: null,
  }),
}))

vi.mock("../hooks/use-market-data", () => ({
  useOrderBook: () => ({
    data: {
      asks: [{ price: "68425.00", quantity: "0.20" }],
      bids: [{ price: "68420.00", quantity: "0.10" }],
    },
    isError: false,
    isLoading: false,
  }),
  useRecentTrades: () => ({
    data: {
      trades: [{ price: "68421.00", quantity: "0.01", side: "unknown", timestamp: "now", source: "binance_testnet" }],
    },
    isError: false,
    isLoading: false,
  }),
  useSelectedAssetSummary: () => ({
    data: {
      assets: [
        {
          symbol: "BTCUSDT",
          baseAsset: "BTC",
          quoteAsset: "USDT",
          provider: "binance",
          displayName: "Bitcoin",
          iconKey: "btc",
          status: "TRADING",
          lastPrice: 68420.5,
          changePct: 1.25,
          volume24h: 12345,
          tradingRules: { supportedIntervals: ["1h"], supportedOrderTypes: ["MARKET", "LIMIT"] },
          funding: { supported: false, state: "unsupported" },
        },
        {
          symbol: "SOLUSDT",
          baseAsset: "SOL",
          quoteAsset: "USDT",
          provider: "binance",
          displayName: "Solana",
          iconKey: "sol",
          status: "TRADING",
          lastPrice: 100,
          changePct: -1,
          volume24h: 2000,
          tradingRules: { supportedIntervals: ["1h"], supportedOrderTypes: ["MARKET", "LIMIT"] },
          funding: { supported: false, state: "unsupported" },
        },
      ],
      unavailable: [],
    },
    isError: false,
    isLoading: false,
    selectedAsset: {
      symbol: "BTCUSDT",
      baseAsset: "BTC",
      quoteAsset: "USDT",
      provider: "binance",
      displayName: "Bitcoin",
      iconKey: "btc",
      status: "TRADING",
      lastPrice: 68420.5,
      changePct: 1.25,
      volume24h: 12345,
      tradingRules: { supportedIntervals: ["1h"], supportedOrderTypes: ["MARKET", "LIMIT"] },
      funding: { supported: false, state: "unsupported" },
    },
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

vi.mock("./market-bots-panel", () => ({
  MarketBotsPanel: () => <div>Market Bots Panel</div>,
}))

vi.mock("../hooks/use-signal", () => ({
  useMlSignal: () => ({
    anomaly: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
    anomalyHistory: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
    candles: { data: [], isError: false, isLoading: false, isSuccess: true, refetch: vi.fn() },
    forecast: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
    forecastHistory: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
    hasSafeMarketWindow: false,
    symbol: "BTCUSDT",
    timeframe: "1h",
  }),
}))

describe("MarketWorkspace", () => {
  beforeEach(() => {
    resetWatchlistStore(["BTCUSDT", "ETHUSDT"])
  })

  afterEach(() => {
    cleanup()
  })

  it("renders selected asset layout, selector popup, chart, and read-only context panels", async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <MarketWorkspace symbol="BTCUSDT" />
      </MemoryRouter>,
    )

    expect(screen.getByRole("heading", { name: "BTCUSDT" })).toBeDefined()
    expect(screen.getByText("Last price")).toBeDefined()
    expect(screen.getByText("Funding")).toBeDefined()
    expect(screen.getByText("unsupported")).toBeDefined()
    expect(screen.getByText("stream stale")).toBeDefined()
    expect(screen.getByText("Order book")).toBeDefined()
    expect(screen.getByText("Recent trades")).toBeDefined()
    expect(screen.getByText("Market Bots Panel")).toBeDefined()
    expect(screen.getByText("Candlestick Chart")).toBeDefined()
    expect(screen.getByText("AI Signal Panel")).toBeDefined()
    expect(screen.getByText("Chart unavailable overlay")).toBeDefined()
    expect(screen.queryByText("Watchlist")).toBeNull()
    expect(screen.queryByText("ticker stream stale")).toBeNull()

    await user.click(screen.getByRole("button", { name: /open asset selector/i }))
    await user.type(screen.getByLabelText("Search symbols"), "sol")

    expect(screen.getByRole("option", { name: /SOLUSDT/i })).toBeDefined()
  })
})

import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import * as marketStream from "../hooks/use-market-stream"
import * as marketData from "../hooks/use-market-data"
import * as chartModule from "./candlestick-chart"
import * as aiSignalModule from "./ai-signal-panel"
import * as marketBotsModule from "./market-bots-panel"
import * as signalModule from "../hooks/use-signal"

import { resetWatchlistStore } from "../stores/watchlist-store"
import { MarketWorkspace } from "./market-workspace"

describe("MarketWorkspace", () => {
  beforeEach(() => {
    resetWatchlistStore(["BTCUSDT", "ETHUSDT"])

    vi.spyOn(marketStream, "useMarketDataStatus").mockReturnValue("slow response")
    vi.spyOn(marketStream, "useMarketStream").mockReturnValue({
      error: "Market stream is stale.",
      retry: vi.fn(),
      status: "stale",
      ticker: null,
    } as unknown as ReturnType<typeof marketStream.useMarketStream>)

    vi.spyOn(marketData, "useSelectedAssetSummary").mockReturnValue({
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
    } as unknown as ReturnType<typeof marketData.useSelectedAssetSummary>)

    vi.spyOn(chartModule, "CandlestickChart").mockImplementation(({ streamStatus }: { streamStatus?: string }) => (
      <div>
        <div>Candlestick Chart</div>
        <div>Chart unavailable overlay</div>
        <div>chart stream {streamStatus}</div>
      </div>
    ))

    vi.spyOn(aiSignalModule, "AiSignalPanel").mockImplementation(() => (
      <div>
        <div>AI Signal Panel</div>
        <div>Market Bots Panel</div>
      </div>
    ))
    vi.spyOn(marketBotsModule, "MarketBotsPanel").mockImplementation(() => <div>Market Bots Panel</div>)

    vi.spyOn(signalModule, "useMlSignal").mockReturnValue({
      anomaly: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
      anomalyHistory: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
      candles: { data: [], isError: false, isLoading: false, isSuccess: true, refetch: vi.fn() },
      forecast: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
      forecastHistory: { data: null, isError: false, isLoading: false, refetch: vi.fn() },
      hasSafeMarketWindow: false,
      symbol: "BTCUSDT",
      timeframe: "1h",
    } as unknown as ReturnType<typeof signalModule.useMlSignal>)
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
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
    expect(screen.queryByText("Order book")).toBeNull()
    expect(screen.queryByText("Recent trades")).toBeNull()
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

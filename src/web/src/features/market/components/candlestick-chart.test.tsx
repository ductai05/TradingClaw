import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CandlestickChart } from "./candlestick-chart"

const fitContentMock = vi.hoisted(() => vi.fn())
const setVisibleLogicalRangeMock = vi.hoisted(() => vi.fn())
const setDataMock = vi.hoisted(() => vi.fn())
const lineSetDataMock = vi.hoisted(() => vi.fn())
const createPriceLineMock = vi.hoisted(() => vi.fn(() => ({ id: "line-1" })))
const removePriceLineMock = vi.hoisted(() => vi.fn())
const coordinateToPriceMock = vi.hoisted(() => vi.fn(() => 68420.5))
const useCandlesMock = vi.hoisted(() => vi.fn())

vi.mock("lightweight-charts", () => ({
  CandlestickSeries: "CandlestickSeries",
  ColorType: { Solid: "solid" },
  HistogramSeries: "HistogramSeries",
  LineSeries: "LineSeries",
  LineStyle: { Dashed: 2 },
  createSeriesMarkers: vi.fn(() => ({ setMarkers: vi.fn() })),
  createChart: vi.fn(() => ({
    addSeries: vi.fn((seriesType: string) => {
      if (seriesType === "CandlestickSeries") {
        return {
          coordinateToPrice: coordinateToPriceMock,
          createPriceLine: createPriceLineMock,
          removePriceLine: removePriceLineMock,
          setData: setDataMock,
        }
      }
      if (seriesType === "LineSeries") {
        return { setData: lineSetDataMock }
      }
      return { setData: setDataMock }
    }),
    applyOptions: vi.fn(),
    priceScale: vi.fn(() => ({ applyOptions: vi.fn() })),
    remove: vi.fn(),
    timeScale: vi.fn(() => ({
      fitContent: fitContentMock,
      setVisibleLogicalRange: setVisibleLogicalRangeMock,
    })),
  })),
}))

vi.mock("../hooks/use-candles", () => ({
  useCandles: useCandlesMock,
}))

const firstCandles = [
  { time: 1, open: 10, high: 12, low: 9, close: 11, volume: 100 },
  { time: 2, open: 11, high: 13, low: 10, close: 12, volume: 120 },
]

describe("CandlestickChart", () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe = vi.fn()
      disconnect = vi.fn()
    }
    globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver
    useCandlesMock.mockReturnValue({
      data: firstCandles,
      error: null,
      isError: false,
      isLoading: false,
      isSuccess: true,
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("fits content on initial data and timeframe changes, not every candle tick", () => {
    const { rerender } = render(<CandlestickChart symbol="BTCUSDT" timeframe="1h" />)

    expect(setVisibleLogicalRangeMock).toHaveBeenCalledTimes(1)

    useCandlesMock.mockReturnValue({
      data: [...firstCandles, { time: 3, open: 12, high: 14, low: 11, close: 13, volume: 130 }],
      error: null,
      isError: false,
      isLoading: false,
      isSuccess: true,
      refetch: vi.fn(),
    })
    rerender(<CandlestickChart symbol="BTCUSDT" timeframe="1h" />)

    expect(setVisibleLogicalRangeMock).toHaveBeenCalledTimes(1)

    rerender(<CandlestickChart symbol="BTCUSDT" timeframe="4h" />)

    expect(setVisibleLogicalRangeMock).toHaveBeenCalledTimes(2)
  })

  it("opens chart context menu with safe disabled order action and local line action", async () => {
    const user = userEvent.setup()
    const { container } = render(<CandlestickChart symbol="BTCUSDT" timeframe="1h" />)

    fireEvent.contextMenu(container.firstElementChild as Element, {
      clientX: 80,
      clientY: 80,
    })

    expect(screen.getByRole("menu", { name: /chart actions/i })).toBeDefined()
    expect((screen.getByRole("button", { name: /place sandbox order/i }) as HTMLButtonElement).disabled).toBe(true)

    await user.click(screen.getByRole("button", { name: /add horizontal line/i }))

    expect(createPriceLineMock).toHaveBeenCalledWith(
      expect.objectContaining({ price: 68420.5 }),
    )
  })

  it("renders forecast badge when forecast points are provided", () => {
    const forecastPoints = [
      { timestamp: "2026-07-10T01:00:00Z", open: null, high: null, low: null, close: 70000, volume: null },
      { timestamp: "2026-07-10T02:00:00Z", open: null, high: null, low: null, close: 71000, volume: null },
    ]

    render(
      <CandlestickChart
        symbol="BTCUSDT"
        timeframe="1h"
        forecastPoints={forecastPoints}
        forecastHorizon={12}
        forecastConfidence={0.85}
      />,
    )

    expect(screen.getByText(/Horizon.*12 candles.*85%/)).toBeDefined()
  })

  it("clears forecast line data when forecastPoints is empty", () => {
    const { rerender } = render(
      <CandlestickChart
        symbol="BTCUSDT"
        timeframe="1h"
        forecastPoints={[
          { timestamp: "2026-07-10T01:00:00Z", open: null, high: null, low: null, close: 70000, volume: null },
        ]}
      />,
    )

    rerender(
      <CandlestickChart
        symbol="BTCUSDT"
        timeframe="1h"
        forecastPoints={[]}
      />,
    )

    // lineSetDataMock should have been called with empty array on the second render
    const lastCall = lineSetDataMock.mock.calls[lineSetDataMock.mock.calls.length - 1]
    expect(lastCall[0]).toEqual([])
  })
})

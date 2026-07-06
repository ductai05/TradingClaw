import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { PriceForecastChart } from "./price-forecast-chart"

const createChartMock = vi.hoisted(() => vi.fn())
const setUpperDataMock = vi.hoisted(() => vi.fn())
const setLowerDataMock = vi.hoisted(() => vi.fn())
const setActualDataMock = vi.hoisted(() => vi.fn())
const setPredictedDataMock = vi.hoisted(() => vi.fn())
const applyOptionsMock = vi.hoisted(() => vi.fn())
const fitContentMock = vi.hoisted(() => vi.fn())
const removeMock = vi.hoisted(() => vi.fn())

vi.mock("lightweight-charts", () => ({
  ColorType: { Solid: "Solid" },
  LineSeries: "LineSeries",
  createChart: createChartMock,
}))

vi.mock("@/hooks/use-theme", () => ({
  useTheme: () => ({ theme: "light" }),
}))

const forecast = [
  {
    time: 1780444800,
    price: 68500,
    predictedPrice: 68500,
    upperBand: 69000,
    lowerBand: 67000,
  },
  {
    time: 1780448400,
    price: 0,
    predictedPrice: 69000,
    upperBand: 69400,
    lowerBand: 68400,
  },
]

describe("PriceForecastChart", () => {
  beforeEach(() => {
    createChartMock.mockReturnValue({
      // Component adds band (upper, lower) series before the actual/predicted lines.
      addSeries: vi
        .fn()
        .mockReturnValueOnce({ setData: setUpperDataMock })
        .mockReturnValueOnce({ setData: setLowerDataMock })
        .mockReturnValueOnce({ setData: setActualDataMock })
        .mockReturnValueOnce({ setData: setPredictedDataMock }),
      applyOptions: applyOptionsMock,
      remove: removeMock,
      timeScale: () => ({ fitContent: fitContentMock }),
    })
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders loading and empty states without creating a chart", () => {
    const { rerender } = render(<PriceForecastChart data={[]} isLoading />)

    expect(screen.getByText("Price Forecast (Kronos)")).toBeDefined()
    expect(createChartMock).not.toHaveBeenCalled()

    rerender(
      <PriceForecastChart
        data={[]}
        status={{
          message: "No persisted forecast.",
          state: "unavailable",
        }}
      />,
    )

    expect(screen.getByText("Kronos forecast unavailable")).toBeDefined()
    expect(screen.getByText("No persisted forecast.")).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
    expect(createChartMock).not.toHaveBeenCalled()
  })

  it("renders retryable error state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <PriceForecastChart
        data={[]}
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Forecast backend unreachable.",
            retryable: true,
          })
        }
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText("Forecast data unavailable")).toBeDefined()
    expect(screen.getByText("Forecast backend unreachable.")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(createChartMock).not.toHaveBeenCalled()
  })

  it("creates chart series for actual and predicted data, then cleans up on unmount", () => {
    const addListener = vi.spyOn(window, "addEventListener")
    const removeListener = vi.spyOn(window, "removeEventListener")

    const { unmount } = render(
      <PriceForecastChart
        data={forecast}
        periodLabel="This Week"
        status={{
          advisory: "not_trading_advice",
          expiresAt: "2026-06-03T01:02:00.000Z",
          generatedAt: "2026-06-03T00:02:00.000Z",
          isMock: true,
          isStale: true,
          state: "success",
        }}
      />,
    )

    expect(screen.getByText("This Week")).toBeDefined()
    expect(screen.getByText("Available")).toBeDefined()
    expect(screen.getByText("Stale")).toBeDefined()
    expect(screen.getByText("Demo fallback")).toBeDefined()
    expect(screen.getByText(/Generated /)).toBeDefined()
    expect(screen.getByText(/Expires /)).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
    expect(createChartMock).toHaveBeenCalledTimes(1)
    // Uncertainty band is drawn over the forecast window (price === 0 points).
    expect(setUpperDataMock).toHaveBeenCalledWith([{ time: 1780448400, value: 69400 }])
    expect(setLowerDataMock).toHaveBeenCalledWith([{ time: 1780448400, value: 68400 }])
    expect(setActualDataMock).toHaveBeenCalledWith([{ time: 1780444800, value: 68500 }])
    expect(setPredictedDataMock).toHaveBeenCalledWith([
      { time: 1780444800, value: 68500 },
      { time: 1780448400, value: 69000 },
    ])
    expect(fitContentMock).toHaveBeenCalledTimes(1)
    expect(addListener).toHaveBeenCalledWith("resize", expect.any(Function))

    unmount()

    expect(removeListener).toHaveBeenCalledWith("resize", expect.any(Function))
    expect(removeMock).toHaveBeenCalledTimes(1)
  })
})

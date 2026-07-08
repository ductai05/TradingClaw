import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { BacktestForm } from "./backtest-form"

describe("BacktestForm", () => {
  afterEach(() => {
    cleanup()
  })

  it("submits a valid SMA crossover request", () => {
    const onRun = vi.fn()
    render(<BacktestForm onRun={onRun} />)

    fireEvent.submit(screen.getByLabelText("Backtest configuration"))

    expect(onRun).toHaveBeenCalledTimes(1)
    const request = onRun.mock.calls[0][0]
    expect(request.symbol).toBe("BTCUSDT")
    expect(request.config).toEqual({
      strategy: "sma_crossover",
      fast_period: 10,
      slow_period: 30,
    })
  })

  it("blocks submit and shows an error when fast period is not below slow period", () => {
    const onRun = vi.fn()
    render(<BacktestForm onRun={onRun} />)

    fireEvent.change(screen.getByLabelText("Fast SMA period"), { target: { value: "40" } })
    fireEvent.submit(screen.getByLabelText("Backtest configuration"))

    expect(onRun).not.toHaveBeenCalled()
    expect(screen.getByRole("alert").textContent).toContain("fast_period")
  })
})

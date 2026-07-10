import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { SignalHistoryTable } from "./signal-history-table"

const signals = [
  {
    confidence: 0.8,
    explanation: "Trailing stop was triggered after BTCUSDT lost momentum.",
    id: "signal-1",
    model: "Bot simulation",
    status: "TRIGGERED",
    symbol: "BTCUSDT",
    time: "2026-06-03T00:02:00.000Z",
    type: "SELL" as const,
  },
  {
    confidence: 0.65,
    explanation: "Breakout condition detected in sandbox simulation.",
    id: "signal-2",
    model: "Sandbox signal",
    status: "RUNNING",
    symbol: "ETHUSDT",
    time: "2026-06-03T01:02:00.000Z",
    type: "BUY" as const,
  },
]

describe("SignalHistoryTable", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading and empty states", () => {
    const { rerender } = render(<SignalHistoryTable data={[]} isLoading />)

    expect(screen.getByText("Simulation Signal History")).toBeDefined()

    rerender(<SignalHistoryTable data={[]} />)

    expect(screen.getByText("No bot simulations yet")).toBeDefined()
    expect(screen.getByText("Simulation history will appear here after bots are created or triggered.")).toBeDefined()
  })

  it("renders retryable error state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <SignalHistoryTable
        data={[]}
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Signal history backend unreachable.",
            retryable: true,
          })
        }
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText("Signal history unavailable")).toBeDefined()
    expect(screen.getByText("Signal history backend unreachable.")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders signal rows and toggles explanation details", async () => {
    const user = userEvent.setup()
    const { container } = render(<SignalHistoryTable data={signals} />)

    expect(screen.getByText("BTCUSDT")).toBeDefined()
    expect(screen.getByText("ETHUSDT")).toBeDefined()
    expect(screen.getByText("SELL")).toBeDefined()
    expect(screen.getByText("BUY")).toBeDefined()
    expect(screen.getByText("80%")).toBeDefined()
    expect(screen.getByText("65%")).toBeDefined()
    expect(screen.getByText("Simulation triggered")).toBeDefined()
    expect(container.querySelector(".text-rose-500")).not.toBeNull()
    expect(container.querySelector(".text-emerald-500")).not.toBeNull()
    expect(screen.queryByText("Trailing stop was triggered after BTCUSDT lost momentum.")).toBeNull()

    await user.click(screen.getByText("BTCUSDT"))

    expect(screen.getByText("Source: Bot simulation")).toBeDefined()
    expect(screen.getByText("Trailing stop was triggered after BTCUSDT lost momentum.")).toBeDefined()

    await user.click(screen.getByText("BTCUSDT"))

    expect(screen.queryByText("Trailing stop was triggered after BTCUSDT lost momentum.")).toBeNull()
  })
})

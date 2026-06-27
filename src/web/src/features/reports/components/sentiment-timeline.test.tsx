import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { SentimentTimeline } from "./sentiment-timeline"

const sentiment = [
  {
    fearGreedIndex: 32,
    label: "Bearish" as const,
    score: -0.42,
    time: 1780358400,
  },
  {
    fearGreedIndex: 50,
    label: "Neutral" as const,
    score: 0,
    time: 1780444800,
  },
  {
    fearGreedIndex: 78,
    label: "Bullish" as const,
    score: 0.88,
    time: 1780531200,
  },
]

describe("SentimentTimeline", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading and empty states with advisory text", () => {
    const { rerender } = render(<SentimentTimeline data={[]} isLoading />)

    expect(screen.getByText("Market Sentiment (FinBERT)")).toBeDefined()

    rerender(
      <SentimentTimeline
        data={[]}
        status={{
          message: "No approved sentiment source.",
          state: "unavailable",
        }}
      />,
    )

    expect(screen.getByText("FinBERT sentiment unavailable")).toBeDefined()
    expect(screen.getByText("No approved sentiment source.")).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
  })

  it("renders retryable error state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <SentimentTimeline
        data={[]}
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Sentiment backend unreachable.",
            retryable: true,
          })
        }
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText("Sentiment data unavailable")).toBeDefined()
    expect(screen.getByText("Sentiment backend unreachable.")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders latest sentiment, timeline bars, metadata, and badges", () => {
    const { container } = render(
      <SentimentTimeline
        data={sentiment}
        status={{
          expiresAt: "2026-06-03T01:02:00.000Z",
          generatedAt: "2026-06-03T00:02:00.000Z",
          isMock: true,
          isStale: true,
          state: "success",
        }}
      />,
    )

    expect(screen.getByText("Available")).toBeDefined()
    expect(screen.getByText("Stale")).toBeDefined()
    expect(screen.getByText("Demo fallback")).toBeDefined()
    expect(screen.getByText("Current Sentiment")).toBeDefined()
    expect(screen.getByText("Bullish (88%)")).toBeDefined()
    expect(screen.getByText("Fear & Greed Index")).toBeDefined()
    expect(screen.getByText("78 / 100")).toBeDefined()
    expect(screen.getByText("14-Day Timeline")).toBeDefined()
    expect(screen.getByText(/Generated /)).toBeDefined()
    expect(screen.getByText(/Expires /)).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()

    expect(container.querySelector('[class*="bg-emerald-500/80"]')).not.toBeNull()
    expect(container.querySelector('[class*="bg-rose-500/80"]')).not.toBeNull()
    expect(container.querySelector('[class*="bg-amber-500/80"]')).not.toBeNull()
  })
})

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { TutorPanel } from "./tutor-panel"

function renderPanel() {
  return render(
    <MemoryRouter>
      <TutorPanel symbol="BTCUSDT" />
    </MemoryRouter>,
  )
}

describe("TutorPanel", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
    vi.stubEnv("VITE_ENABLE_MOCKS", "false")
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it("renders mock-mode analysis and journal action", async () => {
    vi.useFakeTimers()
    vi.stubEnv("VITE_ENABLE_MOCKS", "true")

    renderPanel()

    expect(screen.getByText("Tutor Coaching")).toBeDefined()
    expect(screen.getByText(/Get an AI read on the current market context/i)).toBeDefined()

    fireEvent.click(screen.getByRole("button", { name: /analyze market/i }))
    expect(screen.queryByRole("button", { name: /analyze market/i })).toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    expect(screen.getByText(/Analysis for BTCUSDT/i)).toBeDefined()
    expect(screen.getByText("Consider setting alerts at key support/resistance levels.")).toBeDefined()
    expect(screen.getByRole("link", { name: /open in journal/i }).getAttribute("href")).toBe("/journal")
  })

  it("posts market context to the backend in API mode", async () => {
    const user = userEvent.setup()
    const seenRequests: Array<{ data?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ data: config.data, url: config.url })
      return {
        context: "market_analysis",
        feedback: "Backend tutor analysis for BTCUSDT.",
        recommendations: ["Review risk before placing a sandbox order."],
        signal: "Neutral",
        generated_via: "llm",
      }
    })

    renderPanel()

    await user.click(screen.getByRole("button", { name: /analyze market/i }))

    expect(await screen.findByText("Backend tutor analysis for BTCUSDT.")).toBeDefined()
    expect(screen.getByText("Review risk before placing a sandbox order.")).toBeDefined()
    expect(seenRequests).toHaveLength(1)
    expect(seenRequests[0].url).toBe(API_ENDPOINTS.tutorFeedback)
    expect(
      typeof seenRequests[0].data === "string"
        ? JSON.parse(seenRequests[0].data)
        : seenRequests[0].data,
    ).toEqual({ context: "market_analysis", symbol: "BTCUSDT" })
  })

  it("renders backend errors without showing mock advice", async () => {
    const user = userEvent.setup()
    installApiMock(() => {
      throw new NormalizedApiError({
        code: "network_error",
        message: "Tutor backend unreachable.",
        retryable: true,
      })
    })

    renderPanel()

    await user.click(screen.getByRole("button", { name: /analyze market/i }))

    expect(await screen.findByText("Failed to load analysis: Tutor backend unreachable.")).toBeDefined()
    expect(screen.queryByText(/Analysis for BTCUSDT/i)).toBeNull()
  })
})

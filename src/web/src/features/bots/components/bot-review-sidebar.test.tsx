import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotReviewSidebar } from "./bot-review-sidebar"

describe("BotReviewSidebar", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders selected strategy, risk, price levels, estimated exposure, backend readiness, and skeleton row", () => {
    const { container, rerender } = render(<BotReviewSidebar draft={defaultBotDraft} loading />)

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    rerender(<BotReviewSidebar backendReady draft={defaultBotDraft} />)

    expect(screen.getByText("Trailing stop")).toBeDefined()
    expect(screen.getByText("medium")).toBeDefined()
    expect(screen.getByText("Entry")).toBeDefined()
    expect(screen.getByText("$5,000")).toBeDefined()
    expect(screen.getByText("Simulation API ready")).toBeDefined()
  })
})

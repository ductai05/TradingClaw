import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotReviewStep } from "./bot-review-step"

describe("BotReviewStep", () => {
  it("renders summary and starts creation", async () => {
    const onCreate = vi.fn()
    const user = userEvent.setup()
    render(
      <BotReviewStep
        draft={defaultBotDraft}
        onBack={vi.fn()}
        onCreate={onCreate}
      />,
    )

    expect(screen.getByText("BTCUSDT")).toBeDefined()
    expect(screen.getAllByText("Trailing stop").length).toBeGreaterThan(0)
    expect(screen.getByText("Simulation API ready")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /create bot/i }))

    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})

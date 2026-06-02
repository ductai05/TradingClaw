import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotStrategyStep } from "./bot-strategy-step"

describe("BotStrategyStep", () => {
  it("updates selected strategy and shows validation error", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <BotStrategyStep
        draft={defaultBotDraft}
        error="Symbol is required."
        onChange={onChange}
        onNext={vi.fn()}
      />,
    )

    await user.click(screen.getByRole("button", { name: /OCO/i }))

    expect(onChange).toHaveBeenCalledWith({ ...defaultBotDraft, strategy: "oco" })
    expect(screen.getByText("Symbol is required.")).toBeDefined()
  })
})

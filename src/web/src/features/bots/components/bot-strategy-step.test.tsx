import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotStrategyStep } from "./bot-strategy-step"

describe("BotStrategyStep", () => {
  afterEach(() => {
    cleanup()
  })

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

  it("renders active strategy card state and disabled strategies", () => {
    render(
      <BotStrategyStep
        disabledStrategies={["oco"]}
        draft={defaultBotDraft}
        onChange={vi.fn()}
        onNext={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: /Trailing stop/i }).getAttribute("aria-pressed")).toBe(
      "true",
    )
    expect((screen.getByRole("button", { name: /OCO/i }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })
})

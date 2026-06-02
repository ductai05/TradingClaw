import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotParametersStep } from "./bot-parameters-step"

describe("BotParametersStep", () => {
  it("renders validation errors and emits field changes", async () => {
    const onChange = vi.fn()
    render(
      <BotParametersStep
        draft={defaultBotDraft}
        errors={{ trailingDistance: "Trailing distance must be positive." }}
        onBack={vi.fn()}
        onChange={onChange}
        onNext={vi.fn()}
      />,
    )

    fireEvent.change(screen.getAllByRole("textbox")[1], { target: { value: "1000" } })

    expect(screen.getByText("Trailing distance must be positive.")).toBeDefined()
    expect(onChange).toHaveBeenLastCalledWith({ ...defaultBotDraft, trailingDistance: "1000" })
  })
})

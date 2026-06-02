import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { defaultBotDraft } from "../bot-wizard"
import { BotParametersStep } from "./bot-parameters-step"

describe("BotParametersStep", () => {
  afterEach(() => {
    cleanup()
  })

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

    fireEvent.change(screen.getByLabelText("Trailing distance"), { target: { value: "1000" } })

    expect(screen.getByText("Trailing distance must be positive.")).toBeDefined()
    expect(onChange).toHaveBeenLastCalledWith({ ...defaultBotDraft, trailingDistance: "1000" })
  })

  it("renders symbol, timeframe, allocation, and OCO price-level controls", () => {
    render(
      <BotParametersStep
        draft={{ ...defaultBotDraft, strategy: "oco" }}
        errors={{ allocation: "Allocation must be between 1 and 100." }}
        onBack={vi.fn()}
        onChange={vi.fn()}
        onNext={vi.fn()}
      />,
    )

    expect(screen.getAllByLabelText("Symbol").length).toBeGreaterThan(0)
    expect(screen.getByLabelText("Timeframe")).toBeDefined()
    expect(screen.getByLabelText("Allocation %")).toBeDefined()
    expect(screen.getByLabelText("Take profit")).toBeDefined()
    expect(screen.getByLabelText("Stop loss")).toBeDefined()
    expect(screen.getByText("Allocation must be between 1 and 100.")).toBeDefined()
  })
})

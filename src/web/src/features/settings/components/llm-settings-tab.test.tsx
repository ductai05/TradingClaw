import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { LLMSettingsTab } from "./llm-settings-tab"

afterEach(() => cleanup())

describe("LLMSettingsTab", () => {
  it("renders provider, limits, dashboard, and usage log sections", () => {
    render(<LLMSettingsTab />)

    expect(screen.getByRole("heading", { name: /ai \/ llm settings/i })).toBeDefined()
    expect(screen.getByRole("heading", { name: /provider configuration/i })).toBeDefined()
    expect(screen.getByRole("heading", { name: /usage limits/i })).toBeDefined()
    expect(screen.getByRole("heading", { name: /usage dashboard/i })).toBeDefined()
    expect(screen.getByRole("heading", { name: /usage log/i })).toBeDefined()
    expect(screen.getAllByText(/mock usage data/i).length).toBeGreaterThan(0)
  })

  it("supports manual refresh without polling", async () => {
    const user = userEvent.setup()

    render(<LLMSettingsTab />)

    await user.click(screen.getByRole("button", { name: /refresh usage/i }))

    expect(await screen.findByText(/last refreshed manually/i)).toBeDefined()
  })

  it("renders an empty usage state when no backend data is available", () => {
    render(<LLMSettingsTab usageMode="empty" />)

    expect(screen.getByText("No LLM usage recorded")).toBeDefined()
  })
})

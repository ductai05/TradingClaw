import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { ThemeProvider } from "@/providers/theme-provider"
import SettingsPage from "./settings-page"

vi.mock("@/components/shared/toast-events", () => ({
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
}))

function renderSettings(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <SettingsPage />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe("SettingsPage states", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading, empty, unauthorized, and validation states", () => {
    const { container } = renderSettings("/settings?state=loading")
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    cleanup()
    renderSettings("/settings?state=empty")
    expect(screen.getByText("No settings available")).toBeDefined()

    cleanup()
    renderSettings("/settings?state=unauthorized")
    expect(screen.getByText("Settings require authentication")).toBeDefined()

    cleanup()
    renderSettings("/settings?state=validation")
    expect(screen.getByText("Review settings before saving.")).toBeDefined()
  })

  it("renders network retry state", async () => {
    const user = userEvent.setup()
    renderSettings("/settings?state=network")

    expect(screen.getByText("Settings unavailable")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(screen.getAllByText("Settings").length).toBeGreaterThan(0)
  })
})

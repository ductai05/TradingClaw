import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import ProfilePage from "./profile-page"

vi.mock("@/components/shared/toast-events", () => ({
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
}))

function renderProfile(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilePage />
    </MemoryRouter>,
  )
}

describe("ProfilePage states", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders loading, empty, unauthorized, and validation states", () => {
    const { container } = renderProfile("/profile?state=loading")
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    cleanup()
    renderProfile("/profile?state=empty")
    expect(screen.getByText("No profile found")).toBeDefined()

    cleanup()
    renderProfile("/profile?state=unauthorized")
    expect(screen.getByText("Profile requires authentication")).toBeDefined()

    cleanup()
    renderProfile("/profile?state=validation")
    expect(screen.getAllByText("Profile").length).toBeGreaterThan(0)
  })

  it("renders network retry state", async () => {
    const user = userEvent.setup()
    renderProfile("/profile?state=network")

    expect(screen.getByText("Profile unavailable")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(screen.getByText("Profile")).toBeDefined()
  })
})

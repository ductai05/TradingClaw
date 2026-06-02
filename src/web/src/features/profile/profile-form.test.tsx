import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import ProfilePage from "./profile-page"

const notifyWarningMock = vi.hoisted(() => vi.fn())
const notifySuccessMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyWarning: notifyWarningMock,
  notifySuccess: notifySuccessMock,
}))

describe("ProfilePage form", () => {
  it("validates required full name before save", async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "" } })
    await user.click(screen.getByRole("button", { name: /save profile/i }))

    expect(await screen.findByText("Full name is required.")).toBeDefined()
    expect(notifyWarningMock).toHaveBeenCalled()
  })
})

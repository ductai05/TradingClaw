import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import ProfilePage from "./profile-page"

const notifyWarningMock = vi.hoisted(() => vi.fn())
const notifySuccessMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyWarning: notifyWarningMock,
  notifyProfileSaved: notifySuccessMock,
}))

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

describe("ProfilePage form", () => {
  beforeEach(() => {
    restoreApiMock()
    notifyWarningMock.mockReset()
    notifySuccessMock.mockReset()
    installApiMock(() => ({
      full_name: "TradingClaw User",
      avatar_url: "",
      risk_level: "medium",
    }))
  })

  it("validates required full name before save", async () => {
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const editBtn = await screen.findByLabelText(/edit name/i)
    await user.click(editBtn)

    fireEvent.change(await screen.findByLabelText(/full name/i), { target: { value: "" } })
    await user.click(screen.getByRole("button", { name: /save profile/i }))

    expect(await screen.findByText("Full name is required.")).toBeDefined()
    expect(notifyWarningMock).toHaveBeenCalled()
  })
})

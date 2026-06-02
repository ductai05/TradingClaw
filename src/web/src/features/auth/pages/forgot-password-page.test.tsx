import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import ForgotPasswordPage from "./forgot-password-page"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

function renderForgotPasswordPage() {
  return render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
}

describe("ForgotPasswordPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows a confirmation after a successful reset request", async () => {
    useAuthMock.mockReturnValue({
      forgotPassword: vi.fn().mockResolvedValue({ error: null }),
    })
    const user = userEvent.setup()
    renderForgotPasswordPage()

    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.click(screen.getByRole("button", { name: /send reset link/i }))

    expect(await screen.findByText("Reset instructions sent to user@example.com.")).toBeDefined()
  })

  it("shows auth errors returned by the reset request", async () => {
    useAuthMock.mockReturnValue({
      forgotPassword: vi.fn().mockResolvedValue({
        error: {
          code: "rate_limit",
          message: "Try again later.",
          source: "supabase",
          recoverable: true,
        },
      }),
    })
    const user = userEvent.setup()
    renderForgotPasswordPage()

    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.click(screen.getByRole("button", { name: /send reset link/i }))

    expect(await screen.findByText("Try again later.")).toBeDefined()
  })
})

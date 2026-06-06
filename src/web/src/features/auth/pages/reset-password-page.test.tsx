import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import ResetPasswordPage from "./reset-password-page"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

function renderResetPasswordPage() {
  return render(
    <MemoryRouter>
      <ResetPasswordPage />
    </MemoryRouter>,
  )
}

describe("ResetPasswordPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("rejects weak passwords before update", async () => {
    const resetPassword = vi.fn()
    useAuthMock.mockReturnValue({ resetPassword })
    const user = userEvent.setup()
    renderResetPasswordPage()

    await user.type(screen.getByLabelText("New password"), "weak")
    await user.type(screen.getByLabelText("Confirm password"), "weak")
    await user.click(screen.getByRole("button", { name: /^update password$/i }))

    expect(await screen.findByText("Password must be at least 8 characters.")).toBeDefined()
    expect(resetPassword).not.toHaveBeenCalled()
  })

  it("submits a valid recovery password", async () => {
    const resetPassword = vi.fn().mockResolvedValue({ error: null })
    useAuthMock.mockReturnValue({ resetPassword })
    const user = userEvent.setup()
    renderResetPasswordPage()

    await user.type(screen.getByLabelText("New password"), "Trading1!")
    await user.type(screen.getByLabelText("Confirm password"), "Trading1!")
    await user.click(screen.getByRole("button", { name: /^update password$/i }))

    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith({
        password: "Trading1!",
        confirmPassword: "Trading1!",
      })
    })
  })

  it("shows expired-link recovery guidance when Supabase rejects the reset", async () => {
    const resetPassword = vi.fn().mockResolvedValue({
      error: {
        code: "otp_expired",
        message: "Recovery link expired. Request a new password reset link.",
        recoverable: true,
        source: "supabase",
      },
    })
    useAuthMock.mockReturnValue({ resetPassword })
    const user = userEvent.setup()
    renderResetPasswordPage()

    await user.type(screen.getByLabelText("New password"), "Trading1!")
    await user.type(screen.getByLabelText("Confirm password"), "Trading1!")
    await user.click(screen.getByRole("button", { name: /^update password$/i }))

    expect(await screen.findByText(/recovery link expired/i)).toBeDefined()
    expect(screen.getByRole("link", { name: /request another reset link/i }).getAttribute("href")).toBe(
      "/forgot-password",
    )
  })
})

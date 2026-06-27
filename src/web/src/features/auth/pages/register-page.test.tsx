import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import RegisterPage from "./register-page"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

function renderRegisterPage() {
  return render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>,
  )
}

describe("RegisterPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows password mismatch and terms errors", async () => {
    const register = vi.fn()
    useAuthMock.mockReturnValue({ register })
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText("Full name"), "Test User")
    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.type(screen.getByLabelText("Password"), "Trading1!")
    await user.type(screen.getByLabelText("Confirm password"), "Trading2!")
    await user.click(screen.getByRole("button", { name: /^create account$/i }))

    expect(await screen.findByText("Passwords do not match.")).toBeDefined()
    expect(await screen.findByText("You must accept the terms.")).toBeDefined()
    expect(register).not.toHaveBeenCalled()
  }, 10000)

  it("links terms to the public policy documentation", () => {
    const register = vi.fn()
    useAuthMock.mockReturnValue({ register })
    renderRegisterPage()

    const termsLink = screen.getByRole("link", { name: /terms/i })

    expect(termsLink.getAttribute("href")).toBe("/docs#policy")
  })

  it("submits valid registration values", async () => {
    const register = vi.fn().mockResolvedValue({ error: null })
    useAuthMock.mockReturnValue({ register })
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText("Full name"), "Test User")
    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.type(screen.getByLabelText("Password"), "Trading1!")
    await user.type(screen.getByLabelText("Confirm password"), "Trading1!")
    await user.click(screen.getByLabelText("I accept the terms"))
    await user.click(screen.getByRole("button", { name: /^create account$/i }))

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith({
        acceptedTerms: true,
        confirmPassword: "Trading1!",
        email: "user@example.com",
        fullName: "Test User",
        password: "Trading1!",
      })
    })
  })
})

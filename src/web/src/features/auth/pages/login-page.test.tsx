import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import LoginPage from "./login-page"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
}))

vi.mock("@/components/shared/toast-events", () => ({
  notifyLoginFailed: vi.fn(),
  notifyLoginSucceeded: vi.fn(),
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

function renderLoginPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  )
}

describe("LoginPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows validation errors before submitting credentials", async () => {
    const login = vi.fn()
    useAuthMock.mockReturnValue({ login })
    const user = userEvent.setup()
    renderLoginPage()

    await user.click(screen.getByRole("button", { name: /^sign in$/i }))

    expect(await screen.findByText("Enter a valid email address.")).toBeDefined()
    expect(login).not.toHaveBeenCalled()
  })

  it("submits email, password, and remember-me state", async () => {
    const login = vi.fn().mockResolvedValue({ error: null })
    useAuthMock.mockReturnValue({ login })
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText("Email"), "user@example.com")
    await user.type(screen.getByLabelText("Password"), "Trading1!")
    await user.click(screen.getByLabelText("Remember me"))
    await user.click(screen.getByRole("button", { name: /^sign in$/i }))

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "Trading1!",
        rememberMe: true,
      })
    })
  })
})

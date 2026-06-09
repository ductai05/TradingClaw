import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import ProfilePage from "./profile-page"

const notifyProfileSavedMock = vi.hoisted(() => vi.fn())
const notifyWarningMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyProfileSaved: notifyProfileSavedMock,
  notifyWarning: notifyWarningMock,
}))

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function renderProfile() {
  const client = createTestClient()
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { client, ...view }
}

describe("ProfilePage backend states", () => {
  beforeEach(() => {
    notifyProfileSavedMock.mockReset()
    notifyWarningMock.mockReset()
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders a loading skeleton while profile data is pending", () => {
    installApiMock(() => new Promise(() => undefined))

    const { container } = renderProfile()

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()
  })

  it("does not render the legacy empty state when profile data is absent", async () => {
    installApiMock(() => ({}))

    renderProfile()

    expect(await screen.findByText("Profile unavailable")).toBeDefined()
    expect(screen.queryByText("No profile found")).toBeNull()
  })

  it("renders unauthorized, validation, network, and retry states", async () => {
    let mode: "unauthorized" | "validation" | "network" | "ready" = "unauthorized"
    installApiMock(() => {
      if (mode === "unauthorized") {
        throw new NormalizedApiError({
          code: "unauthorized",
          message: "Sign in required.",
          retryable: false,
          status: 401,
        })
      }
      if (mode === "validation") {
        throw new NormalizedApiError({
          code: "validation_error",
          message: "Profile rejected.",
          retryable: false,
          status: 422,
        })
      }
      if (mode === "network") {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        })
      }
      return { full_name: "Retry User", avatar_url: "", risk_level: "medium" }
    })

    const { client } = renderProfile()
    expect(await screen.findByText("Profile requires authentication")).toBeDefined()

    mode = "validation"
    await client.invalidateQueries({ queryKey: ["profile"] })
    expect(await screen.findByText("Profile validation failed")).toBeDefined()

    mode = "network"
    await client.invalidateQueries({ queryKey: ["profile"] })
    expect(await screen.findByText("Profile unavailable")).toBeDefined()

    mode = "ready"
    await userEvent.click(screen.getByRole("button", { name: /retry/i }))
    expect(await screen.findByRole("heading", { name: "Retry User" })).toBeDefined()
  })

  it("saves profile changes and emits one success toast", async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    installApiMock((config) => {
      calls.push(String(config.method))
      if (config.method === "patch") {
        return {
          full_name: "Updated Trader",
          avatar_url: "",
          risk_level: "high",
        }
      }
      return {
        full_name: "Initial Trader",
        avatar_url: "",
        risk_level: "medium",
      }
    })

    renderProfile()

    const editBtn = await screen.findByLabelText(/edit name/i)
    await user.click(editBtn)

    const fullName = await screen.findByLabelText(/full name/i)
    await user.clear(fullName)
    await user.type(fullName, "Updated Trader")
    await user.click(screen.getByText("High Risk"))
    await user.click(screen.getByRole("button", { name: /save profile/i }))

    await waitFor(() => expect(notifyProfileSavedMock).toHaveBeenCalledTimes(1))
    expect(calls).toContain("patch")
  })
})

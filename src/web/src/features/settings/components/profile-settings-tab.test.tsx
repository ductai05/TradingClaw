import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { ProfileSettingsTab } from "./profile-settings-tab"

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

function renderTab() {
  const client = createTestClient()
  render(
    <QueryClientProvider client={client}>
      <ProfileSettingsTab />
    </QueryClientProvider>,
  )
  return client
}

describe("ProfileSettingsTab", () => {
  beforeEach(() => {
    restoreApiMock()
    notifyProfileSavedMock.mockReset()
    notifyWarningMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("reads profile data, updates through the shared cache, and refreshes after save", async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    installApiMock((config) => {
      calls.push(String(config.method))
      if (config.method === "patch") {
        return { full_name: "Settings Trader", avatar_url: "", risk_level: "low" }
      }
      return { full_name: "Cached Trader", avatar_url: "", risk_level: "medium" }
    })

    const client = renderTab()

    const editBtn = await screen.findByLabelText(/edit name/i)
    await user.click(editBtn)

    const fullName = await screen.findByLabelText(/full name/i)
    expect((fullName as HTMLInputElement).value).toBe("Cached Trader")

    await user.clear(fullName)
    await user.type(fullName, "Settings Trader")
    await user.click(screen.getByRole("button", { name: /save profile/i }))

    await waitFor(() => expect(notifyProfileSavedMock).toHaveBeenCalledTimes(1))
    await waitFor(() => {
      expect(client.getQueryData(["profile"])).toMatchObject({ fullName: "Settings Trader" })
    })
    expect(calls).toContain("patch")
  })

  it("does not render the legacy missing-profile empty state", async () => {
    installApiMock(() => ({}))

    renderTab()

    expect(await screen.findByText("Profile settings unavailable")).toBeDefined()
    expect(screen.queryByText("No profile found")).toBeNull()
  })
})

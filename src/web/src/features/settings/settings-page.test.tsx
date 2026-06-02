import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { ThemeProvider } from "@/providers/theme-provider"
import SettingsPage from "./settings-page"

vi.mock("@/components/shared/toast-events", () => ({
  notifySettingsFailed: vi.fn(),
  notifySettingsSaved: vi.fn(),
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
  notifyProfileSaved: vi.fn(),
}))

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function renderSettings(path: string) {
  return render(
    <ThemeProvider>
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={[path]}>
          <SettingsPage />
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  )
}

describe("SettingsPage states", () => {
  beforeEach(() => {
    restoreApiMock()
    installApiMock(() => ({
      full_name: "Settings User",
      avatar_url: "",
      risk_level: "medium",
    }))
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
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

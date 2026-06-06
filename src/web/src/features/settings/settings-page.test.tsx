import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { ThemeProvider } from "@/providers/theme-provider"
import { NOTIFICATION_PREFERENCES_STORAGE_KEY } from "./settings-schemas"
import SettingsPage from "./settings-page"

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifySettingsFailed: vi.fn(),
  notifySettingsSaved: vi.fn(),
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
  notifyProfileSaved: vi.fn(),
}))

vi.mock("@/hooks/use-auth", () => ({
  useAuth: useAuthMock,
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
    window.localStorage.clear()
    restoreApiMock()
    installApiMock(() => ({
      full_name: "Settings User",
      avatar_url: "",
      risk_level: "medium",
    }))
    useAuthMock.mockReturnValue({
      changePassword: vi.fn().mockResolvedValue({ error: null }),
    })
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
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

  it("uses API Credentials terminology in the settings tab", async () => {
    renderSettings("/settings")
    const oldCredentialLabel = ["Exchange", "API", "Credentials"].join(" ")

    expect(await screen.findByRole("button", { name: /api credentials/i })).toBeDefined()
    expect(screen.queryByText(oldCredentialLabel)).toBeNull()
  })

  it("opens the AI / LLM settings tab from navigation and query params", async () => {
    const user = userEvent.setup()
    renderSettings("/settings")

    const llmTab = await screen.findByRole("button", { name: /ai \/ llm/i })
    expect(llmTab.querySelector("svg")).not.toBeNull()

    await user.click(llmTab)

    expect(await screen.findByRole("heading", { name: /ai \/ llm settings/i })).toBeDefined()

    cleanup()
    renderSettings("/settings?tab=llm")

    expect(await screen.findByRole("heading", { name: /ai \/ llm settings/i })).toBeDefined()
  })

  it("hydrates and persists notification preferences through localStorage", async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(
      NOTIFICATION_PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        emailAlerts: false,
        pushAlerts: true,
        tradeConfirmations: false,
      }),
    )

    renderSettings("/settings")
    await user.click(await screen.findByRole("button", { name: /notifications/i }))

    const emailAlerts = screen.getByRole("switch", { name: /email alerts/i })
    const pushAlerts = screen.getByRole("switch", { name: /push alerts/i })
    const tradeConfirmations = screen.getByRole("switch", { name: /trade confirmations/i })

    expect(emailAlerts.getAttribute("aria-checked")).toBe("false")
    expect(pushAlerts.getAttribute("aria-checked")).toBe("true")
    expect(tradeConfirmations.getAttribute("aria-checked")).toBe("false")

    await user.click(emailAlerts)

    expect(JSON.parse(window.localStorage.getItem(NOTIFICATION_PREFERENCES_STORAGE_KEY) ?? "{}")).toEqual({
      emailAlerts: true,
      pushAlerts: true,
      tradeConfirmations: false,
    })
  })

  it("polishes the integrated tab set and opens credential creation", async () => {
    const user = userEvent.setup()
    installApiMock((config) => {
      const url = String(config.url)
      if (url.startsWith("/credentials")) {
        return [
          {
            id: "cred-1",
            exchange_name: "binance_testnet",
            key_label: "Binance testnet key",
            masked_value: "bnt_****_9K2A",
            permissions: ["read", "trade"],
            status: "connected",
            updated_at: "2026-06-02T00:00:00.000Z",
          },
        ]
      }
      return {
        full_name: "Settings User",
        avatar_url: "",
        risk_level: "medium",
      }
    })

    renderSettings("/settings")

    const navigation = await screen.findByRole("navigation", { name: /settings sections/i })
    expect(within(navigation).getByRole("button", { name: /^profile$/i })).toBeDefined()
    expect(within(navigation).getByRole("button", { name: /api credentials/i })).toBeDefined()
    expect(within(navigation).getByRole("button", { name: /ai \/ llm/i })).toBeDefined()
    expect(within(navigation).getByRole("button", { name: /notifications/i })).toBeDefined()
    expect(within(navigation).getByRole("button", { name: /appearance/i })).toBeDefined()

    expect(await screen.findByLabelText(/edit name/i)).toBeDefined()
    expect(screen.getByText("Risk level")).toBeDefined()

    await user.click(within(navigation).getByRole("button", { name: /api credentials/i }))
    expect(await screen.findByText("Credential storage")).toBeDefined()
    expect(await screen.findByText("Binance testnet key")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /add credential/i }))
    expect(await screen.findByRole("dialog", { name: /add credential/i })).toBeDefined()
    await user.click(screen.getByRole("button", { name: /cancel/i }))

    await user.click(within(navigation).getByRole("button", { name: /ai \/ llm/i }))
    expect(await screen.findByRole("heading", { name: /ai \/ llm settings/i })).toBeDefined()

    await user.click(within(navigation).getByRole("button", { name: /notifications/i }))
    expect(screen.getByText("Delivery channels")).toBeDefined()
    expect(screen.getByText("Trade workflow")).toBeDefined()
    const emailAlerts = screen.getByRole("switch", { name: /email alerts/i })
    await user.click(emailAlerts)
    expect(JSON.parse(window.localStorage.getItem(NOTIFICATION_PREFERENCES_STORAGE_KEY) ?? "{}")).toMatchObject({
      emailAlerts: false,
    })

    await user.click(within(navigation).getByRole("button", { name: /appearance/i }))
    expect(screen.getByText("Live theme preview")).toBeDefined()
    expect(screen.getByText("Preview workspace")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /dark/i }))
    expect(screen.getByText("Selected theme: Dark")).toBeDefined()
  })

  it("validates and submits change-password values from the profile tab", async () => {
    const user = userEvent.setup()
    const changePassword = vi.fn().mockResolvedValue({ error: null })
    useAuthMock.mockReturnValue({ changePassword })

    renderSettings("/settings")

    await screen.findByLabelText("Current password")
    await user.type(screen.getByLabelText("Current password"), "OldPass1!")
    await user.type(screen.getByLabelText("New password"), "Trading2!")
    await user.type(screen.getByLabelText("Confirm new password"), "Trading3!")
    await user.click(screen.getByRole("button", { name: /^change password$/i }))

    expect(await screen.findByText("Passwords do not match.")).toBeDefined()
    expect(changePassword).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Confirm new password"))
    await user.type(screen.getByLabelText("Confirm new password"), "Trading2!")
    await user.click(screen.getByRole("button", { name: /^change password$/i }))

    await waitFor(() => {
      expect(changePassword).toHaveBeenCalledWith({
        currentPassword: "OldPass1!",
        password: "Trading2!",
        confirmPassword: "Trading2!",
      })
    })
  })
})

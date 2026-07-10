import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { CredentialsSettingsTab } from "./credentials-settings-tab"

const notifyWarningMock = vi.hoisted(() => vi.fn())
const notifySuccessMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyWarning: notifyWarningMock,
  notifySuccess: notifySuccessMock,
  notifyCredentialFailed: vi.fn(),
  notifyCredentialRotated: vi.fn(),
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
      <CredentialsSettingsTab />
    </QueryClientProvider>,
  )
  return client
}

describe("CredentialsSettingsTab", () => {
  beforeEach(() => {
    restoreApiMock()
    notifyWarningMock.mockReset()
    notifySuccessMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders inputs and existing credential details successfully", async () => {
    installApiMock(() => {
      return [
        {
          id: "cred-1",
          exchange_name: "binance_testnet",
          key_label: "My Testnet Key",
          masked_value: "bnt_****_9K2A",
          status: "connected",
          updated_at: "2026-06-02T00:00:00.000Z",
        },
      ]
    })

    renderTab()

    expect(await screen.findByText("API credentials")).toBeDefined()
    expect(await screen.findByText("connected")).toBeDefined()
    
    const labelInput = screen.getByLabelText("Key Label") as HTMLInputElement
    expect(labelInput.value).toBe("My Testnet Key")
  })

  it("validates that API key and secret key are required before updating", async () => {
    const user = userEvent.setup()
    installApiMock(() => [])

    renderTab()

    const updateButton = await screen.findByRole("button", { name: /update credentials/i })
    await user.click(updateButton)

    expect(notifyWarningMock).toHaveBeenCalledWith("Validation failed", "API Key and Secret Key are required.")
  })

  it("submits credentials successfully", async () => {
    const user = userEvent.setup()
    const requests: string[] = []
    const payloads: unknown[] = []

    installApiMock((config) => {
      requests.push(`${config.method} ${config.url}`)
      if (config.method === "put") {
        payloads.push(JSON.parse(String(config.data)))
        return {
          id: "cred-1",
          exchange_name: "binance_testnet",
          key_label: "New Key Label",
          masked_value: "bnt_****_9K2A",
          status: "connected",
          updated_at: "2026-06-03T00:00:00.000Z",
        }
      }
      return []
    })

    renderTab()

    await user.type(screen.getByLabelText("API Key"), "newApiKey")
    await user.type(screen.getByLabelText("Secret Key"), "newSecretKey")
    const labelInput = screen.getByLabelText("Key Label") as HTMLInputElement
    await user.clear(labelInput)
    await user.type(labelInput, "New Key Label")

    const updateButton = screen.getByRole("button", { name: /update credentials/i })
    await user.click(updateButton)

    await waitFor(() => {
      expect(notifySuccessMock).toHaveBeenCalledWith("Credentials updated", expect.any(String))
    })

    expect(requests).toContain("put /credentials/binance_testnet")
    expect(payloads).toContainEqual({
      api_key: "newApiKey",
      key_label: "New Key Label",
      secret_key: "newSecretKey",
    })

    // Inputs are cleared after successful update
    expect((screen.getByLabelText("API Key") as HTMLInputElement).value).toBe("")
    expect((screen.getByLabelText("Secret Key") as HTMLInputElement).value).toBe("")
  })
})

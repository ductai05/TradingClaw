import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { CredentialsSettingsTab } from "./credentials-settings-tab"

const notifyCredentialDeletedMock = vi.hoisted(() => vi.fn())
const notifyCredentialFailedMock = vi.hoisted(() => vi.fn())
const notifyCredentialRotatedMock = vi.hoisted(() => vi.fn())
const notifyCredentialAddedMock = vi.hoisted(() => vi.fn())
const notifyCredentialAddUnavailableMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyCredentialAdded: notifyCredentialAddedMock,
  notifyCredentialAddUnavailable: notifyCredentialAddUnavailableMock,
  notifyCredentialDeleted: notifyCredentialDeletedMock,
  notifyCredentialFailed: notifyCredentialFailedMock,
  notifyCredentialRotated: notifyCredentialRotatedMock,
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
    notifyCredentialDeletedMock.mockReset()
    notifyCredentialFailedMock.mockReset()
    notifyCredentialRotatedMock.mockReset()
    notifyCredentialAddedMock.mockReset()
    notifyCredentialAddUnavailableMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders backend masked credentials and performs confirmation-backed delete", async () => {
    const user = userEvent.setup()
    const requests: string[] = []
    installApiMock((config) => {
      requests.push(`${config.method} ${config.url}`)
      if (config.method === "delete") return undefined
      return [
        {
          id: "cred-1",
          exchange_name: "binance_testnet",
          key_label: "Binance testnet key",
          masked_value: "bnt_****_9K2A",
          status: "connected",
          permissions: ["read", "trade"],
          updated_at: "2026-06-02T00:00:00.000Z",
        },
      ]
    })

    renderTab()

    expect(await screen.findByText("API Credentials")).toBeDefined()
    expect(await screen.findByText("bnt_****_9K2A")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /delete binance testnet key/i }))
    await user.click(screen.getByRole("button", { name: /delete credential/i }))

    await waitFor(() => expect(notifyCredentialDeletedMock).toHaveBeenCalledTimes(1))
    expect(requests).toContain("delete /credentials/binance_testnet")
  })

  it("opens the Add Credential dialog and submits credentials through the credential API", async () => {
    const user = userEvent.setup()
    const requests: string[] = []
    const payloads: unknown[] = []
    let saved = false

    installApiMock((config) => {
      requests.push(`${config.method} ${config.url}`)
      if (config.method === "put") {
        payloads.push(JSON.parse(String(config.data)))
        saved = true
        return {
          id: "cred-1",
          exchange_name: "binance_testnet",
          key_label: "Sandbox key",
          masked_value: "bnt_****_9K2A",
          status: "connected",
          updated_at: "2026-06-03T00:00:00.000Z",
        }
      }
      return saved
        ? [
            {
              id: "cred-1",
              exchange_name: "binance_testnet",
              key_label: "Sandbox key",
              masked_value: "bnt_****_9K2A",
              status: "connected",
              updated_at: "2026-06-03T00:00:00.000Z",
            },
          ]
        : []
    })

    renderTab()

    expect(await screen.findByText("No exchange credentials connected")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /add credential/i }))

    expect(screen.getByRole("dialog", { name: /add credential/i })).toBeDefined()
    await user.selectOptions(screen.getByLabelText(/exchange/i), "binance_testnet")
    await user.type(screen.getByLabelText(/^api key$/i), "testApiInput")
    const secretInput = screen.getByLabelText(/^secret key$/i) as HTMLInputElement
    expect(secretInput.type).toBe("password")
    await user.type(secretInput, "testSecretInput")
    await user.type(screen.getByLabelText(/key label/i), "Sandbox key")
    await user.click(screen.getByRole("button", { name: /^add credential$/i }))

    await waitFor(() => expect(notifyCredentialAddedMock).toHaveBeenCalledTimes(1))
    expect(notifyCredentialAddUnavailableMock).not.toHaveBeenCalled()
    expect(requests).toContain("put /credentials/binance_testnet")
    expect(payloads).toContainEqual({
      api_key: "testApiInput",
      key_label: "Sandbox key",
      secret_key: "testSecretInput",
    })
    expect(await screen.findByText("bnt_****_9K2A")).toBeDefined()
    expect(screen.queryByText("testSecretInput")).toBeNull()
  })

  it("renders network retry state without exposing raw credential fields", async () => {
    const user = userEvent.setup()
    let attempt = 0
    installApiMock(() => {
      attempt += 1
      if (attempt === 1) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        })
      }
      return [
        {
          id: "cred-1",
          exchange_name: "binance",
          key_label: "Binance key",
          masked_value: "bin_****_2AA9",
          api_key: "SHOULD_NOT_RENDER",
          secret_key: "SHOULD_NOT_RENDER",
          updated_at: "2026-06-02T00:00:00.000Z",
        },
      ]
    })

    renderTab()

    await user.click(await screen.findByRole("button", { name: /retry/i }))

    expect(await screen.findByText("bin_****_2AA9")).toBeDefined()
    expect(screen.queryByText("SHOULD_NOT_RENDER")).toBeNull()
  })
})

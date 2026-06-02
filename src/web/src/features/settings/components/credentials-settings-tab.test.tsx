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
const notifyCredentialAddUnavailableMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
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

  it("emits an info toast when Add Credential is clicked", async () => {
    const user = userEvent.setup()
    installApiMock(() => [])

    renderTab()

    expect(await screen.findByText("No exchange credentials connected")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /add credential/i }))

    expect(notifyCredentialAddUnavailableMock).toHaveBeenCalledTimes(1)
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
